#!/usr/bin/env python3
"""Compute periodic reduced-order centre-of-mass trajectories using CasADi/IPOPT.
Each supported interval carries nonnegative ground reaction; unsupported intervals
are ballistic. Output is data, not an embedded solver or a full anatomical model.
"""
import sys, json, math
from pathlib import Path
import numpy as np
import casadi as ca
from scipy.optimize import minimize

def solve(period,duty,n=96):
    dt=period/n; g=9.81
    # Two alternating support intervals; even for quadrupeds this is a diagonal-pair model.
    p=(np.arange(n)+.5)/n
    contact=np.array([any(((v+offset)%1)<duty for offset in (0,.5)) for v in p])
    raw=np.zeros(n)
    for off in (0,.5):
        q=(p+off)%1
        raw += np.where(q<duty, np.maximum(0,np.sin(np.pi*q/duty))**.85,0)
    ref=raw*(g/raw.mean())
    op=ca.Opti()
    h=op.variable(n); v=op.variable(n); force=op.variable(n)
    for i in range(n):
        j=(i+1)%n
        a=force[i]-g
        op.subject_to(v[j]==v[i]+dt*a)
        op.subject_to(h[j]==h[i]+dt*v[i]+.5*dt**2*a)
        if contact[i]: op.subject_to(op.bounded(0,force[i],3.8*g))
        else: op.subject_to(force[i]==0)
    op.subject_to(ca.sum1(h)==0)
    op.subject_to(op.bounded(-.16,h,.16))
    obj=0
    for i in range(n):
        j=(i+1)%n
        obj+=(force[i]-ref[i])**2+.065*(force[j]-force[i])**2+7*h[i]**2
    op.minimize(obj/n)
    op.set_initial(force,ref)
    op.solver('ipopt',{'print_time':False,'ipopt.print_level':0,'ipopt.sb':'yes'})
    s=op.solve()
    H=np.asarray(s.value(h)).reshape(-1); V=np.asarray(s.value(v)).reshape(-1); F=np.asarray(s.value(force)).reshape(-1)
    if max(abs(V[(np.arange(n)+1)%n]-V-dt*(F-g)))>1e-6: raise RuntimeError('dynamics residual')
    return dict(period=period,duty=duty,dt=round(dt,8),height=np.round(H,6).tolist(),velocity=np.round(V,6).tolist(),force=np.round(F,5).tolist())

def impulse(duration,dy,dv,n=32):
    dt=duration/n; g=9.81
    # Optimization variable: force per mass per interval. Integrate acceleration exactly.
    # final displacement and velocity are equality constraints, positive unilateral contact.
    # Coefficient of interval i on final position is dt^2*(n-i-.5).
    C=np.stack([np.full(n,dt),dt**2*(n-np.arange(n)-.5)])
    target=np.array([dv+g*duration,dy+g*duration**2/2])
    f0=np.full(n,g+dv/duration)
    def obj(f): return np.sum(np.diff(f)**2)*.18+np.sum((f-f0)**2)*.04+(f[0]-g)**2*.6+(f[-1])**2*.5
    sol=minimize(obj,f0,method='SLSQP',bounds=[(0,4.2*g)]*n,constraints={'type':'eq','fun':lambda f:C@f-target},options={'maxiter':500,'ftol':1e-10})
    if not sol.success or np.max(np.abs(C@sol.x-target))>1e-5: raise RuntimeError(sol.message)
    return dict(duration=duration,force=np.round(sol.x,6).tolist())
data={'walk':solve(1.08,.64), 'run':solve(.74,.42), 'push':impulse(.158,.237,3.0)}
out=Path(sys.argv[1] if len(sys.argv)>1 else 'motion-profile.js')
out.write_text('/* Generated from CasADi/IPOPT reduced-order periodic contact solution. */\nexport const CONTACT_PROFILES = '+json.dumps(data,separators=(',',':'))+';\n')
for k,z in data.items(): print(k,'peak force / kg',max(z['force']))
