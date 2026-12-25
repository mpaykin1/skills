"""Atlas Lithium exact index width; per original wood group every vertex index fits UInt16."""
from pathlib import Path
import hashlib
old="const hi=geometry(new Float32Array(h.p),new Uint32Array(h.ind),'wood'),lo=geometry(new Float32Array(l.p),new Uint32Array(l.ind),'wood');"
new="if(h.p.length/3>65535||l.p.length/3>65535||h.ind.some(x=>x>65535)||l.ind.some(x=>x>65535))throw Error('peel index overflow');const hi=geometry(new Float32Array(h.p),new Uint16Array(h.ind),'wood'),lo=geometry(new Float32Array(l.p),new Uint16Array(l.ind),'wood');"
for suff in ['','-Mobile']:
 p=Path('Violet-Titan-Peel-P'+suff+'.html');s=p.read_text();assert s.count(old)==1;s=s.replace(old,new);s=s.replace('D.peelStats=peelStats;','D.peelStats=peelStats;D.peelStats.exactIndexWidth=16;');out=Path('Violet-Titan-Peel-P16'+suff+'.html');out.write_text(s);print(out,len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
