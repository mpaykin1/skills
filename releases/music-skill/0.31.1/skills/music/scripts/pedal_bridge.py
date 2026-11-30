"""Constraint-based offline GM piano sustain pedal (CC64) using real KiwiSolver.
Input: canonical MUSIC MIDI from Mido, with explicit harmonic boundaries in seconds.
No note timing, pitch, velocity or conductor modifications.
"""
from __future__ import annotations
import argparse, copy, json, math, tempfile
from pathlib import Path
import kiwisolver as kiwi
import mido
from mido_bridge import conductor
from pretty_midi_bridge import load


def absolute(track):
    t=0
    for m in track:
        t+=m.time
        yield t,m


def signature(mf):
    return [[(t,m.copy(time=0).dict()) for t,m in absolute(tr)
             if not (m.type=='control_change' and m.channel==0 and m.control==64)] for tr in mf.tracks]


def plan(src, boundaries, *, max_beats=3., guard_beats=.08, delay_beats=.04):
    src=Path(src); midi,ppqn=load(src); mf=mido.MidiFile(src)
    if mf.type!=1 or not isinstance(boundaries,list) or not 2<=len(boundaries)<=129 or any(type(t) not in (int,float) or not math.isfinite(t) for t in boundaries):
        raise ValueError('Canonical format-1 MUSIC MIDI and 2–129 explicit boundaries required')
    if boundaries[0]!=0 or abs(boundaries[-1]-mf.length)>.005 or any(b<=a for a,b in zip(boundaries,boundaries[1:])): raise ValueError('Boundaries must cover the complete MIDI duration')
    if not all(type(x) in (int,float) and math.isfinite(x) for x in (max_beats,guard_beats,delay_beats)) or not .5<=max_beats<=8 or not .025<=guard_beats<=.25 or not .01<=delay_beats<=.2: raise ValueError('Invalid pedal durations (quarter beats)')
    _,to_tick,_=conductor({},mf)
    grid=[to_tick(t) for t in boundaries]
    if any(b<=a for a,b in zip(grid,grid[1:])): raise ValueError('Boundaries collapse on MIDI tick grid')
    channels=[i for i,tr in enumerate(mf.tracks) if any(getattr(m,'channel',-1)==0 for m in tr)]
    if len(channels)!=1: raise ValueError('Expected one canonical GM piano channel-0 track')
    index=channels[0]; tr=mf.tracks[index]; active={}; notes=[]; programs=[]
    for t,m in absolute(tr):
        if m.is_meta: continue
        if getattr(m,'channel',-1)!=0 or m.type not in ('program_change','note_on','note_off'): raise ValueError('Use unpedalled canonical piano track with no other controllers')
        if m.type=='program_change': programs.append(m.program); continue
        if m.type=='note_on' and m.velocity:
            if m.note in active: raise ValueError('Overlapping repeated pitch in piano track')
            active[m.note]=t
        else:
            if m.note not in active: raise ValueError('Unmatched note off')
            a=active.pop(m.note)
            if t<=a: raise ValueError('Invalid note duration')
            notes.append((a,t,m.note))
    if active or not notes or programs!=[0]: raise ValueError('Single GM acoustic grand piano program required')
    if any(a<grid[0] or b>grid[-1] for a,b,_ in notes): raise ValueError('Notes outside harmonic grid')
    guard=max(1,math.ceil(guard_beats*ppqn)); delay=max(1,round(delay_beats*ppqn)); hold=math.floor(max_beats*ppqn); ring=max(1,math.ceil(.08*ppqn)); minimum=max(1,math.ceil(.16*ppqn))
    windows=[]; skipped=[]
    for i,(a,b) in enumerate(zip(grid,grid[1:])):
        segment=[(s,e,p) for s,e,p in notes if a<=s<b]
        if any(s<a<e or s<b<e for s,e,p in notes):
            raise ValueError('Piano key duration crosses declared harmony; choose correct boundaries first')
        if not segment: skipped.append({'segment':i,'reason':'empty'});continue
        first=min(s for s,e,p in segment); release=min(e for s,e,p in segment); last=max(e for s,e,p in segment)
        # Difference constraints on integral ticks. One pedal window per chord.
        down=kiwi.Variable('down');up=kiwi.Variable('up');solver=kiwi.Solver()
        try:
            for c in (down>=first+1,down<=release-1,up>=release+ring,up<=b-guard,up-down>=minimum,up-down<=hold): solver.addConstraint(c)
            solver.addConstraint((down==first+delay)|kiwi.strength.strong)
            solver.addConstraint((up==min(b-guard,last+ring))|kiwi.strength.medium)
            solver.updateVariables()
        except kiwi.UnsatisfiableConstraint:
            skipped.append({'segment':i,'reason':'no-safe-window'});continue
        x,y=round(down.value()),round(up.value())
        if not first<x<release<y<=b-guard or y-release<ring or not minimum<=y-x<=hold: raise RuntimeError('Pedal constraints failed after tick rounding')
        windows.append({'segment':i,'downTick':x,'upTick':y,'downSeconds':midi.tick_to_time(x),'upSeconds':midi.tick_to_time(y)})
    if not windows: raise ValueError('No useful pedal windows satisfy constraints')
    result=copy.deepcopy(mf); track=result.tracks[index]; events=[(t,1,m) for t,m in absolute(track)];
    for w in windows:
        events.extend([(w['downTick'],0,mido.Message('control_change',channel=0,control=64,value=127)),(w['upTick'],0,mido.Message('control_change',channel=0,control=64,value=0))])
    new=mido.MidiTrack();prev=0
    for t,priority,m in sorted(events,key=lambda x:(x[0],x[1])): new.append(m.copy(time=t-prev));prev=t
    result.tracks[index]=new
    if signature(mf)!=signature(result) or abs(result.length-mf.length)>1e-8: raise RuntimeError('Non-pedal MIDI event altered')
    return result,{'schema':'music-pedal-v1','engine':'KiwiSolver Cassowary','version':kiwi.__version__,'ppqn':ppqn,'windows':windows,'skipped':skipped,'maxHoldQuarterBeats':max_beats,'dryGuardQuarterBeats':guard_beats,'approved':False}


