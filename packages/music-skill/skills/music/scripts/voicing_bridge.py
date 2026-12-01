"""Offline four-voice chord bridge: scikit-learn L1 metric + NetworkX shortest path.
Explicit harmonies and anchors only; never alter existing MIDI or approve routes.
"""
from __future__ import annotations
import argparse, itertools, json, math, shutil, tempfile
from pathlib import Path
import numpy as np
import networkx as nx
from sklearn.metrics.pairwise import manhattan_distances
from pretty_midi_bridge import load, describe
from mido_bridge import build as build_midi

DEFAULT_RANGES=((43,60),(48,67),(53,74),(60,84))

def integer(x,lo,hi):
    return type(x) is int and lo<=x<=hi

def number(x,lo,hi):
    return type(x) in (int,float) and math.isfinite(x) and lo<=x<=hi

def anchor(value,base):
    if isinstance(value,list):
        pitches=value
    elif isinstance(value,dict):
        path=(base/value['midi']).resolve(strict=True)
        if not path.is_relative_to(base): raise ValueError('Anchor MIDI must be inside config directory')
        midi,ppqn=load(path); index=value['instrument']; beat=value['atBeat']
        if not integer(index,0,len(midi.instruments)-1) or midi.instruments[index].is_drum or not number(beat,0,2000):
            raise ValueError('Explicit pitched instrument and quarter-beat anchor required')
        tick=round(beat*ppqn)
        if abs(tick/ppqn-beat)>1e-6: raise ValueError('Anchor must lie on MIDI tick grid')
        pitches=sorted({n.pitch for n in midi.instruments[index].notes if midi.time_to_tick(n.start)<=tick<midi.time_to_tick(n.end)})
    else: raise ValueError('Anchor requires four pitches or a MIDI selector')
    if len(pitches)!=4 or any(not integer(p,21,108) for p in pitches) or sorted(set(pitches))!=pitches:
        raise ValueError('Anchor must contain exactly four ascending distinct piano pitches')
    return tuple(pitches)

def optimize(config,base):
    chords=config['chords']; bpm=config['bpm']; meter=config.get('meter',4); leap=config.get('maxLeap',7)
    ranges=config.get('ranges',DEFAULT_RANGES)
    counterpoint=config.get('counterpoint','none')
    if counterpoint not in ('none','strict'): raise ValueError('counterpoint must be none or strict')
    if counterpoint=='strict':
        from counterpoint_bridge import allowed_edges
    if not isinstance(chords,list) or not 2<=len(chords)<=12 or not number(bpm,30,220) or meter not in (3,4) or type(meter)!=int or not integer(leap,1,12):
        raise ValueError('2–12 chords, quarter BPM 30–220, 3/4 or 4/4, maxLeap 1–12 required')
    if len(ranges)!=4 or any(len(r)!=2 or not integer(r[0],21,108) or not integer(r[1],r[0],108) or r[1]-r[0]>24 for r in ranges):
        raise ValueError('Four explicit piano voice ranges of at most 24 semitones')
    start=anchor(config['entry'],base); end=anchor(config['exit'],base)
    layers=[]; beats=[]
    for i,c in enumerate(chords):
        pcs=c['pcs']; duration=c.get('beats',1); top=c.get('top'); bass=c.get('bassPc')
        if not isinstance(pcs,list) or len(pcs) not in (3,4) or any(not integer(x,0,11) for x in pcs) or len(set(pcs))!=len(pcs): raise ValueError('Explicit 3- or 4-note chord pitch classes required')
        if not number(duration,.25,8) or abs(duration*4-round(duration*4))>1e-8: raise ValueError('Chord length must be a multiple of 1/4 quarter beat')
        if top is not None and not integer(top,21,108): raise ValueError('Invalid fixed soprano')
        if bass is not None and bass not in pcs: raise ValueError('Bass must be chord tone')
        pool=[start] if i==0 else [end] if i==len(chords)-1 else itertools.product(*[[p for p in range(lo,hi+1) if p%12 in pcs] for lo,hi in ranges])
        def valid(v):
            return all(lo<=p<=hi for p,(lo,hi) in zip(v,ranges)) and all(0<b-a<=limit for a,b,limit in zip(v,v[1:],(19,12,12))) and {p%12 for p in v}==set(pcs) and (top is None or v[-1]==top) and (bass is None or v[0]%12==bass)
        layer=sorted(v for v in pool if valid(v))
        if not layer: raise ValueError(f'No voicing satisfies chord {i+1}')
        if len(layer)>256: raise ValueError('Narrow explicit voice ranges: maximum 256 candidates per chord')
        layers.append(layer); beats.append(duration)
    quarters=sum(beats)
    if abs(quarters/meter-round(quarters/meter))>1e-8 or quarters*60/bpm>120: raise ValueError('Bridge must have whole bars and duration <=120 seconds')
    graph=nx.DiGraph(); graph.add_nodes_from((i,j) for i,layer in enumerate(layers) for j in range(len(layer)))
    for i,(left,right) in enumerate(zip(layers,layers[1:])):
        a,b=np.asarray(left),np.asarray(right)
        # Actual scikit-learn pairwise L1 metric over voice-aligned MIDI pitches.
        costs=manhattan_distances(a,b)
        allowed=np.max(np.abs(a[:,None,:]-b[None,:,:]),axis=2)<=leap
        if counterpoint=='strict': allowed &= allowed_edges(a,b)
        graph.add_weighted_edges_from(((i,int(j)),(i+1,int(k)),int(costs[j,k])) for j,k in np.argwhere(allowed))
    try:
        path=nx.shortest_path(graph,(0,0),(len(layers)-1,0),weight='weight',method='dijkstra')
    except nx.NetworkXNoPath as exc: raise ValueError('No legal bridge; revise the progression/anchors/leap constraint') from exc
    chosen=[layers[i][j] for i,j in path]
    return chosen,beats,bpm,meter,int(nx.path_weight(graph,path,'weight')),list(map(len,layers))

