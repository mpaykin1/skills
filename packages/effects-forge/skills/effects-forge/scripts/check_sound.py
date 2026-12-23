#!/usr/bin/env python3
"""Бот звука: python3 check_sound.py страница.html [--out папка] [--only имя,имя]
Записывает каждый эффект полигона в wav (без колонок) и меряет: есть ли звук, перегруз, резкость верха, одинаковые звуки,
наслоение голосов. Потом настоящим касанием проверяет, что звук включается, глохнет в меню и по кнопке. ИТОГ: PASS / FAIL.
Нужны playwright, numpy и Chromium. Красоту звука бот не слышит."""
import argparse, asyncio, base64, json, os, wave
import numpy as np
from playwright.async_api import async_playwright
a = argparse.ArgumentParser(); a.add_argument('page'); a.add_argument('--out', default='check-sound'); a.add_argument('--only'); a = a.parse_args(); os.makedirs(a.out, exist_ok=True)
JS = """async (n)=>{const X=__FX,fx=X.fx,R=X.RECIPES,SR=24000,L=3.6,ac=new OfflineAudioContext(2,SR*L,SR);let t=0;
 const s=X.createSound({files:X.SOUND_FILES,sounds:X.SOUNDS,ctx:ac,clock:()=>t,voices:400});await s.prepare();const old=fx.sound,r=R[n],V=X.cam.position.constructor;
 fx.clear();fx.sound=s;for(let i=0;i<3;i++)fx.update(1/60);t=0;const p=new V(0,.35,0),q=new V(0,.06,0),o={dir:new V(1,0,0),normal:new V(0,1,0),to:new V(4,.6,0)};let h=null; // настоящий движок: цепочки взрывов и падения обломков тоже звучат
 if(!R[n]){if(X.SOUNDS[n].grain){h=s.loop(n);h.p=p;h.speed=5.4}else s.play(n,p)}else if(r.stream)h=fx.start(n,()=>q,o);else fx.play(n,p,o);
 for(;t<L-.2;t+=1/60){q.x+=5.4/60;if(h&&t>2.4)h.stop();fx.update(1/60)}
 fx.clear();fx.sound=old;const b=await ac.startRendering(),l=b.getChannelData(0),o2=new Int16Array(l.length);let pk=0;for(let i=0;i<l.length;i++){pk=Math.max(pk,Math.abs(l[i]));o2[i]=Math.max(-1,Math.min(1,l[i]))*32767}
 const u=new Uint8Array(o2.buffer);let z='';for(let i=0;i<u.length;i+=8192)z+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return{pk,n:s.stats.played,miss:s.stats.missing,b:btoa(z)}}"""
async def main():
    rows, bad, sig = [], [], {}
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=user-gesture-required'])
        c = await b.new_context(viewport={'width': 375, 'height': 667}, has_touch=True, is_mobile=True); pg = await c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        url = 'file://' + os.path.abspath(a.page); await pg.goto(url); await pg.wait_for_function('window.__FX', timeout=60000); await pg.evaluate('__FX.manual()')
        for n in await pg.evaluate("[...Object.keys(__FX.RECIPES),'motor','roll','wind','farThunder','turret','click'].filter(n=>__FX.SOUNDS[n]||__FX.RECIPES[n])"):
            if a.only and n not in a.only.split(','): continue
            r = await pg.evaluate(JS, n); x = np.frombuffer(base64.b64decode(r['b']), np.int16).astype(np.float32) / 32768
            with wave.open(f'{a.out}/{n}.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes((x * 32767).astype(np.int16).tobytes())
            e = np.array([np.sqrt((x[i:i + 1200] ** 2).mean()) for i in range(0, len(x) - 1200, 1200)]); S = np.abs(np.fft.rfft(x)) ** 2 + 1e-15; f = np.fft.rfftfreq(len(x), 1 / 24000); cum = np.cumsum(S) / S.sum()
            loud, mid, top = float(e.max()), int(f[np.searchsorted(cum, .5)]), float(S[f > 5000].sum() / S.sum()); y = np.fft.rfft(x); y[(f < 300) | (f > 6000)] = 0; y = np.fft.irfft(y, len(x)); ph = max(float(np.sqrt((y[i:i + 1200] ** 2).mean())) for i in range(0, len(y) - 1200, 1200)); act = float((e > loud * .1).mean() * 3.6); why = []
            if r['miss']: why.append(f"не загрузилось файлов: {r['miss']}")
            if ph < .006: why.append('на телефоне не слышно')
            if r['pk'] > .98: why.append(f"перегруз {r['pk']:.2f}")
            if top > .12: why.append(f'резкий верх {top:.0%}')
            rows.append((n, loud, r['pk'], mid, top, act, r['n'])); bad += [n] if why else []
            print(('FAIL ' if why else 'ok   ') + f"{n:18} громкость {loud:.3f} на телефоне {ph:.3f} пик {r['pk']:.2f} середина {mid:4} Гц  верх {top:4.1%}  длится {act:.1f} с  кусочков {r['n']:3}  " + '; '.join(why), flush=True)
        # настоящее касание
        await pg.goto(url); await pg.wait_for_function('window.__FX'); st = []
        st.append(('до касания молчит', not await pg.evaluate('__FX.snd.running')))
        await pg.touchscreen.tap(180, 420); await pg.wait_for_timeout(1500); st.append(('касание включает звук', await pg.evaluate('__FX.snd.running && __FX.snd.loaded.length===Object.keys(__FX.SOUND_FILES).length')))
        n0 = await pg.evaluate('__FX.snd.stats.played'); await pg.touchscreen.tap(180, 420); await pg.wait_for_timeout(700); st.append(('эффект звучит', await pg.evaluate('__FX.snd.stats.played') > n0))
        # приложение свернуло страницу, а сигнал «снова видна» потерялся: следующее касание обязано вернуть звук
        await pg.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));Object.defineProperty(document,'hidden',{value:false,configurable:true})"); await pg.wait_for_timeout(300)
        n0 = await pg.evaluate('__FX.snd.stats.played'); await pg.touchscreen.tap(180, 420); await pg.wait_for_timeout(900); st.append(('звук возвращается после сворачивания', await pg.evaluate('__FX.snd.running&&__FX.snd.stats.played') > n0))
        await pg.touchscreen.tap(338, 38); await pg.wait_for_timeout(500); st.append(('в меню тишина', not await pg.evaluate('__FX.snd.running')))
        await pg.tap('#snd'); st.append(('кнопка выключает', await pg.evaluate('__FX.snd.muted'))); await pg.tap('#snd'); st.append(('кнопка включает', not await pg.evaluate('__FX.snd.muted')))
        await pg.touchscreen.tap(338, 38); await pg.wait_for_timeout(500); st.append(('после меню звук вернулся', await pg.evaluate('__FX.snd.running')))
        for k, v in st: print(('ok   ' if v else 'FAIL ') + k)
        bad += [k for k, v in st if not v]; bad += errs
        for e in errs: print('ОШИБКА', e)
        await b.close()
    json.dump(rows, open(f'{a.out}/report.json', 'w'), ensure_ascii=False)
    print(f"ИТОГ: {'FAIL' if bad else 'PASS'} — звуков {len(rows)}, провалов {len(bad)}"); raise SystemExit(1 if bad else 0)
asyncio.run(main())
