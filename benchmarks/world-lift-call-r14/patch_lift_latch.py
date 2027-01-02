"""Source-specific reversible patch: no asset, scene, or coordinate material."""
from pathlib import Path
import sys,hashlib
pairs=[
 ('base=T.createController(e,{from,playerRadius,stepHeight,initialLiftY});let accumulator=0;', 'base=T.createController(e,{from,playerRadius,stepHeight,initialLiftY});let accumulator=0,pendingLiftCall;'),
 ("accumulator=Math.min(accumulator+dt,4*DT);while(accumulator>=DT-1e-10&&!base.state.exit){one(input);accumulator-=DT;}if(base.state.exit)accumulator=0;return base.state;", "if(e.type==='lift'&&(input.call===0||input.call===1))pendingLiftCall=input.call;accumulator=Math.min(accumulator+dt,4*DT);while(accumulator>=DT-1e-10&&!base.state.exit){const call=pendingLiftCall;pendingLiftCall=undefined;one({...input,call});accumulator-=DT;}if(base.state.exit){accumulator=0;pendingLiftCall=undefined;}return base.state;"),
 ('base.restore(s);accumulator=0;return base.state;},resetExit(){base.resetExit();accumulator=0;}', 'base.restore(s);accumulator=0;pendingLiftCall=undefined;return base.state;},resetExit(){base.resetExit();accumulator=0;pendingLiftCall=undefined;}')
]

def patch(source):
    fixed=source
    for old,new in pairs:
        if fixed.count(old)!=1: raise ValueError("unexpected adapter signature")
        fixed=fixed.replace(old,new)
    restored=fixed
    for old,new in reversed(pairs):
        if restored.count(new)!=1: raise ValueError("unexpected reverse signature")
        restored=restored.replace(new,old)
    if restored!=source: raise ValueError("non-reversible")
    return fixed

if __name__=="__main__":
    if len(sys.argv)!=3: raise SystemExit("usage: patch_lift_latch.py input.js output.js")
    src=Path(sys.argv[1]).read_text()
    dst=patch(src)
    Path(sys.argv[2]).write_text(dst)
    print(hashlib.sha256(dst.encode()).hexdigest())
