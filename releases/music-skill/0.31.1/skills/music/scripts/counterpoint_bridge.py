"""Optional common-practice chord-to-chord voice-leading restrictions.
SymPy compiles fixed symbolic predicates into vectorized NumPy edge masks.
Not a complete species counterpoint or a rule set for every musical style.
"""
from functools import lru_cache
from itertools import combinations
import numpy as np
import sympy as sp

RULES=('parallelPerfect','voiceOverlap','directOuterPerfect')

@lru_cache(maxsize=1)
def predicates():
    a=sp.symbols('a0:4', integer=True)
    b=sp.symbols('b0:4', integer=True)
    def similar(i,j):
        return (b[i]-a[i])*(b[j]-a[j])>0
    def interval(v,i,j,k):
        return sp.Eq(sp.Mod(v[j]-v[i],12),k)
    parallel=sp.Or(*(sp.And(similar(i,j),interval(a,i,j,k),interval(b,i,j,k))
                     for i,j in combinations(range(4),2) for k in (0,7)))
    overlap=sp.Or(*(expr for i in range(3) for expr in (b[i]>a[i+1],b[i+1]<a[i])))
    direct=sp.And(similar(0,3),sp.Abs(b[3]-a[3])>2,
                  sp.Or(interval(b,0,3,0),interval(b,0,3,7)))
    return tuple(sp.lambdify((*a,*b),expr,modules='numpy',cse=True) for expr in (parallel,overlap,direct))

def violations(left,right):
    a,b=np.asarray(left),np.asarray(right)
    if a.ndim!=2 or b.ndim!=2 or a.shape[1]!=4 or b.shape[1]!=4 or not len(a) or not len(b) or len(a)>256 or len(b)>256:
        raise ValueError('1–256 four-voice candidates per layer required')
    if any(not np.issubdtype(v.dtype,np.integer) or np.any(v<21) or np.any(v>108) or np.any(np.diff(v,axis=1)<=0) for v in (a,b)):
        raise ValueError('Ascending distinct integer piano pitches required')
    inputs=np.broadcast_arrays(*[a[:,None,i] for i in range(4)],*[b[None,:,i] for i in range(4)])
    return {name:np.broadcast_to(np.asarray(fn(*inputs),dtype=bool),(len(a),len(b))) for name,fn in zip(RULES,predicates())}

def allowed_edges(left,right):
    bad=violations(left,right)
    return ~np.logical_or.reduce(list(bad.values()))
