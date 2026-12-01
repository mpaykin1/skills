"""Analyze original/licensed synchronous MIDI using PrettyMIDI; export MUSIC motif bank.
No MIDI rewriting or quantization. Mido validates the conductor; beat gaps use PPQN.
"""
from __future__ import annotations
import argparse, hashlib, json, math
from pathlib import Path
import numpy as np
import mido
import pretty_midi as pm


def load(path):
    path=Path(path)
    if path.stat().st_size>16*1024*1024: raise ValueError('MIDI exceeds 16 MiB')
    mf=mido.MidiFile(path)
    if mf.type not in (0,1) or not 0<mf.ticks_per_beat<=32767: raise ValueError('Synchronous PPQN MIDI required')
    # PrettyMIDI reads tempo and meter from conductor track 0 only.
    count=0
    for i,tr in enumerate(mf.tracks):
        tick=0
        for msg in tr:
            tick+=msg.time; count+=1
            if tick>=2_000_000 or count>200_000: raise ValueError('MIDI complexity limit')
            if msg.type in ('set_tempo','time_signature','key_signature') and i!=0:
                raise ValueError('Move tempo/meter/key events to track 0 with Mido first')
    if not 0<mf.length<=360: raise ValueError('MIDI duration must be within 360 seconds')
    midi=pm.PrettyMIDI(mido_object=mf)
    return midi,mf.ticks_per_beat


def describe(midi,ppqn):
    times,bpms=midi.get_tempo_changes()
    duration=float(midi.get_end_time())
    if not 0<duration<=360: raise ValueError('Invalid performance duration')
    instruments=[]
    for idx,ins in enumerate(midi.instruments):
        notes=ins.notes
        if not notes: continue
        vel=np.array([n.velocity for n in notes],dtype=float)
        lengths=np.array([n.end-n.start for n in notes],dtype=float)
        beats=np.array([(midi.time_to_tick(n.end)-midi.time_to_tick(n.start))/ppqn for n in notes],dtype=float)
        instruments.append(dict(index=idx,name=ins.name,program=ins.program,isDrum=ins.is_drum,
            notes=len(notes),pitchRange=[min(n.pitch for n in notes),max(n.pitch for n in notes)],
            velocityMean=float(vel.mean()),velocityStd=float(vel.std()),velocityP10P90=np.percentile(vel,[10,90]).tolist(),
            medianDurationSeconds=float(np.median(lengths)),medianDurationQuarterBeats=float(np.median(beats)),
            notesPerSecond=len(notes)/duration,pedalEvents=sum(c.number==64 for c in ins.control_changes)))
    if not instruments: raise ValueError('No notes found')
    chroma=midi.get_pitch_class_histogram(use_duration=True,use_velocity=True,normalize=True)
    return dict(schema='music-midi-profile-v1',engine='PrettyMIDI',durationSeconds=duration,ppqn=ppqn,
        tempos=[dict(seconds=float(t),quarterBpm=float(b)) for t,b in zip(times,bpms)],
        meters=[dict(seconds=s.time,numerator=s.numerator,denominator=s.denominator) for s in midi.time_signature_changes],
        keys=[dict(seconds=s.time,name=pm.key_number_to_key_name(s.key_number)) for s in midi.key_signature_changes],
        chroma=chroma.tolist(),instruments=instruments)


def motifs(midi,ppqn,index,min_pitch=21,max_pitch=108):
    if not 0<=index<len(midi.instruments): raise ValueError('Invalid melody instrument index')
    ins=midi.instruments[index]
    if ins.is_drum: raise ValueError('Percussion cannot provide melodic motifs')
    if not 0<=min_pitch<=max_pitch<=127: raise ValueError('Invalid pitch range')
    top={}
    for n in ins.notes:
        if min_pitch<=n.pitch<=max_pitch:
            tick=int(midi.time_to_tick(n.start))
            top[tick]=max(top.get(tick,-1),n.pitch)
    melody=sorted(top.items()); seen=set(); bank=[]
    for i in range(len(melody)-5):
        window=melody[i:i+6]
        intervals=tuple(b[1]-a[1] for a,b in zip(window,window[1:]))
        gaps=tuple(round((b[0]-a[0])/ppqn,6) for a,b in zip(window,window[1:]))
        k=(intervals,gaps)
        if any(abs(n)>87 for n in intervals) or any(not 0<g<=4 for g in gaps) or k in seen: continue
        bank.append(dict(intervals=list(intervals),gaps=list(gaps)));seen.add(k)
        if len(bank)==32: break
    if not bank: raise ValueError('Need six eligible melody onsets with gaps <=4 quarter beats')
    return bank


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input',type=Path);parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--motif-out',type=Path);parser.add_argument('--instrument',type=int)
    parser.add_argument('--min-pitch',type=int,default=21);parser.add_argument('--max-pitch',type=int,default=108)
    a=parser.parse_args()
    targets=[a.out]+([a.motif_out] if a.motif_out else [])
    if len(set(p.resolve() for p in targets))!=len(targets) or any(p.exists() or p.resolve()==a.input.resolve() for p in targets): raise ValueError('Distinct new output paths required')
    if a.motif_out and a.instrument is None: raise ValueError('Select melody instrument explicitly from profile')
    midi,ppqn=load(a.input); profile=describe(midi,ppqn)
    digest=hashlib.sha256(a.input.read_bytes()).hexdigest(); profile['sha256']=digest
    bank=None
    if a.motif_out:
        bank=dict(schema='music-motif-v1',source='PrettyMIDI:'+a.input.name,sha256=digest,motifs=motifs(midi,ppqn,a.instrument,a.min_pitch,a.max_pitch))
    def scalar(x):
        if isinstance(x,np.generic): return x.item()
        raise TypeError(type(x).__name__)
    payloads=[(target,json.dumps(obj,ensure_ascii=False,indent=2,allow_nan=False,default=scalar)) for target,obj in [(a.out,profile)]+([(a.motif_out,bank)] if bank else [])]
    for target,payload in payloads:
        target.parent.mkdir(parents=True,exist_ok=True)
        with target.open('x',encoding='utf-8') as f: f.write(payload)

if __name__=='__main__':main()
