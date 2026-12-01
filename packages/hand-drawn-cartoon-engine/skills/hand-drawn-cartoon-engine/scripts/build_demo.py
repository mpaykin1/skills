"""Bundle the existing capsule artwork and real Rapier WASM into one HTML file."""
import argparse
from pathlib import Path
import subprocess

root = Path(__file__).resolve().parent.parent

def build(esbuild):
    candidate = (root / 'previews/capsule-illustrated-v2.html').read_text(encoding='utf8')
    art, script = candidate.split('<script>', 1)
    script = script.split('</script>', 1)[0]
    ambient = script[script.index('const $='):script.index('let W,H,S,')]
    resize = script[script.index('function resize()'):script.index('const mix=')]
    scenery = script[script.index('let w=TAU/period, p=pose(t)'):script.index(" $('head').setAttribute")]
    scenery = scenery[scenery.index("\n $('planet')"):]
    scene = f"""
import {{ advanceCabin, drawPassenger }} from './capsule_demo.mjs';
{ambient}
let W,H,S,t=0,last=null;
{resize}
const xy=p=>p.x.toFixed(2)+' '+p.y.toFixed(2);
function frame(now) {{
    const seconds=last===null?0:Math.min(.1,(now-last)/1000);
    last=now;
    advanceCabin(seconds);
    const pose=drawPassenger();
    t=pose.time;
    const w=TAU/period;
    const cx=W*(W>H?.62:.675)+S*pose.cabin.x;
    const cy=H*(W>H?.48:.535)+S*pose.cabin.y;
    const tilt=.14+pose.cabin.angle;
    {scenery}
    $('head').setAttribute('transform','translate('+xy(pose.head)+') rotate('+pose.headAngle+')');
    const midpoint={{x:(pose.top.x+pose.bottom.x)/2,y:(pose.top.y+pose.bottom.y)/2}};
    $('body').setAttribute('d','M'+xy(pose.top)+' Q'+xy(midpoint)+' '+xy(pose.bottom));
    $('armsFar').setAttribute('d',pose.paths[0]);
    $('arms').setAttribute('d',pose.paths[1]);
    $('legsFar').setAttribute('d',pose.paths[2]+' l-2.4 0.3');
    $('legs').setAttribute('d',pose.paths[3]+' l2.4 0.3');
    window.__cartoonSample=pose;
    requestAnimationFrame(frame);
}}
document.addEventListener('visibilitychange',()=>{{last=null;}});
requestAnimationFrame(frame);
"""
    bundle = subprocess.run(
        [esbuild, '--bundle', '--format=esm', '--minify', '--legal-comments=inline', '--sourcefile=capsule-entry.mjs'],
        cwd=root / 'scripts', input=scene, text=True, capture_output=True, check=True,
    ).stdout.replace('</script', '<\\/script')
    license_text = (root / 'references/LICENSE-RAPIER.txt').read_text(encoding='utf8')
    art = art.replace('<g id="person"', '<path d="M25-4 Q22-3 22 0 L23 10 Q23 14 26 14" fill="none" stroke="#425661" stroke-width="2.8" stroke-linecap="round"/><path d="M23 0 L24 10" stroke="#c4d5d5" opacity=".85" stroke-linecap="round"/><g id="person"', 1)
    art += '<!-- Rapier 2D © Dimforge contributors.\n' + license_text + '\n-->\n'
    art = art.replace('Atmospheric descent — illustrated motion preview', 'Atmospheric descent — Rapier preview')
    (root / 'demo.html').write_text(art + '<script type="module">' + bundle + '</script></html>\n', encoding='utf8')

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--esbuild', default=str(root / 'scripts/node_modules/.bin/esbuild'))
    build(parser.parse_args().esbuild)