def export(config,base,out):
    out=Path(out).resolve(); base=Path(base).resolve()
    if out.exists(): raise FileExistsError(out)
    chosen,beats,bpm,meter,cost,counts=optimize(config,base)
    velocity=config.get('velocity',70)
    if not integer(velocity,1,110): raise ValueError('Velocity 1–110 required')
    notes=[]; timeline=[]; elapsed=0.
    for pitches,duration in zip(chosen,beats):
        start=elapsed*60/bpm; elapsed+=duration; end=elapsed*60/bpm
        for j,p in enumerate(pitches): notes.append(dict(pitch=p,hand='left' if j<2 else 'right',velocity=velocity/127,start=start,end=end))
        timeline.append({'quarterStart':elapsed-duration,'quarters':duration,'pitches':list(pitches)})
    source={'piece':{'tempo':bpm,'beats':meter,'beatUnit':1},'performance':{'notes':notes,'totalSeconds':elapsed*60/bpm},'voiceLeading':{'engine':'scikit-learn + NetworkX','metric':'sum absolute semitone movement','cost':cost,'candidateCounts':counts,'counterpoint':config.get('counterpoint','none'),'timeline':timeline,'approved':False}}
    out.parent.mkdir(parents=True,exist_ok=True); temp=Path(tempfile.mkdtemp(prefix='.music-voicing-',dir=out.parent))
    try:
        build_midi(source).save(temp/'bridge.mid')
        midi,ppqn=load(temp/'bridge.mid'); profile=describe(midi,ppqn)
        expected=len(notes); actual=sum(len(i.notes) for i in midi.instruments)
        if actual!=expected or abs(profile['durationSeconds']-source['performance']['totalSeconds'])>.01: raise RuntimeError('MIDI roundtrip mismatch')
        (temp/'bridge.json').write_text(json.dumps(source,indent=2,allow_nan=False),encoding='utf-8')
        if out.exists(): raise FileExistsError(out)
        temp.rename(out)
    finally:
        if temp.exists(): shutil.rmtree(temp)
    return source

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('config',type=Path);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
    src=a.config.resolve(strict=True)
    if src.stat().st_size>65536: raise ValueError('Config too large')
    export(json.loads(src.read_text()),src.parent,a.out)

if __name__=='__main__': main()
