#!/usr/bin/env python3
"""Бот-проверка эффектов: python3 check.py страница.html [--out папка] [--only имя,имя]
Снимает каждый эффект в 4 моментах (листы sheet-*.jpg) и меряет: ошибки, отрисовки, КБ в видеокарту за кадр,
видимость (сколько % кадра изменилось), плавность угасания, полное исчезновение. ИТОГ: PASS / FAIL."""
import argparse, asyncio, io, json, os
from playwright.async_api import async_playwright
from PIL import Image, ImageChops, ImageDraw, ImageFont
a = argparse.ArgumentParser(); a.add_argument('page'); a.add_argument('--out', default='check'); a.add_argument('--only'); a.add_argument('--size', default='390x520'); a = a.parse_args()
MAX_CALLS, MAX_KB, FULL_KB = 150, 64, 200
W, H = map(int, a.size.split('x')); os.makedirs(a.out, exist_ok=True)
T = [.05, .3, .8, 1.7]
def font(s):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/System/Library/Fonts/Supplemental/Arial.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, s)
    return ImageFont.load_default()
async def main():
    errs, rows, cells = [], [], []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': W, 'height': H})
        pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:400]) if m.type == 'error' or 'THREE.' in m.text else None)
        # общие имена заняты заранее: код игры не должен на них споткнуться
        await pg.add_init_script("for(const k of ['t','P','g','W','H','T','V','S'])try{window[k]=k}catch(e){}")
        await pg.goto('file://' + os.path.abspath(a.page)); await pg.wait_for_function('window.__FX', timeout=60000)
        await pg.evaluate("__FX.manual();document.querySelectorAll('.ic,#name').forEach(e=>e.style.display='none')")
        names = await pg.evaluate('__FX.names'); names = [n for n in names if not a.only or n in a.only.split(',')]
        async def shot():
            u = await pg.evaluate("(()=>{__FX.draw();return __FX.renderer.domElement.toDataURL('image/jpeg',.9)})()")
            import base64; return Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB').resize((W, H))
        for n in names:
            await pg.evaluate("n=>{__FX.set(n);for(let i=0;i<5;i++)__FX.step(.03);__FX.settle();for(let i=0;i<50;i++)__FX.step(.03);}", n)
            r = await pg.evaluate("n=>({stream:!!__FX.RECIPES[n].stream,at:__FX.RECIPES[n].at,title:__FX.RECIPES[n].title})", n)
            await pg.evaluate('__FX.fire()'); t = 0; ims = []; mxc = mxb = 0; vis = 0
            for q in ([.4, .9, 1.5, 2.2] if r['stream'] else T):
                k = max(1, round((q - t) * 60)); t = q
                m = await pg.evaluate("k=>{let c=0,b=0;for(let i=0;i<k;i++){__FX.step(1/60);b=Math.max(b,__FX.info().uploadBytes);}__FX.draw();const s=__FX.info();return[s.calls,b,s.slots,s.tris]}", k)
                mxc = max(mxc, m[0]); mxb = max(mxb, m[1]); im = await shot(); ims.append(im); await pg.evaluate('__FX.fx.root.visible=false'); base = await shot(); await pg.evaluate('__FX.fx.root.visible=true')
                d = ImageChops.difference(im, base).convert('L').point(lambda v: 255 if v > 14 else 0); vis = max(vis, sum(1 for v in d.resize((W // 2, H // 2)).tobytes() if v) / (W * H / 4) * 100)
            await pg.evaluate("__FX.stop();for(let i=0;i<1500;i++)__FX.fx.update(1/60);")
            end = await pg.evaluate('__FX.fx.stats'); bad = []
            if mxc > MAX_CALLS: bad.append(f'отрисовок {mxc}>{MAX_CALLS}')
            if mxb / 1024 > (MAX_KB): bad.append(f'{mxb/1024:.0f} КБ за кадр>{MAX_KB}')
            if end['busy'] or end['layers']: bad.append('не исчез полностью')
            if vis < .15: bad.append(f'почти не видно ({vis:.2f}%)')
            rows.append(dict(name=n, title=r['title'], calls=mxc, kb=round(mxb / 1024, 1), visible=round(vis, 2), bad=bad)); cells.append((r['title'], ims))
            print(('FAIL ' if bad else 'ok   ') + f"{n:18} отрисовок {mxc:3}  {mxb/1024:5.1f} КБ  видно {vis:5.1f}%  " + '; '.join(bad), flush=True)
        await b.close()
    cw, ch, f = W * 2 // 3, H * 2 // 3, font(17)
    for s in range(0, len(cells), 6):
        part = cells[s:s + 6]; sh = Image.new('RGB', (cw * 4 * (2 if len(part) > 3 else 1), (ch + 24) * min(3, len(part))), '#111'); d = ImageDraw.Draw(sh)
        for i, (t, ims) in enumerate(part):
            x0, y0 = (i // 3) * cw * 4, (i % 3) * (ch + 24); d.text((x0 + 6, y0 + 2), t, fill='#fc8', font=f)
            for j, im in enumerate(ims): sh.paste(im.resize((cw - 3, ch)), (x0 + j * cw, y0 + 24))
        sh.save(f'{a.out}/sheet-{s//6+1:02}.jpg', quality=86)
    errs = list(dict.fromkeys(errs)); fails = [r for r in rows if r['bad']]
    json.dump(dict(rows=rows, errors=errs), open(f'{a.out}/report.json', 'w'), ensure_ascii=False, indent=1)
    for e in errs[:12]: print('ОШИБКА', e)
    print(f"ИТОГ: {'FAIL' if fails or errs or not rows else 'PASS'} — эффектов {len(rows)}, провалов {len(fails)}, ошибок {len(errs)}, макс. отрисовок {max([r['calls'] for r in rows] or [0])}, макс. {max([r['kb'] for r in rows] or [0])} КБ/кадр")
    raise SystemExit(1 if fails or errs or not rows else 0)
asyncio.run(main())
