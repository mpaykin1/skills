from pathlib import Path
import hashlib,json,sys
# Local proof files are exact native screenshots already verified; no copy or reconstruction.
d={}
for n in sys.argv[1:]:
 for f in Path(n).glob('*.png'):
  h=hashlib.sha256(f.read_bytes()).hexdigest();d.setdefault(h,str(f.resolve()))
json.dump(d,open('existing-image-index-r16.json','w'));print(len(d))
