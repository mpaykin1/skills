from pathlib import Path
import hashlib,json,re,gzip,base64
p=Path('results');hq=(p/'Wild-Spiral-HQ.html').read_bytes();co=(p/'Wild-Spiral-Compact.html').read_bytes();bl=(p/'Wild-Spiral-Source-Baseline.html').read_bytes()
h=hashlib.sha256
q=re.search(rb'<script>const packed="([A-Za-z0-9+/=]+)";',co);assert q
unpacked=gzip.decompress(base64.b64decode(q.group(1)))
raw=hq.split(b'<script>',1)[1].split(b'</script>',1)[0];source=bl.split(b'<script>',1)[1].split(b'</script>',1)[0]
assert raw==unpacked== (p/'bundle-pilot.js').read_bytes()
assert source==(p/'bundle-baseline.js').read_bytes()
for name,a in [('hq',hq),('compact',co),('baseline',bl)]:
 assert b'Copyright (c) 2026 pradeepxkapoor' in a and b'Third-party Three.js:' in a
 assert a.count(b'<canvas id=scene>')==1 and a.count(b'<button')==0 and b'<audio' not in a
proof={'hqBytes':len(hq),'compactBytes':len(co),'sourceBaselineBytes':len(bl),'compactReductionPct':100*(1-len(co)/len(hq)),'actualWrittenHTMLDecompressedBundleExact':True,'bundleSHA256':h(unpacked).hexdigest(),'baselineBundleSHA256':h(source).hexdigest(),'hqSHA256':h(hq).hexdigest(),'compactSHA256':h(co).hexdigest(),'baselineSHA256':h(bl).hexdigest(),'licenseRetainedAllThree':True,'noMenuOrAudioMarkup':True}
(p/'package-readback.json').write_text(json.dumps(proof,indent=2)+'\n');print(proof)
