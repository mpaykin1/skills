#!/usr/bin/env python3
"""Бот-проверка полигона или игры с window.POLY.
  check.py страница.html --out папка [--only id,id|начало*] [--size 390x844] [--lazy 1]
Открывает каждую сцену, крутит кадры, жмёт действие, меряет отрисовки, треугольники, лампы, яркость, движение; листы кадров — sheet-*.jpg."""
import argparse,asyncio,io,json,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageStat,ImageChops
from playwright.async_api import async_playwright
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
# Видеокарта iPhone отдаёт «не число» там, где компьютер прощает: степень отрицательного, корень из минуса, normalize(0).
# Строгий режим подменяет эти функции, а потом считает испорченные точки кадра. Одна такая точка гасит весь экран.
STRICT='''(()=>{const V=['float','vec2','vec3','vec4'],N='uintBitsToFloat(0x7fc00000u)';let f='';
const any=(t,c)=>t==='float'?c('a','b'):['x','y','z','w'].slice(0,+t[3]).map(k=>c('a.'+k,'b.'+k)).join('||');
for(const t of V){const H='highp '+t;f+=`${H} zPow(${H} a,${H} b){return (${any(t,(a,b)=>`${a}<0.||(${a}==0.&&${b}<=0.)`)})?${t}(${N}):pow(a,b);}`;
for(const [n,c] of [['sqrt',a=>a+'<0.'],['inversesqrt',a=>a+'<=0.'],['log',a=>a+'<=0.'],['log2',a=>a+'<=0.'],['asin',a=>`abs(${a})>1.`],['acos',a=>`abs(${a})>1.`]])f+=`${H} z_${n}(${H} a){return (${any(t,c)})?${t}(${N}):${n}(a);}`;
if(t!=='float')f+=`${H} z_normalize(${H} a){return dot(a,a)<=0.?${t}(${N}):normalize(a);}`;}
f+='\\n#define pow(a,b) zPow(a,b)\\n'+['sqrt','inversesqrt','log','log2','asin','acos','normalize'].map(n=>`#define ${n}(a) z_${n}(a)`).join('\\n')+'\\n';
const P=WebGL2RenderingContext.prototype,o=P.shaderSource;P.shaderSource=function(h,s){if(s.startsWith('#version 300 es')){const m=s.match(/^#version 300 es\\n(?:\\s*#extension[^\\n]*\\n|\\s*\\n)*/)[0];s=m+f+s.slice(m.length);}return o.call(this,h,s);};})()'''.replace('\\\\','\\')
async def main():
    p=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter);p.add_argument('page');p.add_argument('--out',default='check');p.add_argument('--only');p.add_argument('--size',default='640x400');p.add_argument('--seed',type=int,default=1);p.add_argument('--cols',type=int,default=4);p.add_argument('--strict',action='store_true',help='вести себя как видеокарта iPhone и искать «не числа»');a=p.parse_args()
    w,h=map(int,a.size.split('x'));out=Path(a.out);out.mkdir(parents=True,exist_ok=True);bad=0;shots=[];rep=[]
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=ARGS)
        async def fresh():
            pg=await b.new_page(viewport={'width':w,'height':h});pg.set_default_timeout(150000);er=[]
            pg.on('pageerror',lambda e:er.append('СБОЙ '+str(e)[:300]));pg.on('console',lambda m:er.append(m.text[:600]) if m.type=='error' or (m.type=='warning' and 'THREE' in m.text and 'deprecat' not in m.text) else None)
            
            if a.strict:await pg.add_init_script(STRICT)
            await pg.goto(Path(a.page).resolve().as_uri()+'?bot=1');await pg.wait_for_function('document.documentElement.dataset.ready');return pg,er
        pg,er=await fresh();ids=[x['id'] for x in await pg.evaluate('POLY.list')]
        if a.only:
            q=a.only.split(',');ids=[i for i in ids if any(i==x or x.endswith('*') and i.startswith(x[:-1]) for x in q)]
        for n,i in enumerate(ids):
            if n and n%12==0:await pg.close();pg,er=await fresh()
            er.clear()
            try:
                await pg.evaluate('([i,s])=>POLY.open(i,s)',[i,a.seed]);await pg.evaluate('()=>{for(let k=0;k<4;k++)POLY.frame(.1);POLY.L.settle();POLY.frame(.05);}')
                A=Image.open(io.BytesIO(await pg.screenshot(type='jpeg',quality=88))).convert('RGB')
                s=await pg.evaluate("()=>{let l=0,off=0;POLY.scene.traverse(x=>{if(x.isLight){l++;if(!x.intensity)off++;}});return{...POLY.stats,lights:l,off,ok:!!POLY.cur,nan:POLY.L.badPixels?.()??0};}")
                await pg.evaluate("()=>{if(!/^(m|hall|way)-/.test(POLY.cur?.e?.id||''))POLY.act();for(let k=0;k<3;k++)POLY.frame(.06);}")
                B=Image.open(io.BytesIO(await pg.screenshot(type='jpeg',quality=88))).convert('RGB')
            except Exception as e:er.append('СБОЙ '+str(e)[:300]);s={'calls':0,'tris':0,'lights':0,'off':0,'ok':False};A=B=Image.new('RGB',(w,h))
            lum=ImageStat.Stat(A.convert('L')).mean[0];mv=ImageStat.Stat(ImageChops.difference(A,B).convert('L')).mean[0];why=[]
            if er:why.append('ошибки')
            if not s['ok']:why.append('сцена не открылась')
            if s['calls']>150:why.append('отрисовок>150')
            if s['tris']>150000:why.append('треугольников>150к')
            if s['lights']>4:why.append('ламп>4')
            if s.get('nan'):why.append(f"не числа: {s['nan']}")
            if s['off']:why.append('выключенные лампы')
            if lum<9:why.append('слишком темно')
            if lum>200:why.append('пересвет')
            bad+=bool(why);rep.append({'id':i,**s,'яркость':round(lum,1),'движение':round(mv,2),'замечания':why,'ошибки':er[:3]})
            print(('OK   ' if not why else 'FAIL ')+f"{i:26} отрисовок {s['calls']:>4} треуг {s['tris']:>7} ламп {s['lights']} яркость {lum:5.1f} движение {mv:5.2f} {', '.join(why)} {er[0] if er else ''}",flush=True);shots+=[(i,A),(i+' · действие',B)]
        await b.close()
    c=a.cols
    for k in range(0,len(shots),c*5):
        part=shots[k:k+c*5];im=Image.new('RGB',(w*c,h*((len(part)+c-1)//c)));d=ImageDraw.Draw(im)
        for j,(t,x) in enumerate(part):im.paste(x,(w*(j%c),h*(j//c)));d.text((w*(j%c)+6,h*(j//c)+4),t.split(' ')[0],fill='yellow')
        im.thumbnail((2400,2400));im.save(out/f'sheet-{k//(c*5)+1}.jpg',quality=85)
    (out/'report.json').write_text(json.dumps(rep,ensure_ascii=False,indent=1),encoding='utf8');print(f'ИТОГ: {"PASS" if not bad else "FAIL"} · сцен {len(rep)} · с замечаниями {bad}');return bool(bad)
if __name__=='__main__':sys.exit(asyncio.run(main()))
