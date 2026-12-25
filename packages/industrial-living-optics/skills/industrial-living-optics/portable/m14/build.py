from pathlib import Path
import hashlib
b=Path('../m13/Winter18-M13-candidate.html').read_bytes();assert hashlib.sha256(b).hexdigest()=='dbbdbb9f4ef400f5b884a69d345dbcd9bf38dc5b9ab1b20beadf75985986c573'
s=b.decode();start=s.index('function roofSnowPatch(');end=s.index('// M11 original buildable entry assemblies',start)
s=s[:start]+Path('roof-snow.js').read_text()+'\n'+Path('roof-host.js').read_text()+'\n'+s[end:]
a='roofSnowPatch(shell,xx,h+.195+.03*Math.sin(k*2.1),zz,panelW*(.35+.16*colRand(j,seed)),bay*(.42+.14*colRand(seed,j)),seed,r.rotation.z);'
assert s.count(a)==1;s=s.replace(a,'roofSnowPatch(shell,r,xx,zz,panelW*(.35+.16*colRand(j,seed)),bay*(.42+.14*colRand(seed,j)),seed);')
Path('Winter19-M14-candidate.html').write_text(s)
