"""Transfer phrase-level velocity contours from original/licensed MIDI with Statsmodels LOWESS.
Pitch, note timing, meter and backing remain unchanged. Offline CPU only.
"""
from __future__ import annotations
import argparse, copy, hashlib, json, math, tempfile
from pathlib import Path
import numpy as np
import mido
import statsmodels
from statsmodels.nonparametric.smoothers_lowess import lowess
from pretty_midi_bridge import load
from mido_bridge import build
from fluidsynth_bridge import json_events


def profile(path, instrument, span=.45):
    midi,ppqn=load(path)
    if type(instrument) is not int or not 0<=instrument<len(midi.instruments) or midi.instruments[instrument].is_drum:
        raise ValueError('Explicit pitched reference instrument required')
    if not .2<=span<=1: raise ValueError('LOWESS span 0.2..1 required')
    groups={}
    for n in midi.instruments[instrument].notes:
        tick=midi.time_to_tick(n.start)
        groups.setdefault(tick,[]).append(n.velocity)
    if not 8<=len(groups)<=4096: raise ValueError('Reference phrase must contain 8–4096 distinct onsets')
    ticks=np.array(sorted(groups),dtype=float)
    x=(ticks-ticks[0])/(ticks[-1]-ticks[0])
    y=np.log([np.median(groups[t]) for t in ticks])
    # Robust local linear regression. Relative gain, not copying absolute loudness.
    sm=lowess(y,x,frac=max(span,min(1.,5/len(x))),it=2,is_sorted=True,return_sorted=False)
    if not np.isfinite(sm).all(): raise ValueError('Non-finite expression curve')
    return x,sm-np.median(sm)


def apply(source, reference, instrument, *, strength=.85, span=.45, max_db=5., hand='right'):
    if hand not in ('right','left','both') or not 0<=strength<=1 or not 0<=max_db<=8: raise ValueError('Invalid expression parameters')
    json_events(source)
    if 'performance' not in source: raise ValueError('Canonical MUSIC performance required')
    if 'expression' in source: raise ValueError('Use original unprocessed phrase; do not stack expression passes')
    x,curve=profile(reference,instrument,span)
    result=copy.deepcopy(source); notes=result['performance']['notes']
    selected=[n for n in notes if n.get('part','piano')=='piano' and n['velocity']>0 and (hand=='both' or n.get('hand')==hand)]
    times=sorted(set(n['start'] for n in selected))
    if len(times)<6: raise ValueError('Select a phrase with at least six distinct piano onsets')
    limit=max_db*math.log(10)/20
    gains={t:float(np.exp(np.clip(strength*np.interp((t-times[0])/(times[-1]-times[0]),x,curve),-limit,limit))) for t in times}
    changed=0
    for n in selected:
        old=n['velocity']; n['velocity']=float(np.clip(old*gains[n['start']],1/127,1)); changed+=n['velocity']!=old
    result['expression']={'engine':'Statsmodels LOWESS','version':statsmodels.__version__,'referenceSha256':hashlib.sha256(Path(reference).read_bytes()).hexdigest(),'instrument':instrument,'hand':hand,'strength':strength,'span':span,'maxVelocityGainDb':max_db,'changedNotes':changed,'approved':False,'timingUnchanged':True}
    # Revisions are not automatically approved for game routing.
    for key in ('voiceLeading','motifContinuation','rhythmGeneration'):
        if isinstance(result.get(key),dict) and 'approved' in result[key]: result[key]['approved']=False
    json_events(result)
    return result


def export(source_path, reference, instrument, output, *, conductor=None, **options):
    source_path=Path(source_path); out=Path(output).resolve()
    if source_path.stat().st_size>50_000_000 or out.exists(): raise ValueError('Bounded source and new output directory required')
    source=json.loads(source_path.read_text()); result=apply(source,reference,instrument,**options)
    ref=mido.MidiFile(conductor) if conductor else None
    before,after=build(source,ref),build(result,ref)
    def signature(mid):
        return [[m.copy(velocity=1).dict() if m.type=='note_on' and m.velocity else m.dict() for m in track] for track in mid.tracks]
    if before.ticks_per_beat!=after.ticks_per_beat or signature(before)!=signature(after): raise RuntimeError('Unexpected MIDI structural change')
    out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent,prefix='.music-expression-') as tmp:
        stage=Path(tmp)/'expression';stage.mkdir()
        after.save(stage/'phrase.mid'); (stage/'phrase.json').write_text(json.dumps(result,ensure_ascii=False,indent=2,allow_nan=False),encoding='utf-8')
        if out.exists(): raise FileExistsError(out)
        stage.rename(out)
    return result


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('source',type=Path);p.add_argument('reference',type=Path);p.add_argument('--instrument',type=int,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--conductor',type=Path);p.add_argument('--strength',type=float,default=.85);p.add_argument('--span',type=float,default=.45);p.add_argument('--max-db',type=float,default=5);p.add_argument('--hand',choices=['right','left','both'],default='right');a=p.parse_args()
    export(a.source,a.reference,a.instrument,a.out,conductor=a.conductor,strength=a.strength,span=a.span,max_db=a.max_db,hand=a.hand)

if __name__=='__main__':main()
