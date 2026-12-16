#!/usr/bin/env python3
"""Local non-destructive texture producer using authentic PIXATTO C++."""
import argparse, io, json, pathlib, struct, subprocess, tempfile
ROOT=pathlib.Path(__file__).resolve().parent
MODES="none bayer blue-noise floyd-steinberg false-floyd-steinberg filter-lite zhigang-fan shiau-fan jarvis-judice-ninke atkinson stucki burkes sierra two-row-sierra riemersma cluster-dot4 cluster-dot8 horizontal2 horizontal8 horizontal12 vertical2 vertical8 vertical12 diagonal5".split()
def call(*args):
    return subprocess.run([str(a) for a in args],check=True,capture_output=True,text=True)
def convert(img, a):
    from PIL import Image
    rgba=img.convert("RGBA")
    if rgba.width*rgba.height>8192*8192 or max(rgba.size)>8192: raise ValueError("texture too large")
    with tempfile.TemporaryDirectory() as d:
        src=pathlib.Path(d)/"source"; dst=pathlib.Path(d)/"result"
        src.write_bytes(rgba.tobytes())
        result=call(a.binary,rgba.width,rgba.height,src,dst,a.block,MODES.index(a.mode),a.amount,a.colors,a.palette or "-",a.seed)
        w,h=map(int,result.stdout.split())
        raw=dst.read_bytes()
        if len(raw)!=w*h*4: raise ValueError("native output invalid")
        return Image.frombytes("RGBA",(w,h),raw)
def glb(data,a):
    from PIL import Image
    magic,version,total=struct.unpack_from("<4sII",data)
    if magic!=b"glTF" or version!=2 or total!=len(data): raise ValueError("invalid GLB")
    pos=12;chunks=[]
    while pos<len(data):
        n,t=struct.unpack_from("<II",data,pos);pos+=8
        if n%4 or pos+n>len(data): raise ValueError("invalid GLB chunk")
        chunks.append((t,data[pos:pos+n]));pos+=n
    if [t for t,_ in chunks]!=[0x4e4f534a,0x004e4942]: raise ValueError("requires embedded JSON+BIN GLB")
    doc=json.loads(chunks[0][1]);binary=bytearray(chunks[1][1])
    buffers=doc.get("buffers",[])
    if len(buffers)!=1 or "uri" in buffers[0]: raise ValueError("external/multiple buffers unsupported")
    if buffers[0]["byteLength"]>len(binary): raise ValueError("truncated buffer")
    images=doc.get("images",[]); textures=doc.get("textures",[]); views=doc.get("bufferViews",[])
    cache={}
    def process_slot(slot):
        ti=slot["index"]
        if ti in cache: slot["index"]=cache[ti];return
        tex=textures[ti]
        if "extensions" in tex or "source" not in tex: return
        im=images[tex["source"]]
        if im.get("mimeType") not in ("image/png","image/jpeg") or "bufferView" not in im: return
        view=views[im["bufferView"]]
        if view.get("buffer",0)!=0: raise ValueError("external image view")
        off=view.get("byteOffset",0);end=off+view["byteLength"]
        if end>len(binary): raise ValueError("invalid image view")
        with Image.open(io.BytesIO(binary[off:end])) as source:
            if source.mode in ("RGBA","LA") or "transparency" in source.info:
                # Preserve exact alpha and UV silhouette: skip alpha-bearing textures by default.
                if not a.allow_alpha: return
            out=convert(source,a)
        encoded=io.BytesIO();out.save(encoded,format="PNG");raw=encoded.getvalue()
        binary.extend(b"\0"*((-len(binary))%4));off=len(binary);binary.extend(raw)
        views.append({"buffer":0,"byteOffset":off,"byteLength":len(raw)})
        images.append({"bufferView":len(views)-1,"mimeType":"image/png","name":"retro-"+str(ti)})
        # Duplicate sampler so data maps using original texture keep their original settings.
        samplers=doc.setdefault("samplers",[])
        sampler=dict(samplers[tex["sampler"]]) if "sampler" in tex else {}
        sampler.update({"magFilter":9728,"minFilter":9984});samplers.append(sampler)
        textures.append({**tex,"source":len(images)-1,"sampler":len(samplers)-1})
        cache[ti]=len(textures)-1;slot["index"]=cache[ti]
    for mat in doc.get("materials",[]):
        slot=mat.get("pbrMetallicRoughness",{}).get("baseColorTexture")
        if slot and (mat.get("alphaMode","OPAQUE")=="OPAQUE" or a.allow_alpha): process_slot(slot)
    if not cache: raise ValueError("no supported baseColor textures changed")
    buffers[0]["byteLength"]=len(binary)
    j=json.dumps(doc,separators=(",",":"),ensure_ascii=False).encode();j+=b" "*((-len(j))%4)
    binary.extend(b"\0"*((-len(binary))%4))
    return struct.pack("<4sII",b"glTF",2,12+8+len(j)+8+len(binary))+struct.pack("<II",len(j),0x4e4f534a)+j+struct.pack("<II",len(binary),0x004e4942)+binary
def main():
    p=argparse.ArgumentParser();p.add_argument("input",type=pathlib.Path);p.add_argument("output",type=pathlib.Path)
    p.add_argument("--binary",type=pathlib.Path,required=True);p.add_argument("--block",type=int,default=2)
    p.add_argument("--mode",choices=MODES,default="blue-noise");p.add_argument("--amount",type=float,default=.3)
    p.add_argument("--colors",type=int,default=32);p.add_argument("--palette",type=pathlib.Path);p.add_argument("--seed",type=int,default=1337);p.add_argument("--allow-alpha",action="store_true")
    a=p.parse_args()
    if a.input.resolve()==a.output.resolve() or a.output.exists(): p.error("output must be a new file")
    if not 1<=a.block<=256 or not 0<=a.colors<=256 or not 0<=a.amount<=1: p.error("invalid settings")
    if a.input.suffix.lower()==".glb":
        if a.output.suffix.lower()!=".glb": p.error("GLB output required")
        result=glb(a.input.read_bytes(),a);a.output.write_bytes(result)
    else:
        from PIL import Image
        if a.output.suffix.lower()!=".png":p.error("PNG output required")
        with Image.open(a.input) as source:
            if getattr(source,"n_frames",1)!=1: p.error("animated input must use a separate frame pipeline")
            if (source.mode in ("RGBA","LA") or "transparency" in source.info) and not a.allow_alpha: p.error("alpha image requires explicit --allow-alpha")
            convert(source,a).save(a.output,format="PNG")
if __name__=="__main__":main()
