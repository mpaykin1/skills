"""Offline weighted directed musical transition graph, using actual NetworkX.
MIDI and motif profiles are read-only; edges must be explicitly approved to route.
"""
from __future__ import annotations
import argparse, json, math, re
from pathlib import Path
import networkx as nx
import numpy as np
from pretty_midi_bridge import load, describe, motifs

MOODS=('calm','explore','danger','combat','victory')
ID=re.compile(r'^[A-Za-z0-9_-]{1,48}$')

def boundary(midi,ppqn):
    notes=[(midi.time_to_tick(n.start)/ppqn,midi.time_to_tick(n.end)/ppqn,n.pitch,n.velocity) for i in midi.instruments if not i.is_drum for n in i.notes]
    if not notes: raise ValueError('No pitched notes')
    end=max(n[1] for n in notes); start=min(n[0] for n in notes)
    def hist(a,b):
        h=np.zeros(12)
        for s,e,p,v in notes: h[p%12]+=max(0,min(b,e)-max(a,s))*v
        if h.sum()==0: raise ValueError('Empty boundary harmony')
        return h/h.sum()
    return hist(start,start+1),hist(max(start,end-1),end)

def cosine(a,b):
    a,b=np.asarray(a),np.asarray(b)
    return float(np.clip(1-np.dot(a,b)/(np.linalg.norm(a)*np.linalg.norm(b)),0,1))

def motif_distance(a,b):
    def pair(x,y):
        pitch=np.mean(np.abs(np.asarray(x['intervals'])-y['intervals']))/12
        rhythm=np.mean(np.abs(np.log2(np.asarray(x['gaps'])/y['gaps'])))/2
        return min(1,float(.65*pitch+.35*rhythm))
    matrix=np.array([[pair(x,y) for y in b] for x in a])
    return float((matrix.min(axis=1).mean()+matrix.min(axis=0).mean())/2)

def profile(s,base):
    if not isinstance(s,dict) or not ID.fullmatch(str(s.get('id',''))) or s.get('mood') not in MOODS: raise ValueError('Invalid state ID/mood')
    if not isinstance(s.get('energy'),(float,int)) or isinstance(s['energy'],bool) or not 0<=s['energy']<=1: raise ValueError('Energy 0..1 required')
    if type(s.get('instrument')) is not int: raise ValueError('Explicit melody instrument index required')
    path=(base/s['midi']).resolve(strict=True)
    if not path.is_relative_to(base): raise ValueError('MIDI must be inside config directory')
    midi,ppqn=load(path); p=describe(midi,ppqn)
    bank=motifs(midi,ppqn,s['instrument'],s.get('minPitch',21),s.get('maxPitch',108))
    entry,exit=boundary(midi,ppqn)
    meters={(x['numerator'],x['denominator']) for x in p['meters']} or {(4,4)}
    if p['meters'] and p['meters'][0]['seconds']>1e-6: meters.add((4,4))
    if len(meters)!=1: raise ValueError('Mixed meter state: split into explicit sections first')
    return dict(id=s['id'],mood=s['mood'],energy=s['energy'],midi=s['midi'],duration=p['durationSeconds'],meter=list(next(iter(meters))),entryBpm=p['tempos'][0]['quarterBpm'],exitBpm=p['tempos'][-1]['quarterBpm'],entry=entry.tolist(),exit=exit.tolist(),motifs=bank)

def build(config,base):
    states=config.get('states',[]); links=config.get('transitions',[])
    if not 2<=len(states)<=48 or len(links)>len(states)*(len(states)-1): raise ValueError('2–48 states and distinct directed transitions required')
    nodes={}
    for s in states:
        p=profile(s,base)
        if p['id'] in nodes: raise ValueError('Duplicate ID')
        nodes[p['id']]=p
    graph=nx.DiGraph();graph.add_nodes_from(sorted(nodes)); candidates=[];seen=set()
    for e in links:
        a,b=e.get('from'),e.get('to')
        if a not in nodes or b not in nodes or a==b or (a,b) in seen or type(e.get('approved')) is not bool: raise ValueError('Invalid/duplicate transition; explicit approved boolean required')
        seen.add((a,b));x,y=nodes[a],nodes[b]
        tempo=abs(math.log2(x['exitBpm']/y['entryBpm']))
        harmonic=cosine(x['exit'],y['entry']); motif=motif_distance(x['motifs'],y['motifs']); energy=abs(x['energy']-y['energy'])
        reasons=[]
        if x['meter']!=y['meter']: reasons.append('different-meter')
        if tempo>math.log2(1.3): reasons.append('tempo-change-over-30-percent-ratio')
        # These are heuristics for ranking, not rules of musical validity.
        weight=.15+.40*harmonic+.30*motif+.20*min(1,tempo)+.10*energy
        accepted=e['approved'] and not reasons
        item=dict(source=a,target=b,approved=e['approved'],eligible=accepted,blocked=reasons,weight=round(weight,8),boundaryDistance=harmonic,motifDistance=motif,tempoRatio=y['entryBpm']/x['exitBpm'],energyDelta=energy)
        candidates.append(item)
        if accepted: graph.add_edge(a,b,weight=item['weight'])
    routes={}
    for a in sorted(nodes):
        lengths,paths=nx.single_source_dijkstra(graph,a,weight='weight'); routes[a]={}
        for mood in MOODS:
            targets=[b for b in lengths if nodes[b]['mood']==mood]
            if not targets: routes[a][mood]=None; continue
            b=min(targets,key=lambda b:(lengths[b],b)); path=paths[b]
            routes[a][mood]={'next':path[1] if len(path)>1 else a,'target':b,'path':path,'cost':lengths[b]}
    return dict(schema='music-transition-graph-v1',engine='NetworkX',version=nx.__version__,states=[{k:v for k,v in n.items() if k not in ('entry','exit','motifs')} for n in nodes.values()],transitions=candidates,routes=routes,unreachable=[{'from':a,'mood':m} for a in routes for m in MOODS if routes[a][m] is None])

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('config',type=Path);ap.add_argument('--out',type=Path,required=True);a=ap.parse_args()
    c=a.config.resolve(strict=True)
    if c.stat().st_size>1024*1024: raise ValueError('Config too large')
    if a.out.exists(): raise FileExistsError(a.out)
    result=build(json.loads(c.read_text()),c.parent)
    a.out.parent.mkdir(parents=True,exist_ok=True)
    with a.out.open('x',encoding='utf-8') as f: json.dump(result,f,ensure_ascii=False,indent=2,allow_nan=False)

if __name__=='__main__':main()
