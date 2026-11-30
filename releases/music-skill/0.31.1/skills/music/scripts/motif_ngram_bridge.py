"""Original/licensed MUSIC motif bank -> constrained melody continuation using NLTK.
Offline, deterministic beam search; no corpus downloads or pretrained weights.
"""
from __future__ import annotations
import argparse, hashlib, json, math, shutil, tempfile
from functools import lru_cache
from pathlib import Path
from nltk.lm import Lidstone
from nltk.lm.preprocessing import padded_everygram_pipeline
import nltk
from mido_bridge import build
from pretty_midi_bridge import load, motifs


def integer(x,lo,hi): return type(x) is int and lo<=x<=hi

def read_json(path):
    p=Path(path)
    if p.stat().st_size>1024*1024: raise ValueError('JSON exceeds 1 MiB')
    return json.loads(p.read_text(encoding='utf-8'))


def train(bank):
    ms=bank.get('motifs')
    if bank.get('schema')!='music-motif-v1' or not isinstance(ms,list) or not 1<=len(ms)<=32: raise ValueError('Invalid motif bank')
    phrases=[]; rhythm=[]
    for m in ms:
        iv,gs=m['intervals'],m['gaps']
        if len(iv)!=5 or len(gs)!=5 or any(not integer(x,-87,87) for x in iv) or any(type(g) not in (int,float) or not math.isfinite(g) or not 0<g<=4 for g in gs): raise ValueError('Invalid motif')
        phrases.append([str(i) for i in iv]); rhythm.append([f'{i}:{max(1,round(g*4))}' for i,g in zip(iv,gs)])
    models=[]
    for corpus in (phrases,rhythm):
        grams,vocab=padded_everygram_pipeline(3,corpus)
        model=Lidstone(.15,3); model.fit(grams,vocab); models.append(model)
    return models


def generate(bank, plan):
    a,b=train(bank); slots=plan['slots']; prefix=plan['prefix']; bpm=plan['bpm']; meter=plan.get('meter',4)
    low,high=plan.get('range',[60,84]); leap=plan.get('maxLeap',7); width=plan.get('beamWidth',64)
    if not isinstance(slots,list) or not 6<=len(slots)<=64 or not isinstance(prefix,list) or not 1<=len(prefix)<len(slots) or len(prefix)>6: raise ValueError('6–64 slots, 1–6 fixed prefix pitches and at least one new note required')
    if type(bpm) not in (int,float) or not math.isfinite(bpm) or not 30<=bpm<=220 or not integer(meter,2,6) or not integer(low,21,108) or not integer(high,low,108) or high-low>36 or not integer(leap,1,12) or not integer(width,8,128): raise ValueError('Invalid tempo, range or search bounds')
    last=plan.get('lastPitch'); velocity=plan.get('velocity',75)
    if last is not None and not integer(last,low,high): raise ValueError('Invalid last pitch')
    if not integer(velocity,1,110): raise ValueError('Invalid velocity')
    ticks=[]; options=[]
    for i,s in enumerate(slots):
        d=s['beats']; pcs=s['pcs']
        if type(d) not in (int,float) or not math.isfinite(d) or not .25<=d<=4 or abs(d*4-round(d*4))>1e-8 or not isinstance(pcs,list) or not 1<=len(pcs)<=12 or any(not integer(p,0,11) for p in pcs): raise ValueError('Slots require explicit pitch classes and quarter-beat grid')
        ticks.append(round(d*4)); allowed=tuple(p for p in range(low,high+1) if p%12 in pcs and (last is None or i!=len(slots)-1 or p==last))
        if not allowed: raise ValueError('No legal pitch in slot')
        options.append(allowed)
    total=sum(ticks)/4
    if sum(ticks)%(4*meter) or total*60/bpm>120: raise ValueError('Whole bars, <=120 seconds required')
    if any(not integer(p,low,high) or p not in options[i] for i,p in enumerate(prefix)) or any(abs(y-x)>leap for x,y in zip(prefix,prefix[1:])): raise ValueError('Prefix violates harmony/range/leap; never rewrite it')
    def context(pitches,joint):
        pairs=list(enumerate(zip(pitches,pitches[1:])))
        t=[f'{y-x}:{ticks[i]}' if joint else str(y-x) for i,(x,y) in pairs[-2:]]
        return tuple((['<s>']*(2-len(t)))+t)
    @lru_cache(maxsize=65536)
    def cost(interval,gap,ca,cb):
        # Backoff blend prevents a rare rhythmic token overwhelming melodic statistics.
        p=.8*a.score(str(interval),ca)+.2*a.score(str(interval))
        q=.8*b.score(f'{interval}:{gap}',cb)+.2*b.score(f'{interval}:{gap}')
        return -(.8*math.log(p)+.2*math.log(q))+.025*abs(interval)
    beam=[(0.,tuple(prefix))]
    for i in range(len(prefix),len(slots)):
        candidates=[]
        for score,pitches in beam:
            ca,cb=context(pitches,False),context(pitches,True)
            for p in options[i]:
                iv=p-pitches[-1]
                if abs(iv)<=leap:
                    candidates.append((score+cost(iv,ticks[i-1],ca,cb),pitches+(p,)))
        if not candidates: raise ValueError(f'No feasible continuation at slot {i+1} within bounded search; revise explicit constraints')
        beam=sorted(candidates)[:width]
    score,pitches=beam[0]; notes=[]; t=0
    for p,d in zip(pitches,ticks):
        start=t/4*60/bpm; t+=d; end=t/4*60/bpm
        notes.append(dict(pitch=p,hand='right',start=start,end=end,velocity=velocity/127))
    return dict(piece=dict(tempo=bpm,beats=meter,beatUnit=1),performance=dict(notes=notes,totalSeconds=total*60/bpm),motifContinuation=dict(engine='NLTK Lidstone trigram',version=nltk.__version__,prefix=list(prefix),pitches=list(pitches),score=score,beamWidth=width,approved=False))


def export(bank_path,plan_path,out):
    out=Path(out).resolve()
    if out.exists(): raise FileExistsError(out)
    source=generate(read_json(bank_path),read_json(plan_path))
    source['motifContinuation']['sourceSha256']=hashlib.sha256(Path(bank_path).read_bytes()).hexdigest()
    out.parent.mkdir(parents=True,exist_ok=True); tmp=Path(tempfile.mkdtemp(prefix='.music-ngram-',dir=out.parent))
    try:
        build(source).save(tmp/'phrase.mid')
        midi,ppqn=load(tmp/'phrase.mid')
        pitched=[i for i in midi.instruments if not i.is_drum and i.notes]
        expected=source['motifContinuation']['pitches']
        if len(pitched)!=1 or [n.pitch for n in sorted(pitched[0].notes,key=lambda n:n.start)]!=expected: raise RuntimeError('MIDI roundtrip mismatch')
        index=midi.instruments.index(pitched[0]); new_bank=dict(schema='music-motif-v1',source='NLTK:'+Path(bank_path).name,sha256=hashlib.sha256((tmp/'phrase.mid').read_bytes()).hexdigest(),motifs=motifs(midi,ppqn,index))
        for name,obj in [('phrase.json',source),('motifs.json',new_bank)]: (tmp/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2,allow_nan=False),encoding='utf-8')
        if out.exists(): raise FileExistsError(out)
        tmp.rename(out)
    finally:
        if tmp.exists(): shutil.rmtree(tmp)
    return source


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('bank',type=Path);p.add_argument('plan',type=Path);p.add_argument('--out',type=Path,required=True);a=p.parse_args();export(a.bank,a.plan,a.out)

if __name__=='__main__': main()