def export(src,boundaries,out,**options):
    src=Path(src);bp=Path(boundaries);out=Path(out).resolve()
    if bp.stat().st_size>65536 or out.exists(): raise ValueError('Bounded boundary JSON and new output directory required')
    midi,meta=plan(src,json.loads(bp.read_text()),**options)
    out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent,prefix='.music-pedal-') as tmp:
        stage=Path(tmp)/'result';stage.mkdir(); midi.save(stage/'pedalled.mid')
        reread=mido.MidiFile(stage/'pedalled.mid');load(stage/'pedalled.mid')
        if signature(mido.MidiFile(src))!=signature(reread) or abs(midi.length-reread.length)>1e-8: raise RuntimeError('Roundtrip changed original events')
        cc=[(t,m.value) for tr in reread.tracks for t,m in absolute(tr) if m.type=='control_change' and m.channel==0 and m.control==64]
        if cc!=[(t,v) for w in meta['windows'] for t,v in ((w['downTick'],127),(w['upTick'],0))]: raise RuntimeError('Pedal MIDI roundtrip mismatch')
        (stage/'pedal.json').write_text(json.dumps(meta,indent=2,allow_nan=False),encoding='utf-8')
        if out.exists():raise FileExistsError(out)
        stage.rename(out)
    return meta


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('midi',type=Path);p.add_argument('boundaries',type=Path);p.add_argument('--out',type=Path,required=True);p.add_argument('--max-beats',type=float,default=3);p.add_argument('--guard-beats',type=float,default=.08);p.add_argument('--delay-beats',type=float,default=.04);a=p.parse_args();print(json.dumps(export(a.midi,a.boundaries,a.out,max_beats=a.max_beats,guard_beats=a.guard_beats,delay_beats=a.delay_beats),allow_nan=False))

if __name__=='__main__':main()
