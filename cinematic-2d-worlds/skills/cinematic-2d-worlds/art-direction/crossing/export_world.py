"""Extract collision geometry directly from authored NOIR boxes; no invented world barriers beyond preview limits."""
import sys,json
import numpy as np
from pathlib import Path
boxes=np.load(sys.argv[1])['boxes']; solids=[]
for b in boxes[2:]:
 if b[4]>.15 and b[1]<1.9 and b[0]<5.5 and b[3]>-5.5 and b[2]<3 and b[5]>-2.2:solids.append([round(float(v),5) for v in b[:6]])
world={'bounds':[-5.4,-2.1,5.4,2.75],'supports':[list(boxes[1,:6])],'solids':solids,'source':'NOIR original scene.npz, 738 elements; world units meters; floor and raised sidewalk are supports, details under .15m omitted from blocker set.'}
Path(sys.argv[2]).write_text(json.dumps(world,separators=(',',':')))
