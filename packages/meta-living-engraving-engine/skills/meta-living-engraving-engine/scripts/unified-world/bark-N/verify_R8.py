"""Actual exact R8-vs-RGBA comparison. Accept only pixel exact and no model or scene change."""
from PIL import Image
import numpy as np,json,hashlib,re
from pathlib import Path
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def data(p):
 s=Path(p).read_text();return (re.search(r'const DATA=(\[\{.*?\}\]);\n',s).group(1),re.search(r'const CFG=(\{.*?\});\n',s).group(1))
qa=json.load(open('R8-qa.json'));base=json.load(open('N2-qa.json'));assert set(qa)=={'portrait','landscape'};checks={}
for o,v in qa.items():
 a=base[o+'-packed'];assert v['models']==a['models'] and not v['err'] and not v['http'];assert v['hit']==a['touch']['tree']['hit'] and v['terr']==a['touch']['terrain'];assert v['contact']['actualFormat']=='R8' and v['contact']['texelBytes']==93312;checks[o]={}
 for n in ['front','ground','overhead','bark','terrain']:
  x=np.asarray(Image.open(f'R8-{o}-{n}.png'));y=np.asarray(Image.open(f'N2-{o}-packed-{n}.png'));d=int(np.any(x!=y,axis=2).sum());assert d==0,(o,n,d);assert v['views'][n]['tri']==a['views'][n]['tri'];checks[o][n]={'pixel_difference':d,'pixels':int(x.shape[0]*x.shape[1])}
a=json.load(open('master-R8-proof.json'));b=json.load(open('master-N-proof.json'));assert a['models']==b['models'] and a['bark']==b['bark'] and a['tri']==b['tri'];assert a['contact']['texelBytes']==93312 and not a['err'] and not a['http'];x=np.asarray(Image.open('R8-master-front.png'));y=np.asarray(Image.open('N2-master-front.png'));assert np.array_equal(x,y);checks['master']={'front':{'pixel_difference':0,'pixels':int(x.shape[0]*x.shape[1])}}
proof=json.load(open('proof-N.json'))
for suff,k in [('-Mobile','Mobile'),('','Master')]:
 p='Violet-Titan-Bark-N-R8'+suff+'.html';r='Violet-Titan-Bark-N'+suff+'.html';assert data(p)==data(r)
 proof['payload'][k].update({'rgba_candidate_sha256':proof['payload'][k]['sha256'],'rgba_candidate_bytes':proof['payload'][k]['bytes'],'sha256':sha(p),'bytes':Path(p).stat().st_size,'optimized_file':p})
proof['R8']={'actual_webgl2':True,'base_texture_RGBA_bytes':373248,'base_texture_R8_bytes':93312,'saved_texel_bytes':279936,'all_actual_pixels_exact':checks,'rgba_fallback_preserved_not_hardware_tested':True,'actual_browser':qa,'master_actual':a}
Path('proof-N.json').write_text(json.dumps(proof,indent=2));print('R8 EXACT',sha('proof-N.json'),checks)
