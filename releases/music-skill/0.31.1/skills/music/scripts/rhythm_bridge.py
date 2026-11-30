"""CPU rhythm planning with Numba dynamic programming and existing NLTK melody generation.
Explicit harmony, exact quarter-beat grid, no silent constraint relaxation.
"""
from __future__ import annotations
import argparse, json, math, tempfile, shutil
from pathlib import Path
import numpy as np
from numba import njit, __version__ as numba_version
from motif_ngram_bridge import read_json, train, generate, export as export_melody, integer

@njit(cache=False)
def rhythm_dp(total, count, durations, room, fixed, log_cost, accent, jitter, meter):
    # State: number of emitted notes, grid position, previous note duration.
    dp=np.full((count+1,total+1,17),np.inf)
    choice=np.zeros((count,total+1,17),np.int8)
    dp[count,total,:]=0.
    for k in range(count-1,-1,-1):
        for pos in range(total-1,-1,-1):
            if total-pos < count-k or total-pos > 16*(count-k): continue
            for prev in range(17):
                for d in durations:
                    if d>room[pos] or pos+d>total or (fixed[k]!=0 and d!=fixed[k]): continue
                    # Favor long notes on quarter beats and bar downbeats, softly.
                    penalty=accent*(0. if pos%meter==0 else .25 if pos%4==0 else .65)*d/16
                    score=log_cost[prev,d]+penalty+jitter[pos,d]+dp[k+1,pos+d,d]
                    if score<dp[k,pos,prev]:
                        dp[k,pos,prev]=score;choice[k,pos,prev]=d
    if not np.isfinite(dp[0,0,0]): return np.empty(0,np.int8),np.inf
    result=np.empty(count,np.int8);pos=0;prev=0
    for k in range(count):
        d=choice[k,pos,prev];result[k]=d;pos+=d;prev=d
    return result,dp[0,0,0]


def grid(x):
    if type(x) not in (float,int) or not math.isfinite(x) or not .25<=x<=64 or abs(4*x-round(4*x))>1e-8:
        raise ValueError('Expected a multiple of 0.25 quarter beat, between 0.25 and 64')
    return round(4*x)


