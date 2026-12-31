from pathlib import Path
import json,hashlib
p=Path.cwd();prior=json.loads((p.parent/'wyvern-w33'/'native/receipt.json').read_text());now=json.loads((p/'native/receipt.json').read_text())
a=prior['candidate']['frames'];b=now['source']['frames'];assert len(a)==len(b)==30
r={'priorHistoricalAbsoluteHOLDRemains':True,'priorW33CurrentThenCandidateSHA':prior['candidate']['sha'],'nowW33SourceSHA':now['source']['sha'],'currentSameBackendW33W34Exact':now['exact'],'oldW33VersusNowW33FrameExact':sum(x==y for x,y in zip(a,b)),'totalPriorFrames':len(a),'scope':'Retain prior absolute cross-executor HOLD independently, even if new backend happens to reproduce prior frames. Current same-backend source/candidate exact required; no physical phone/FPS or target500KB claim.'}
(p/'native/historical-comparison.json').write_text(json.dumps(r,indent=2));print(r)
