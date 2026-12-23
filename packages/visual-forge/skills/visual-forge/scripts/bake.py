#!/usr/bin/env python3
"""Ассеты для ЛЮБОГО движка: прозрачные спрайты, GIF, GLB. Рисует настоящая видеосцена Кузницы.

  bake.py ЧТО --as sprite|gif|glb|png --out папка [настройки]

ЧТО:  clock                новая вещь (VF.recipes)        sedan-old         модель (VF.models)
      peeker:many-eyes     монстр                         tentacles:whips   щупальца
      hero:brisk           незнакомец, 8 походок          weapon:coil       оружие
      shot:frost           выстрел                        list              показать всё

--frames 16 --seconds 2 --size 256     кадры, длительность, сторона кадра в пикселях
--view side|front|back|iso|top|34      ракурс;  --dirs 8  — восемь направлений (строки листа)
--mood amber --seed 3 --set snow=.5,rust=.8,moss=.3,wet=.2   свет, вариант, износ
--event open=1,speed=2                 что делает вещь;  --pingpong  бесшовная петля туда-обратно
Спрайт: ЧТО.png (лист) + ЧТО.json (сетка, опора, fps). GIF: прозрачный фон. GLB: цвет в вершинах, анимация частей."""
import argparse,asyncio,base64,io,json,re,subprocess,sys,tempfile
from pathlib import Path
from PIL import Image
from playwright.async_api import async_playwright
HERE=Path(__file__).resolve().parent;ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
PAGE='''<!doctype html><meta charset=utf-8><body style="margin:0;background:none"><canvas id=c></canvas><!--VISUAL-FORGE--><script>
window.B={async open(q){const T=THREE;this.q=q;const R=this.R=new T.WebGLRenderer({canvas:document.getElementById('c'),alpha:true,antialias:false,preserveDrawingBuffer:true});R.setPixelRatio(1);R.setSize(q.px,q.px,false);R.setClearColor(0,0);
 const L=this.L=VF.light.create(T,R,{alpha:true,mood:q.mood});Object.assign(L.params,{density:0,base:0,air:[0,0,0],vignette:0,grain:0,lift:0,soft:.15,adapt:1.35});L.settle();const S=this.S=new T.Scene(),[a,k]=q.what.split(':'),V=(x,y,z)=>new T.Vector3(x,y,z),o={seed:q.seed,...q.set};let up=()=>{},root,box=null;
 this.cam=new T.OrthographicCamera(-1,1,1,-1,.01,99);this.cam.position.set(0,0,9);this.cam.updateMatrixWorld();const piv=this.piv=new T.Group();S.add(piv);this.asset=null;
 if(a==='peeker'){const m=VF.creatures.peeker(T,L,{...o,kind:k});root=m.mesh;let t=0;up=dt=>{t+=dt;m.update(dt,{approach:q.event.approach??1,press:q.event.press??.5+.5*Math.sin(t*6.283/q.seconds)});};box=new T.Box3(V(-.80,-.05,-.7),V(.80,.95,.7));}
 else if(a==='tentacles'){const m=VF.creatures.tentacles(T,L,{...o,kind:k,floor:-1.2,lunge:0});root=m.group;up=dt=>m.update(dt,{extend:1,grab:.4,...q.event,camera:this.cam,height:q.px});box=new T.Box3(V(-.35,-1.25,-1.2),V(1.9,1.0,1.2));for(let i=0;i<30;i++)up(.08);}
 else if(a==='hero'){const h=await VF.hero.make(T,L,{gait:k,...o});root=h.root;this.period=2*VF.hero.gaits[k][1];up=dt=>h.update(dt,{speed:h.naturalSpeed()*(q.event.speed??1),wind:q.event.wind??.5,look:q.event.look??0});box=new T.Box3(V(-.72,-.06,-.95),V(.72,2.10,.72));for(let i=0;i<40;i++)up(.05);}
 else if(a==='weapon'){const w=await VF.combat.weapon(T,L,{kind:k,...o});root=w.root;up=(dt,i)=>{if(i===1)w.fire();w.update(dt);};box=new T.Box3(V(-1.45,-.55,-.4),V(.45,.55,.4));}
 else if(a==='shot'){root=new T.Group();const s=VF.combat.shots(T,L,S,{max:2});up=(dt,i)=>{if(i===0)s.fire(k,V(-2.05,0,0),V(1,0,0),{length:4,seed:q.seed});s.update(dt,this.cam);};box=new T.Box3(V(-.3,-1.4,-1.4),V(4.4,1.4,1.4));}
 else if(VF.recipes.list[a]){const m=this.asset=VF.recipes.make(T,L,a,o);root=m.root;up=dt=>m.update(dt,q.event);}
 else{root=await VF.models.make(T,L,a,o);}
 piv.add(root);this.root=root;this.up=up;up(.001,0);piv.updateMatrixWorld(true);if(!box){box=new T.Box3().setFromObject(root);if(this.asset){const c=box.getCenter(V());box.expandByScalar(box.getSize(V()).length()*.05);}}
 const c=box.getCenter(V()),s=box.getSize(V()),r=q.dirs>1?Math.hypot(Math.hypot(s.x,s.z),s.y)*.5:s.length()*.5;root.position.sub(V(c.x,0,c.z));const view={side:[1,0,0],front:[0,0,1],back:[0,0,-1],iso:[1,.82,1],top:[0,1,.001],'34':[.75,.28,1]}[q.view];const cam=this.cam=new T.OrthographicCamera(-1,1,1,-1,.01,r*20+10),d=V(...view).normalize();cam.position.copy(d).multiplyScalar(r*6+2).add(V(0,c.y,0));cam.lookAt(0,c.y,0);
 // кадр точно по предмету: проекция углов коробки
 let hw=0,hh=0;cam.updateMatrixWorld();const e=V(0,0,0),dirs=q.dirs;for(let j=0;j<dirs;j++)for(let i=0;i<8;i++){e.set((i&1?.5:-.5)*s.x,(i&2?.5:-.5)*s.y+c.y,(i&4?.5:-.5)*s.z).applyAxisAngle(V(0,1,0),j/dirs*Math.PI*2).applyMatrix4(cam.matrixWorldInverse);hw=Math.max(hw,Math.abs(e.x));hh=Math.max(hh,Math.abs(e.y));}const m=Math.max(hw,hh)*1.06;cam.left=-m;cam.right=m;cam.top=m;cam.bottom=-m;cam.updateProjectionMatrix();
 const D=Math.max(.6,r),x=V(1,0,0).applyQuaternion(cam.quaternion),z=d,P=(u,v,w)=>x.clone().multiplyScalar(u*D).addScaledVector(z,w*D).add(V(0,c.y+v*D,0)).toArray(),pw=1+D*D*2.2;
 if(a!=='shot'){L.lamp({type:'point',position:P(-1.1,1.1,1.5),color:[1,.86,.68],power:1.9*pw,range:D*9});L.lamp({type:'point',position:P(1.4,.4,-.9),color:[.45,.66,1],power:1.9*pw,range:D*9});L.lamp({type:'point',position:P(.6,-.1,1.7),color:[.85,.9,1],power:.45*pw,range:D*9});}L.setAmbient(.2,.21,.24);
 const foot=V(0,box.min.y,0).project(cam);return{pivot:[.5+foot.x*.5,.5-foot.y*.5],metersPerFrame:2*m,period:this.period||null};},
 shot(dt,i,dir){this.piv.rotation.y=dir;if(dt!==null)this.up(dt,i);this.L.settle();this.L.render(this.S,this.cam,dt||.001);return document.getElementById('c').toDataURL('image/png').slice(22);},
 glb(){const b=VF.export.glb(THREE,this.R,this.root,{asset:this.asset,seconds:this.asset?this.q.seconds:0,fps:20,event:this.q.event});let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s);}};
window.CAT=()=>({вещи:Object.keys(VF.recipes.list),модели:Object.keys(VF.models?JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(VF.files['models.json']),c=>c.charCodeAt(0)))):{}),peeker:VF.creatures.kinds,tentacles:VF.creatures.tentacleKinds,hero:Object.keys(VF.hero.gaits),weapon:VF.combat.weaponKinds,shot:VF.combat.shotKinds,настроения:Object.keys(VF.light.moods)});
</script>'''
def pairs(s):
    o={}
    for x in filter(None,(s or '').split(',')):
        k,_,v=x.partition('=')
        try:v=float(v)
        except ValueError:pass
        o[k]=v
    return o
