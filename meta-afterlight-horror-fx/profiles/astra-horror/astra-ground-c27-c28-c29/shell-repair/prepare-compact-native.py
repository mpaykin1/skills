"""Lossless frame archive on a limited disk. Keep separately original browser PNG and encoded-file hashes, verify the entire RGBA buffer when packing."""
from pathlib import Path as P
p=P(__file__).resolve().parent;base=p.parent/'a02-astra-ground-bypass'
s=(base/'native-supported.cjs').read_text()
s=s.replace("for(let f of fs.readdirSync(store).filter(f=>f.endsWith('.png')))idx[sha(fs.readFileSync(path.join(store,f)))]=f;","for(let f of fs.readdirSync(store)){if(f.endsWith('.png'))idx[sha(fs.readFileSync(path.join(store,f)))]=f;else if(f.startsWith('receipt-')&&f.endsWith('.json')){try{const r=JSON.parse(fs.readFileSync(path.join(store,f)));for(const e of Object.values(r.frames||{}))if(e.sha256&&e.file&&fs.existsSync(path.join(store,e.file)))idx[e.sha256]=e.file;}catch{}}}")
s=s.replace("let useWebp=/(actual-|macro-|before-touch|after-touch|neutral|optical-)/.test(name)","let useWebp=true")
s=s.replace("return {sha256:id,file:idx[id],meaning:", "return {sha256:id,storedSHA256:sha(fs.readFileSync(path.join(store,idx[id]))),file:idx[id],meaning:")
s=s.replace("const q={mode,srcSha:immutableInputSHA,sourceStillIdentical:","const q={mode,visibleGround:{batch:body.ground?.productionTrackRegionBatches,oldCrown:body.ground?.oldCrownVisible,oldMetal:body.ground?.oldMountsVisible},srcSha:immutableInputSHA,sourceStillIdentical:")
s=s.replace("if(!pairs.ground.reonExact||errors.length", "if(!pairs.ground.reonExact||!pairs.ground.offMatchesFrozen||errors.length")
t=p/'native-final.cjs';t.write_text(s)
# Export storage-file SHA for the evaluator, while browser-native PNG hashes remain in the receipt. Source deltas operate on the exact verified RGBA pixels.
s=(base/'ground-supported-metrics.py').read_text().replace("'sha256':q['sha256']","'sha256':q.get('storedSHA256',q['sha256'])")
(p/'final-native-metrics.py').write_text(s)
