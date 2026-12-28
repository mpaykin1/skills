from pathlib import Path
import subprocess,sys
p=Path(__file__).resolve().parent
src=(p/'cpu-ground.py').read_text()
src=src[:src.index("js+=((p/'compare-optical")]+"""js=js.replace("const fittings=await replaySeats(T,root,groundTrack,addProp);","").replace("import {replaySeats} from './rail-fixture-replay.mjs';","")
js+=(p/'export-fixtures.part').read_text()
f=p/'fixtures-export-generated.mjs';f.write_text(js)
subprocess.run(['node',str(f)],check=True)"""
exec(src)