def glow(im):
    """Сияние (выстрелы): прозрачность = яркость, иначе вокруг луча остаётся тёмная рамка."""
    import numpy as np
    x=np.asarray(im.convert('RGBA').convert('RGBa')).astype('float32')[...,:3];a=x.max(2,keepdims=True);a=np.where(a<5,0,a);return Image.fromarray(np.concatenate([np.where(a>0,x*255/np.maximum(a,1),0),a],2).clip(0,255).astype('uint8'),'RGBA')
def gif(frames,fps,path):
    """Прозрачный GIF: край без грязной каймы, один общий набор цветов — без мерцания палитры."""
    size=frames[0].size;solid=[]
    for f in frames:
        a=f.getchannel('A').point(lambda v:255 if v>96 else 0);rgb=Image.new('RGB',size,(16,17,20));rgb.paste(f.convert('RGB'),mask=f.getchannel('A').point(lambda v:min(255,int(v*1.35))));solid.append((rgb,a))
    n=len(solid);sheet=Image.new('RGB',(size[0],size[1]*min(n,8)))
    for i in range(min(n,8)):sheet.paste(solid[i*n//min(n,8)][0],(0,size[1]*i))
    pal=sheet.quantize(255,method=Image.Quantize.MEDIANCUT);out=[]
    for rgb,a in solid:
        q=rgb.quantize(palette=pal,dither=Image.Dither.NONE);q.paste(255,mask=a.point(lambda v:255-v));out.append(q)
    out[0].save(path,save_all=True,append_images=out[1:],duration=round(1000/fps/10)*10,loop=0,disposal=2,transparency=255,optimize=False)
async def main():
    p=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('what');p.add_argument('--as',dest='kind',default='sprite',choices=['sprite','gif','glb','png']);p.add_argument('--out',default='.');p.add_argument('--frames',type=int,default=16);p.add_argument('--seconds',type=float);p.add_argument('--size',type=int,default=256);p.add_argument('--view',default='34',choices=['side','front','back','iso','top','34']);p.add_argument('--dirs',type=int,default=1);p.add_argument('--mood',default='amber');p.add_argument('--seed',type=int,default=1);p.add_argument('--set');p.add_argument('--event');p.add_argument('--pingpong',action='store_true');a=p.parse_args()
    head=a.what.split(':')[0];part={'peeker':'creatures','tentacles':'creatures','hero':'hero','weapon':'combat','shot':'combat','list':'creatures,hero,combat,recipes,models'}.get(head,'recipes,models')
    out=Path(a.out);out.mkdir(parents=True,exist_ok=True);name=a.what.replace(':','-');cat=json.loads((HERE.parent/'assets/data/models.json').read_text())
    with tempfile.TemporaryDirectory() as d:
        (Path(d)/'p.html').write_text(PAGE,encoding='utf8');subprocess.run(['node',str(HERE/'build.mjs'),d+'/p.html',d+'/b.html','--only',part+',export,kit','--models',head if head in cat else 'all' if head=='list' else 'none'],check=True,stdout=subprocess.DEVNULL)
        async with async_playwright() as pw:
            b=await pw.chromium.launch(args=ARGS);g=await b.new_page();g.set_default_timeout(180000);er=[];g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:er.append(m.text) if m.type=='error' else None)
            await g.goto(Path(d,'b.html').as_uri());await g.wait_for_function('!!(window.B&&window.CAT)')
            if a.what=='list':
                for k,v in (await g.evaluate('CAT()')).items():print(k+': '+', '.join(v))
                return 0
            ss=2 if a.size<=512 else 1;q=dict(what=a.what,px=a.size*ss,mood=a.mood,seed=a.seed,set=pairs(a.set),event=pairs(a.event),view=a.view,dirs=a.dirs,seconds=a.seconds or 2)
            info=await g.evaluate('q=>B.open(q)',q);sec=a.seconds or info['period'] or ({'electric':.62,'beam':.62}.get(a.what.split(':')[-1],.95) if head=='shot' else .9 if head=='weapon' else 2);still=a.kind=='png' or head in cat and a.dirs==1 and a.kind=='sprite'
            if a.kind=='glb':
                if head in('hero','peeker','tentacles','shot'):sys.exit('Этому нужен шейдер: в другой движок берите --as sprite')
                raw=base64.b64decode(await g.evaluate('B.glb()'));f=out/(name+'.glb');f.write_bytes(raw)
            else:
                n=1 if still else a.frames;rows=[]
                for r in range(a.dirs):
                    row=[]
                    for i in range(n):
                        s=await g.evaluate('([d,i,r])=>B.shot(d,i,r)',[sec/n if i or r else sec/n*.4 if head=='shot' else .001,i,r/a.dirs*6.283185]);im=Image.open(io.BytesIO(base64.b64decode(s)))
                        im=glow(im) if head=='shot' else im.convert('RGBA');row.append(im if ss==1 else im.convert('RGBa').resize((a.size,a.size),Image.LANCZOS).convert('RGBA'))
                    if a.pingpong and n>2:row+=row[-2:0:-1]
                    rows.append(row)
                n=len(rows[0]);fps=len(rows[0])/(sec*(2 if a.pingpong else 1))
                if a.kind=='gif':f=out/(name+'.gif');gif([x for r in rows for x in r],max(2,fps),f)
                elif a.kind=='png' and a.dirs==1:f=out/(name+'.png');rows[0][0].save(f)
                else:
                    cols=n if a.dirs>1 else min(n,8);lines=a.dirs if a.dirs>1 else -(-n//cols);sh=Image.new('RGBA',(cols*a.size,lines*a.size))
                    for i,x in enumerate([x for r in rows for x in r]):sh.paste(x,(i%cols*a.size,i//cols*a.size))
                    f=out/(name+'.png');sh.save(f);(out/(name+'.json')).write_text(json.dumps(dict(image=f.name,frame=a.size,columns=cols,rows=lines,frames=n,directions=a.dirs,fps=round(fps,2),pivot=[round(v,4) for v in info['pivot']],metersPerFrame=round(info['metersPerFrame'],3),loop=head!='shot'),ensure_ascii=False,indent=1),encoding='utf8')
                alpha=[x.getchannel('A') for r in rows for x in r];cov=max(sum(x.histogram()[41:])/a.size**2 for x in alpha);edge=max(max(x.crop(c).getextrema()[1] for c in [(0,0,a.size,1),(0,a.size-1,a.size,a.size),(0,0,1,a.size),(a.size-1,0,a.size,a.size)]) for x in alpha)
                print(f'заполнено {cov:.0%}'+(', ВНИМАНИЕ: предмет касается края кадра' if edge>60 else ''));
                if cov<.004:er.append('пустой кадр')
            await b.close()
    print(f'{"ОШИБКА: "+er[0][:400] if er else "готово"}: {f} · {f.stat().st_size/1024:.0f} КБ');return bool(er)
if __name__=='__main__':sys.exit(asyncio.run(main()))
