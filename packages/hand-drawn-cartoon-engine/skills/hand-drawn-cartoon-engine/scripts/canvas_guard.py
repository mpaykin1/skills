"""Verify the real Canvas renderer, reference parity and anti-regression mutations."""
import argparse
import io
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

SIZES = [(390, 844), (844, 390), (1920, 1080), (2560, 1080)]
INSTRUMENT = """()=>{
  window.__writes=0;
  window.__queue=[];
  window.requestAnimationFrame=fn=>{window.__queue.push(fn);return window.__queue.length;};
  window.cancelAnimationFrame=()=>{};
}"""
CLOCK = """n=>{for(let i=0;i<n;i++){
  window.__clock=(window.__clock??-1)+1;
  const q=window.__queue.splice(0);
  for(const f of q)f(window.__clock*1000/60);
}}"""


def capture(page, html, path, inline, watch=True):
    errors, requests = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.on('request', lambda req: requests.append(req.url) if req.url.startswith(('http:', 'https:')) else None)
    # File navigation resets the document; init script is installed before navigation.
    if inline:
        page.evaluate(INSTRUMENT)
        page.set_content(html)
    else:
        page.add_init_script('('+INSTRUMENT+')()')
        page.goto(path.resolve().as_uri())
    page.wait_for_function('!!window.__cartoonSample', timeout=6000, polling=50)
    # Ignore initial DOM parsing/baking. Watch all changes during actual frames.
    page.evaluate("""()=>{
      window.__writes=0;
      new MutationObserver(records=>{window.__writes+=records.length;})
        .observe(document,{subtree:true,attributes:true,childList:true,characterData:true});
    }""")
    samples, frames = [], []
    for count in (181, 180):
        page.evaluate(CLOCK, count)
        samples.append(page.evaluate('window.__cartoonSample'))
        frames.append(np.array(Image.open(io.BytesIO(page.screenshot())).convert('RGB'), dtype=np.int16))
    assert not errors, errors
    assert not requests, requests
    assert samples[1]['time'] > samples[0]['time']
    assert samples[0]['arms'] != samples[1]['arms'] and samples[0]['legs'] != samples[1]['legs']
    assert frames[0].std() > 8 and np.mean(np.abs(frames[0]-frames[1])) > .08, 'blank/frozen canvas'
    if watch:
        assert page.evaluate('window.__writes') == 0, 'live DOM mutations'
        assert page.locator('canvas').count() == 1 and page.locator('svg').count() == 0
    return samples, frames


def parity(old, new):
    assert old[0] == new[0], 'IK pose differs'
    for a,b in zip(old[1],new[1]):
        diff = np.abs(a-b)
        assert diff.mean() < 1.0 and np.mean(diff.max(axis=2)<=10) > .98, 'art parity lost'
        # The small passenger must not disappear behind an excellent whole-screen score.
        h,w = a.shape[:2]
        s = min(h/620,w/1040) if w>h else min(w/570,h/1060)
        x,y = int(w*(.62 if w>h else .675)),int(h*(.48 if w>h else .535))
        region = diff[max(0,y-int(70*s)):y+int(70*s),max(0,x-int(60*s)):x+int(60*s)]
        assert region.mean() < 9, 'capsule/passenger parity lost'


def run(browser, html, path, inline, size, watch=True):
    page = browser.new_page(viewport=dict(zip(('width','height'), size)))
    try:
        return capture(page, html, path, inline, watch)
    finally:
        page.close()


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('html',type=Path)
    parser.add_argument('--reference',type=Path,required=True)
    parser.add_argument('--browser',choices=['chromium','webkit'],default='chromium')
    parser.add_argument('--executable')
    parser.add_argument('--inline',action='store_true')
    parser.add_argument('--mutations',action='store_true')
    args=parser.parse_args()
    html,ref=args.html.read_text(),args.reference.read_text()
    with sync_playwright() as p:
        opts={'headless':True}
        if args.executable: opts['executable_path']=args.executable
        browser=getattr(p,args.browser).launch(**opts)
        for size in SIZES:
            original=run(browser,ref,args.reference,args.inline,size,False)
            parity(original,run(browser,html,args.html,args.inline,size))
            print('PASS',size,'visible motion, zero live DOM mutations, original art/IK parity',flush=True)
        if args.mutations:
            size=SIZES[0]
            original=run(browser,ref,args.reference,args.inline,size,False)
            mutations={
                'direct DOM write':html.replace('function render(){','function render(){document.body.setAttribute("data-time",t);'),
                'indirect DOM write':html.replace('function render(){','function render(){document.body.dataset.time=t;'),
                'deceptive frozen output':html.replace('ctx.setTransform(D,0,0,D,0,0);ctx.fillStyle=sky;', 'if(t>0.4) {window.__cartoonSample={...window.__cartoonSample,time:t,arms:p.R.path,legs:p.RL.path};return;}ctx.setTransform(D,0,0,D,0,0);ctx.fillStyle=sky;')
            }
            for name, mutant in mutations.items():
                assert mutant != html, name
                try:
                    parity(original,run(browser,mutant,args.html,True,size))
                except AssertionError as error:
                    print('CAUGHT',name,str(error),flush=True)
                else:
                    raise AssertionError('escaped mutation: '+name)
        browser.close()
    print('PASS: '+('inline browser (not file URL)' if args.inline else 'file URL'))


if __name__=='__main__':
    main()
