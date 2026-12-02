"""Build a private offline NOCTURNE composition from original v0.7 exports.
Never change source bytes, actor identity or claim native Rapier/Recast integration.
Usage: python build_confluence.py SOURCE.html ORIGINAL_ASSETS.zip OUT.html
"""
import sys, json, zipfile, hashlib
from pathlib import Path
src, archive, out = map(Path,sys.argv[1:4])
s=src.read_text(); dec=json.JSONDecoder()
def extract(mark, skip):
    start=s.index(mark)+skip
    return dec.raw_decode(s,start)[0]
n=extract(',N={',3); old=extract('const OLD=',10)
ids=['CITY-15','CITY-20','CITY-19','CITY-16','CITY-17a','CITY-17b','CITY-17c','CITY-04','CITY-05','CITY-06','CITY-08','CITY-10','CITY-07','CITY-09','CITY-13','CITY-01','VEH-01','NPC-01','NPC-03','UFO-02']
assets={key:n[key] for key in ids}
with zipfile.ZipFile(archive) as z:
    walk=json.loads(z.read('walk/walk.json')); geom=json.loads(z.read('walk/geometry.json'))
# Original authored full-frame walk atlas, with the same layout used by v0.7.
assert len(walk['origin'])==2; assets['NPC-01']['clips']['walk07']=walk
assert len(geom['contacts'])==walk['n']==16
assert assets['CITY-06']['bounds'][1][1]==4.15
roof={'center':6,'scale':.98,'z':6.7,'min':6-.98,'max':6+.98,'y':4.15*.98,'stride':walk['stride']*.64,'maxSpeed':.78}
# Reuse the exact source roof limit, not the bounding-box edge as a walkable claim.
assert 'min:6-1.0*.98,max:6+1.0*.98' in s
payload={'assets':assets,'roof':roof,'effects':{k:old['D'][k] for k in ['SKY-02','SKY-03','FX-09']},'source_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'archive_sha256':hashlib.sha256(archive.read_bytes()).hexdigest()}
html=Path(__file__).with_name('confluence.template.html').read_text(); assert html.count('__PAYLOAD__')==1
out.write_text(html.replace('__PAYLOAD__',json.dumps(payload,separators=(',',':'),ensure_ascii=False).replace('</','<\\/')))
