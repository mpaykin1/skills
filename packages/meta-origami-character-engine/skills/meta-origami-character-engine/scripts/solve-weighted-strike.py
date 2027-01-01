#!/usr/bin/env python3
"""CasADi/IPOPT bounded effective joint acceleration for the loaded strike phase.
Dimensionless path mapped to each authored joint's actual arc; not muscle simulation."""
import sys,json
from pathlib import Path
import casadi as ca
import numpy as np
N=40;dt=1/N;op=ca.Opti()
q=op.variable(N+1);v=op.variable(N+1);a=op.variable(N)
op.subject_to(q[0]==0);op.subject_to(v[0]==0);op.subject_to(q[N]==1)
op.subject_to(v[N]==.55);op.subject_to(op.bounded(0,v,2.3));op.subject_to(op.bounded(-8,a,8))
for k in range(N):
    op.subject_to(v[k+1]==v[k]+dt*a[k])
    op.subject_to(q[k+1]==q[k]+dt*v[k]+.5*dt*dt*a[k])
op.minimize(ca.sumsqr(a[1:]-a[:-1])*3+ca.sumsqr(a)*.025+a[0]**2+a[-1]**2*.2)
op.set_initial(q,np.linspace(0,1,N+1));op.set_initial(v,1)
op.solver('ipopt',{'print_time':False,'ipopt.print_level':0,'ipopt.sb':'yes'})
s=op.solve();Q=np.array(s.value(q)).reshape(-1);V=np.array(s.value(v)).reshape(-1);A=np.array(s.value(a)).reshape(-1)
assert np.max(np.abs(np.diff(V)-dt*A))<1e-6
assert np.max(np.abs(np.diff(Q)-dt*V[:-1]-.5*dt*dt*A))<1e-6
o=Path(sys.argv[1] if len(sys.argv)>1 else 'assets/strike-profile.js')
o.write_text('/* Actual CasADi/IPOPT bounded joint path. */\nexport const STRIKE_PROFILE='+json.dumps({'progress':Q.round(7).tolist(),'velocity':V.round(7).tolist(),'acceleration':A.round(7).tolist()},separators=(',',':'))+';\n')
print('bounded strike profile:', 'peak rate',float(V.max()),'peak acceleration',float(np.abs(A).max()))