def plan_rhythm(bank,config):
    # Reuse NLTK's validation of the common motif bank.
    train(bank)
    harmony=config['harmony']; count=config['noteCount']; meter=config.get('meter',4); prefix=config['prefix']; seed=config.get('seed',7)
    if not integer(count,6,64) or not integer(meter,2,6) or not integer(seed,0,2**32-1) or not isinstance(prefix,list) or not 1<=len(prefix)<=6 or len(prefix)>=count or not isinstance(harmony,list) or not 1<=len(harmony)<=64: raise ValueError('Invalid note count, prefix, meter, seed or harmony')
    bpm=config['bpm']
    if type(bpm) not in (float,int) or not math.isfinite(bpm) or not 30<=bpm<=220: raise ValueError('Invalid quarter BPM')
    durations=sorted(set(grid(d) for d in config.get('durations',[.25,.5,.75,1,1.5,2,3,4])))
    if not durations or durations[-1]>16: raise ValueError('Note durations must be 0.25–4 quarter beats')
    fixed=np.zeros(count,np.int8)
    prefix_beats=config.get('prefixBeats')
    if prefix_beats is not None:
        if len(prefix_beats)!=len(prefix): raise ValueError('prefixBeats must match prefix')
        for i,x in enumerate(prefix_beats):
            d=grid(x)
            if d not in durations: raise ValueError('Fixed prefix duration is not permitted')
            fixed[i]=d
    segments=[]; total=0
    for chord in harmony:
        d=grid(chord['beats']);pcs=chord['pcs']
        if not isinstance(pcs,list) or not 1<=len(pcs)<=12 or any(not integer(p,0,11) for p in pcs) or len(set(pcs))!=len(pcs): raise ValueError('Explicit distinct pitch classes required')
        segments.append((total,total+d,pcs));total+=d
    if total>512 or total%(meter*4) or total/4*60/bpm>120: raise ValueError('Whole bars, <=128 quarter beats and <=120 seconds required')
    # Never cross a chord or bar boundary; chord changes are exact, not inferred.
    room=np.empty(total,np.int16);pitches=[]
    for start,end,pcs in segments:
        for pos in range(start,end):
            room[pos]=min(end-pos,meter*4-pos%(meter*4));pitches.append(pcs)
    hist=np.full(17,.25);trans=np.full((17,17),.25)
    for m in bank['motifs']:
        seq=[max(1,min(16,round(g*4))) for g in m['gaps']]
        for d in seq:hist[d]+=1
        trans[0,seq[0]]+=1
        for a,b in zip(seq,seq[1:]):trans[a,b]+=1
    idx=np.array(durations,np.int64)
    base=hist[idx]/hist[idx].sum();cost=np.zeros((17,17))
    for prev in range(17):
        local=trans[prev,idx]/trans[prev,idx].sum()
        cost[prev,idx]=-np.log(.65*local+.35*base)
    accent=config.get('accent',.6); variation=config.get('variation',.25); attempts=config.get('attempts',4)
    if any(type(x) not in (int,float) or not math.isfinite(x) or not 0<=x<=2 for x in (accent,variation)) or not integer(attempts,1,8): raise ValueError('Invalid variation, accent or attempts')
    rng=np.random.default_rng(seed); seen=set(); candidates=[]; errors=[]
    for attempt in range(attempts):
        jitter=rng.uniform(-variation,variation,(total,17))
        pattern,score=rhythm_dp(total,count,idx,room,fixed,cost,accent,jitter,meter*4)
        if len(pattern)==0: raise ValueError('No rhythm satisfies exact grid, harmony, note count and prefix')
        key=tuple(int(d) for d in pattern)
        if key in seen: continue
        seen.add(key);pos=0;slots=[]
        for d in key:slots.append(dict(beats=d/4,pcs=pitches[pos]));pos+=d
        plan={k:v for k,v in config.items() if k in ('prefix','bpm','meter','range','maxLeap','beamWidth','lastPitch','velocity')};plan['slots']=slots
        try: melody=generate(bank,plan)
        except ValueError as exc:errors.append(str(exc));continue
        # Rank feasible rhythms by the unperturbed model cost, then melody score.
        pos=0;prev=0;plain=0.
        for d in key:
            plain+=cost[prev,d]+accent*(0 if pos%(meter*4)==0 else .25 if pos%4==0 else .65)*d/16;pos+=d;prev=d
        candidates.append((plain,melody['motifContinuation']['score'],key,plan))
    if not candidates: raise ValueError('No melody satisfies the sampled rhythm plans; revise constraints: '+'; '.join(errors[:2]))
    score,_,key,plan=min(candidates,key=lambda x:(x[0],x[1],x[2]))
    meta=dict(engine='Numba CPU DP + NLTK',version=numba_version,seed=seed,gridQuarterBeats=.25,durations=[d/4 for d in key],score=score,feasiblePlans=len(candidates),distinctPlans=len(seen),approved=False)
    return plan,meta


def export(bank_path,config_path,out):
    out=Path(out).resolve()
    if out.exists():raise FileExistsError(out)
    plan,meta=plan_rhythm(read_json(bank_path),read_json(config_path));out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='.music-rhythm-',dir=out.parent) as td:
        tmp=Path(td); pp=tmp/'rhythm_plan.json';pp.write_text(json.dumps(plan,indent=2,allow_nan=False))
        result=tmp/'phrase'; export_melody(bank_path,pp,result)
        phrase=read_json(result/'phrase.json');phrase['rhythmGeneration']=meta
        (result/'phrase.json').write_text(json.dumps(phrase,indent=2,allow_nan=False));shutil.copyfile(pp,result/'rhythm_plan.json')
        if out.exists():raise FileExistsError(out)
        result.rename(out)
    return meta


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('bank',type=Path);p.add_argument('config',type=Path);p.add_argument('--out',type=Path,required=True);a=p.parse_args();print(json.dumps(export(a.bank,a.config,a.out),allow_nan=False))

if __name__=='__main__': main()
