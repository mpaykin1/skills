# python3 scripts/check_demo.py assets/demo-three.html папка — пример на Three.js: герой прыгает и падает, земля трясётся, монстры висят; 0 ошибок
import asyncio,sys,os,json
from playwright.async_api import async_playwright
H=os.path.abspath(sys.argv[1]);O=sys.argv[2];os.makedirs(O,exist_ok=True)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':900,'height':560});er=[];ev={};ways=set()
        pg.on('pageerror',lambda e:er.append(str(e)));pg.on('console',lambda m:er.append(m.text[:600]) if m.type in('error','warning') and 'Driver' not in m.text else None)
        for seed in (4,5,6):
            await pg.goto(f'file://{H}?qa&seed={seed}');await pg.wait_for_function("document.body.dataset.ready",timeout=60000)
            r=json.loads(await pg.evaluate("""()=>{const C=CHASM,G=C.G,h=C.hero;let jump=0,hint=0,back=0;for(let i=0;i<700;i++)C.tick(1/60);
const l=G.fixed.loops.find(l=>l.big).p;for(let k=0;k<l.length;k+=7){const p=l[k];if(Math.hypot(p[0],p[1])>8||p[2]<.6)continue;const s=[p[0]+p[3]*3,p[1]+p[4]*3],g=G.gap(...s,p[0]-p[3]*4,p[1]-p[4]*4);if(!g||!g.exit||g.width>2.8||G.edge(...s)<1)continue;
for(const mode of [1,0]){Object.assign(h,{x:s[0],z:s[1],y:G.height(...s),vx:-p[3]*4.3,vz:-p[4]*4.3,vy:0,air:false});C.ED.down=0;let j=0,n=C.FL.count;for(let i=0;i<200;i++){if(!C.FL.active&&!h.air){h.vx=-p[3]*4.3;h.vz=-p[4]*4.3}if(C.hint())hint=1;if(mode&&!j&&G.edge(h.x,h.z)<.4){j=1;h.vy=5.1;h.air=true;h.vx=-p[3]*5;h.vz=-p[4]*5}if(h.air&&!C.FL.active){h.vx=-p[3]*5;h.vz=-p[4]*5}C.tick(1/60);if(mode&&j&&!h.air){jump+=C.FL.count===n&&!C.FL.active?1:0;break}if(!mode&&C.FL.count>n&&!C.FL.active){back++;break}}}if(jump>2&&back>2)break}
C.render();return JSON.stringify({jump,back,hint,ev:C.ev,ways:Object.keys(C.log),nan:!isFinite(h.x+h.y+h.z)})}"""))
            await pg.screenshot(path=f'{O}/{seed}.png');print(seed,r);ways|=set(r['ways']);[ev.__setitem__(k,1) for k in r['ev']]
            if r['nan'] or not r['jump'] or not r['back'] or not r['hint']:er.append(f'мир {seed}: прыжок/возврат/подсказка')
        for k in('warn','open','dust','crumble','shake','done','drop','dark','back','grip'):
            if k not in ev:er.append('нет события '+k)
        print('способы',sorted(ways));print('ИТОГ: '+('FAIL '+str(er[:5]) if er else 'PASS'));await b.close();sys.exit(bool(er))
asyncio.run(main())
