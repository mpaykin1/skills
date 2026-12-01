"""Bounded offline piano microtiming and articulation using real NLopt SLSQP.
Only monophonic piano phrases; explicit harmonic boundaries in seconds.
"""
from __future__ import annotations
import argparse, copy, json, math, tempfile
from pathlib import Path
import numpy as np
import nlopt
import mido
from fluidsynth_bridge import json_events
from mido_bridge import build
from pretty_midi_bridge import load


def apply(source, boundaries, *, style='legato', shift_ms=22., strength=.8):
    json_events(source)
    if 'articulation' in source or 'performance' not in source: raise ValueError('Use an original canonical performance; no repeated articulation')
    if style not in ('legato','tenuto','staccato') or not 0<=shift_ms<=40 or not 0<=strength<=1: raise ValueError('Invalid style or microtiming limits')
    out=copy.deepcopy(source); perf=out['performance']; duration=perf['totalSeconds']
    if not isinstance(boundaries,list) or len(boundaries)<2 or any(type(t) not in (int,float) or not math.isfinite(t) for t in boundaries) or boundaries[0]!=0 or abs(boundaries[-1]-duration)>1e-7 or any(b<=a for a,b in zip(boundaries,boundaries[1:])): raise ValueError('Explicit increasing harmonic boundaries from 0 to totalSeconds required')
    notes=sorted([n for n in perf['notes'] if n.get('part','piano')=='piano'],key=lambda n:n['start'])
    n=len(notes)
    if not 6<=n<=128 or any(q.get('hand')!='right' or q['velocity']<=0 for q in notes): raise ValueError('6–128 audible right-hand piano notes required; other GM parts remain unchanged')
    a=np.array([q['start'] for q in notes])*1000; b=np.array([q['end'] for q in notes])*1000; d=b-a
    if np.any(d<30) or np.any(b[:-1]>a[1:]+1e-6) or b[-1]>duration*1000+1e-6: raise ValueError('Monophonic phrase with note durations >=30 ms required')
    grid=np.array(boundaries)*1000; seg=np.searchsorted(grid,a+1e-6,side='right')-1
    if np.any(seg<0) or np.any(seg>=len(grid)-1) or np.any(b>grid[seg+1]+1e-6): raise ValueError('Notes must fit inside explicit harmonic boundaries')
    # Variables are start/end offsets in milliseconds. Bounds keep every note in its own harmonic window.
    lo=np.r_[np.maximum(-shift_ms,grid[seg]-a),np.maximum(-.65*d,grid[seg]-b)]
    hi=np.r_[np.minimum(shift_ms,grid[seg+1]-a),np.minimum(.04*d,grid[seg+1]-b)]
    lo=np.minimum(lo,0);hi=np.maximum(hi,0)
    # Pin phrase and segment attacks; avoid moving a downbeat to the preceding harmony.
    anchored=np.abs(a-grid[seg])<1e-5;lo[:n][anchored]=0;hi[:n][anchored]=0
    phase=(a-a[0])/max(1.,a[-1]-a[0]); target_start=strength*shift_ms*np.sin(2*np.pi*phase);target_start[anchored]=0
    gate={'legato':.98,'tenuto':.90,'staccato':.55}[style]
    target_end=target_start+strength*(gate-1)*d
    goal=np.r_[target_start,target_end]; scale=np.r_[np.full(n,max(10.,shift_ms)),np.maximum(20.,d*.3)]
    min_d=np.maximum(20.,d*.2)
    A=np.zeros((2*n-1,2*n)); rhs=np.r_[d-min_d,a[1:]-b[:-1]]
    for i in range(n): A[i,i]=1; A[i,n+i]=-1
    for i in range(n-1): A[n+i,n+i]=1; A[n+i,i+1]=-1
    def objective(x,grad):
        diff=(x-goal)/scale
        if grad.size: grad[:]=2*diff/scale
        return float(diff@diff)
    def constraints(result,x,grad):
        result[:]=A@x-rhs
        if grad.size: grad[:]=A
    opt=nlopt.opt(nlopt.LD_SLSQP,2*n);opt.set_lower_bounds(lo);opt.set_upper_bounds(hi)
    opt.set_min_objective(objective);opt.add_inequality_mconstraint(constraints,np.full(len(rhs),1e-7))
    opt.set_ftol_rel(1e-10);opt.set_xtol_abs(1e-7);opt.set_maxeval(400);opt.set_maxtime(8)
    x=opt.optimize(np.zeros(2*n));status=opt.last_optimize_result()
    if status not in (1,2,3,4) or not np.isfinite(x).all() or np.max(A@x-rhs)>1e-5 or np.any(x<lo-1e-5) or np.any(x>hi+1e-5): raise RuntimeError('NLopt did not converge to a verified feasible result')
    for i,q in enumerate(notes):
        q['start']=float(max(grid[seg[i]],a[i]+x[i])/1000);q['end']=float(min(grid[seg[i]+1],b[i]+x[n+i])/1000)
    # Validate the actual emitted events, not just solver status.
    if any(q['end']<=q['start'] or q['end']-q['start']<.01999 for q in notes) or any(p['end']>q['start']+1e-8 for p,q in zip(notes,notes[1:])): raise RuntimeError('Invalid emitted timing')
    for k in ('expression','rhythmGeneration','motifContinuation','voiceLeading'):
        if isinstance(out.get(k),dict) and 'approved' in out[k]:out[k]['approved']=False
    out['articulation']={'engine':'NLopt SLSQP','version':nlopt.__version__,'style':style,'strength':strength,'maxShiftMs':shift_ms,'actualMaxShiftMs':float(np.max(np.abs(x[:n]))),'harmonicBoundariesSeconds':boundaries,'noteCount':n,'approved':False,'status':int(status)}
    json_events(out)
    return out


