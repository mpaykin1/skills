"""Bake actual PIXATTO texture banks into the preserved autonomous scene."""
import base64, hashlib, json, pathlib, subprocess, tempfile, sys
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent
SRC=ROOT/"PixelFusion.source.html"
HOOK="for(let i=0;i<layers;i++)originals.push(makeTexture(i));"
START="let all=new Uint8Array(s*s*4*layers);"
END="banks.push({s,all});"
ARGS=["--no-sandbox","--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"]
def run():
    build=ROOT/"build"
    subprocess.run(["cmake","-S",str(ROOT),"-B",str(build),"-DCMAKE_BUILD_TYPE=Release"],check=True)
    subprocess.run(["cmake","--build",str(build),"-j2"],check=True)
    source=SRC.read_text(encoding="utf-8")
    source=source.replace("uniform sampler2DArray tex;","uniform highp sampler2DArray tex;").replace("precision highp float;","precision highp float; precision highp int;")
    assert source.count(HOOK)==source.count(START)==source.count(END)==1
    with sync_playwright() as pw:
        browser=pw.chromium.launch(args=ARGS)
        page=browser.new_page(viewport={"width":390,"height":844})
        extract=source.replace(HOOK,HOOK+"window.rawTextureLayers=originals.map(a=>Array.from(a));")
        page.set_content(extract.replace("const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true});","const gl=null;"))
        layers=page.evaluate("window.rawTextureLayers")
        assert len(layers)==9 and all(len(a)==128*128*4 for a in layers)
        page.close()
        banks={}
        with tempfile.TemporaryDirectory() as td:
            tmp=pathlib.Path(td); src=tmp/"src.rgba"; dst=tmp/"dst.rgba"
            for mode,block,dither,strength,colors in [(1,4,1,.7,32),(2,4,2,.45,16),(3,2,0,0,48)]:
                data=bytearray()
                for a in layers:
                    src.write_bytes(bytes(a))
                    args=[str(build/"retro"),"128","128",str(src),str(dst),str(block),str(dither),str(strength),str(colors),"-","1337"]
                    shape=subprocess.check_output(args,text=True).strip()
                    assert shape==f"{128//block} {128//block}"
                    raw=dst.read_bytes()
                    assert len(raw)==(128//block)**2*4 and all(v==255 for v in raw[3::4])
                    data.extend(raw)
                banks[str(mode)]=base64.b64encode(data).decode("ascii")
        # Keep the original texture path intact. Only modes 1..3 consume the baked upstream results.
        i=source.index(START); j=source.index(END,i)
        original=source[i:j]
        original=original.replace(START,"",1)
        replacement=START+"if(mode===0){"+original+"}else{const raw=atob(PIXATTO_BANKS[mode]);if(raw.length!==all.length)throw Error('PIXATTO bank length');for(let i=0;i<all.length;i++)all[i]=raw.charCodeAt(i);}"
        source=source[:i]+replacement+source[j:]
        source=source.replace("let textures=[],banks=[];","const PIXATTO_BANKS="+json.dumps(banks,separators=(",",":"))+";let textures=[],banks=[];",1)
        source=source.replace("Texture bake is an independent JS implementation, NOT the PIXATTO native core.","Modes 1-3 are baked by the authentic PIXATTO 1.9.0 native C++ core at commit 617ae3293ded03cf74c6798220f0172bf0a57cc5. Original textures and WebGL renderer are preserved.")
        license=(ROOT/"vendor/pixatto/LICENSE").read_text()
        source=source.replace("</html>","<!-- PIXATTO upstream license:\n"+license+"\n--></html>")
        # The offline HTML has no external requests and all three pre-baked banks are embedded.
        out=ROOT/"dist"/"PixelFusion.html";out.parent.mkdir(exist_ok=True)
        out.write_text(source,encoding="utf-8")
        for width,height in [(390,844),(844,390)]:
            p=browser.new_page(viewport={"width":width,"height":height})
            errors=[]; external=[]
            p.on("pageerror",lambda e:errors.append(str(e)))
            p.on("request",lambda r:external.append(r.url) if r.url.startswith(("http:","https:")) else None)
            p.goto(out.as_uri());p.wait_for_function("window.pixelFusion || document.querySelector('#error').textContent.length>0");assert not errors and not p.locator("#error").inner_text(), (errors,p.locator("#error").inner_text());p.wait_for_function("window.pixelFusion && window.pixelFusion.frames >= 2")
            assert p.evaluate("window.pixelFusion.gpu"),"WebGL2 required"
            first=p.locator("#c").screenshot()
            for m in (1,2,3):
                p.locator(f'button[data-mode="{m}"]').click()
                p.wait_for_function(f"window.pixelFusion.mode === {m}")
                p.wait_for_timeout(120)
                assert p.locator("#c").screenshot()!=first
            p.wait_for_timeout(400)
            assert p.locator("#c").screenshot()!=first
            assert not errors and not external,(errors,external)
            # verify distributed canvas sample (not merely the HUD)
            assert p.evaluate("""()=>{const c=document.querySelector('canvas'),g=c.getContext('webgl2'),p=new Uint8Array(4),s=new Set;for(let y=1;y<8;y++)for(let x=1;x<8;x++){g.readPixels(Math.floor(x*c.width/8),Math.floor(y*c.height/8),1,1,g.RGBA,g.UNSIGNED_BYTE,p);s.add(p.slice(0,3).join(','))}return s.size>8}""")
            p.close()
        browser.close()
        print("PIXATTO_NATIVE_BAKED",len(layers)*3,"textures",len(source.encode()),"bytes",hashlib.sha256(out.read_bytes()).hexdigest())
if __name__=="__main__": run()
