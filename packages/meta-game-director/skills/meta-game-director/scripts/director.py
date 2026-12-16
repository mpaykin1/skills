"""META GAME DIRECTOR: project-local plan, aligned visual metric, video frame, offline startup probe."""
import argparse, hashlib, json, shutil, subprocess
from pathlib import Path

STAGES = ('reference','skills','architecture','playable_loop','story','world','characters','model_detail','living_world','motion','visual_parity','art','lighting','camera','audio','mobile_ui','game_feel','balance','story_logic','bug_fix','optimization','final_gate','finish')


def next_stage(state_path):
    import networkx as nx
    from jsonschema import validate
    state = json.loads(state_path.read_text()) if state_path.exists() else {}
    validate(state, {'type':'object','additionalProperties':False,'properties':{'done':{'type':'object','propertyNames':{'enum':list(STAGES)},'additionalProperties':{'type':'object','required':['artifact','sha256'],'properties':{'artifact':{'type':'string'},'sha256':{'type':'string','pattern':'^[a-f0-9]{64}$'}}}},'blocked':{'type':'object','propertyNames':{'enum':list(STAGES)},'additionalProperties':{'type':'string','minLength':1}}}})
    graph = nx.DiGraph(); graph.add_nodes_from(STAGES); graph.add_edges_from(zip(STAGES, STAGES[1:]))
    if not nx.is_directed_acyclic_graph(graph): raise ValueError('cyclic pipeline')
    done = set(); root = state_path.resolve().parent
    for stage in nx.topological_sort(graph):
        entry = state.get('done', {}).get(stage)
        if entry and set(graph.predecessors(stage)) <= done:
            path = (root / entry['artifact']).resolve()
            if path.is_relative_to(root) and path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest() == entry['sha256']:
                done.add(stage)
        if stage not in done:
            reason = state.get('blocked', {}).get(stage)
            return {'status':'blocked' if reason else 'next','stage':stage,'reason':reason,'verified_artifacts':len(done),'total':len(STAGES)}
    return {'status':'complete_artifact_chain','verified_artifacts':len(done),'total':len(STAGES)}


def compare(a, b, minimum):
    import cv2
    from skimage.metrics import structural_similarity
    import numpy as np
    x, y = [cv2.imread(str(p), cv2.IMREAD_COLOR) for p in (a,b)]
    if x is None or y is None or x.shape != y.shape or min(x.shape[:2]) < 7:
        raise ValueError('matched readable frames at same resolution (>=7px) required')
    s = float(structural_similarity(x,y,channel_axis=2,data_range=255))
    return {'ssim':s,'mean_absolute_rgb_error':float(np.abs(x.astype(float)-y.astype(float)).mean()),'pass':s>=minimum,'threshold':minimum,'scope':'aligned frames only; not overall fidelity'}


def frame(video, seconds, output):
    subprocess.run(['ffmpeg','-nostdin','-v','error','-n','-i',str(video),'-ss',str(seconds),'-frames:v','1',str(output)],check=True)
    if not output.is_file() or not output.stat().st_size: raise ValueError('no frame at requested time')
    return {'frame':str(output)}


def smoke(html):
    from playwright.sync_api import sync_playwright
    if not html.is_file(): raise ValueError('HTML not found')
    errors=[]; external=[]
    with sync_playwright() as p:
        executable = shutil.which('chromium') or shutil.which('google-chrome')
        browser=p.chromium.launch(executable_path=executable)
        try:
            page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
            page.on('pageerror',lambda error: errors.append(str(error)))
            page.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' else None)
            def route(r):
                if r.request.url.startswith(('http:','https:')): external.append(r.request.url); r.abort()
                else: r.continue_()
            page.route('**/*',route)
            try: page.goto(html.resolve().as_uri(),wait_until='load',timeout=15000)
            except Exception as exc: return {'pass':False,'status':'blocked','reason':str(exc),'scope':'browser startup'}
            timings=page.evaluate('''() => new Promise(resolve => {let t=[];setTimeout(()=>resolve([]),5000);function tick(x){t.push(x);if(t.length===61)resolve(t.slice(1).map((v,i)=>v-t[i]));else requestAnimationFrame(tick)} requestAnimationFrame(tick)})''')
            return {'pass':not errors and not external and bool(timings),'errors':errors,'external_requests':external,'html_bytes':html.stat().st_size,'raf_median_ms':sorted(timings)[len(timings)//2] if timings else None,'scope':'offline startup in Chromium; not gameplay, GPU FPS or iOS certification'}
        finally: browser.close()


def main():
    p=argparse.ArgumentParser(); s=p.add_subparsers(dest='mode',required=True)
    q=s.add_parser('next');q.add_argument('state',type=Path)
    q=s.add_parser('compare');q.add_argument('reference',type=Path);q.add_argument('candidate',type=Path);q.add_argument('--aligned',action='store_true',required=True);q.add_argument('--min-ssim',type=float,required=True)
    q=s.add_parser('frame');q.add_argument('video',type=Path);q.add_argument('seconds',type=float);q.add_argument('output',type=Path)
    q=s.add_parser('smoke');q.add_argument('html',type=Path)
    a=p.parse_args()
    if a.mode=='next': result=next_stage(a.state)
    elif a.mode=='compare':
        if not 0<=a.min_ssim<=1: p.error('min-ssim must be in [0,1]')
        result=compare(a.reference,a.candidate,a.min_ssim)
    elif a.mode=='frame': result=frame(a.video,a.seconds,a.output)
    else: result=smoke(a.html)
    print(json.dumps(result,ensure_ascii=False));return 1 if result.get('pass') is False or result.get('status')=='blocked' else 0

if __name__=='__main__': raise SystemExit(main())