def export(source_path, boundary_path, output, *, conductor=None, **kwargs):
    src=Path(source_path); bounds=Path(boundary_path);out=Path(output).resolve()
    if src.stat().st_size>50_000_000 or bounds.stat().st_size>65536 or out.exists(): raise ValueError('Bounded input and new output directory required')
    source=json.loads(src.read_text()); result=apply(source,json.loads(bounds.read_text()),**kwargs)
    ref=mido.MidiFile(conductor) if conductor else None
    before,after=build(source,ref),build(result,ref)
    out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='.music-articulation-',dir=out.parent) as tmp:
        stage=Path(tmp)/'result';stage.mkdir(); before.save(Path(tmp)/'before.mid');after.save(stage/'phrase.mid')
        old,_=load(Path(tmp)/'before.mid');new,_=load(stage/'phrase.mid')
        def sig(m):return [(i.program,i.is_drum,[(n.pitch,n.velocity) for n in sorted(i.notes,key=lambda n:(n.start,n.pitch,n.end))]) for i in m.instruments]
        if sig(old)!=sig(new) or abs(before.length-after.length)>.005: raise RuntimeError('Unexpected MIDI pitch, velocity or total duration change')
        (stage/'phrase.json').write_text(json.dumps(result,ensure_ascii=False,indent=2,allow_nan=False),encoding='utf-8')
        if out.exists():raise FileExistsError(out)
        stage.rename(out)
    return result


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('source',type=Path);p.add_argument('boundaries',type=Path);p.add_argument('--out',type=Path,required=True);p.add_argument('--conductor',type=Path);p.add_argument('--style',choices=['legato','tenuto','staccato'],default='legato');p.add_argument('--shift-ms',type=float,default=22);p.add_argument('--strength',type=float,default=.8);a=p.parse_args();export(a.source,a.boundaries,a.out,conductor=a.conductor,style=a.style,shift_ms=a.shift_ms,strength=a.strength)

if __name__=='__main__':main()
