from PIL import Image
from pathlib import Path
import sys
src=Path(sys.argv[1]);d=Path(sys.argv[2]);d.mkdir(exist_ok=True,parents=True)
for inp,out,q in [('shared-albedo.png','albedo.jpg',94),('shared-normal.png','normal.jpg',96)]:
 im=Image.open(src/inp).convert('RGB');im.save(d/out,quality=q,subsampling=0,optimize=True)
