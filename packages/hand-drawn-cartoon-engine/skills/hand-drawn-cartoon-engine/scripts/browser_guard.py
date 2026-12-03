"""Offline Chromium/Playwright visual smoke gate; not artistic or physical acceptance."""
import argparse, io, json, shutil
from pathlib import Path
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

def audit(html, chromium=None, candidate_hook=False, inline=False):
    html=Path(html).resolve(strict=True)
    if html.suffix.lower()!='.html': raise ValueError('HTML required')
    exe=chromium or shutil.which('chromium') or shutil.which('chromium-browser')
    results=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox'])
        try:
            for w,h in [(390,844),(844,390)]:
                ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,offline=True)
                external=[]; errors=[]
                def route(r):
                    if r.request.url.startswith(('http:','https:','ws:','wss:')):
                        external.append(r.request.url);r.abort()
                    else:r.continue_()
                ctx.route('**/*',route)
                page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
                page.on('requestfailed',lambda r:errors.append(f'Request failed: {r.url} ({r.failure})'))
                page.on('response',lambda r:errors.append(f'HTTP {r.status}: {r.url}') if r.status>=400 else None)
                try:
                    if inline: page.set_content(html.read_text(encoding='utf8'),wait_until='load',timeout=15000)
                    else: page.goto(html.as_uri(),wait_until='load',timeout=15000)
                    page.wait_for_timeout(500)
                    frames=[];samples=[]
                    for i in range(4):
                        frames.append(Image.open(io.BytesIO(page.screenshot(timeout=5000))).convert('RGB'))
                        if candidate_hook:samples.append(page.evaluate('window.__cartoonSample || null'))
                        page.wait_for_timeout(350)
                    contrast=min(max(hi-lo for lo,hi in f.getextrema()) for f in frames)
                    delta=max(sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3 for a,b in zip(frames,frames[1:]))
                    motion=not candidate_hook or (all(samples) and all(b['time']>a['time'] for a,b in zip(samples,samples[1:])) and len({s['arms'] for s in samples})>1 and len({s['legs'] for s in samples})>1)
                    ok=contrast>=20 and delta>.05 and motion and not errors and not external
                    results.append(dict(mode="inline" if inline else "file",viewport=[w,h],contrast=contrast,mean_pixel_delta=delta,hook_motion=bool(motion),external=external,errors=errors,smoke_pass=bool(ok)))
                finally:ctx.close()
        finally:browser.close()
    return results
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('html');p.add_argument('--chromium');p.add_argument('--candidate-hook',action='store_true');p.add_argument('--inline',action='store_true',help='In-memory diagnostics only; does not verify file://');a=p.parse_args();r=audit(a.html,a.chromium,a.candidate_hook,a.inline);print(json.dumps(r,indent=2));raise SystemExit(0 if all(x['smoke_pass'] for x in r) else 2)
