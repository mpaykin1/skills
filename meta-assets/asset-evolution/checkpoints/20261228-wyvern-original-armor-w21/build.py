import pathlib,sys,json,gzip,zlib,hashlib
sys.path.insert(0,'../w17');from pack import encode,decode
r=pathlib.Path('.');oldroot=pathlib.Path('../w20');out=pathlib.Path('/tmp/w21-candidate');out.mkdir(exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest();oldProof=json.loads((oldroot/'proof.json').read_text());exact={x['name']:x for x in oldProof['models']};worker=gzip.compress((r/'offline-scute-worker.bundle.js').read_bytes(),9,mtime=0);rows=[]
for n in ['Ironback','Needlewing','Crownback','Reedclaw']:
 p=oldroot/'offline'/f'{n}-W20-Exact-Runtime.html';old=p.read_text();assert sha(old.encode())==exact[n]['sha256'];a=old.index('let packed=')+len('let packed=');b=old.index(';const checks=',a);c=b+len(';const checks=');d=old.index(';window.EMBEDDED_MODEL=',c);data=json.loads(old[a:b]);checks=json.loads(old[c:d]);sizes={}
 for k,v in [('scuteSpec',(r/f'{n}.scute21.zst').read_bytes()),('scuteWorkerGz',worker)]:
  prior=decode(data[k]);x=encode(v);assert decode(x)==v;data[k]=x;checks[k]=[[len(x),len(v),zlib.crc32(v)]];sizes[k]=[len(prior),len(v)]
 new=old[:a]+json.dumps(data,separators=(',',':'))+old[b:c]+json.dumps(checks,separators=(',',':'))+old[d:];f=out/f'{n}-W21-Exact-Armor.html';f.write_text(new);rows.append({'name':n,'sourceBytes':len(old.encode()),'candidateBytes':len(new.encode()),'sourceSHA':sha(old.encode()),'candidateSHA':sha(new.encode()),'packedStreams':sizes});print(rows[-1])
(r/'packing-proof.json').write_text(json.dumps(rows,indent=2))
