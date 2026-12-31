from pathlib import Path
import hashlib,json
p=Path.cwd();sha=lambda x:hashlib.sha256(x).hexdigest()
orig=(p.parent/'neon-city-r23-peel'/'runtime-min.js').read_bytes();tap=(p/'runtime-min.js').read_bytes();r23=(p.parent/'neon-city-r23-peel'/'runtime-R23.js').read_bytes();r24=(p/'runtime-R24.js').read_bytes()
t=json.loads((p.parent/'neon-city-r21-tap-compat'/'build-receipt.json').read_text());q=json.loads((p.parent/'neon-city-r23-peel'/'build-receipt.json').read_text())
assert sha(orig)==t['originalRuntimeSHA']==q['originalRuntimeSHA'] and sha(tap)==t['newRuntimeSHA'] and sha(r23)==q['newRuntimeSHA']
patches=[(a.encode(),b.encode())for a,b in t['patches']]
def apply(s,patches):
 for a,b in patches:
  assert s.count(a)==1; s=s.replace(a,b)
 return s
assert apply(orig,patches)==tap and apply(tap,[(b,a)for a,b in reversed(patches)])==orig
assert apply(r23,patches)==r24 and apply(r24,[(b,a)for a,b in reversed(patches)])==r23
inverse=json.loads((p/'peel-inverse-receipt.json').read_text());assert inverse['inverseExact'] and inverse['inputSHA']==sha(tap) and inverse['outputSHA']==sha(r24)
a=(p/'peel-alpha.bin').read_bytes();assert sha(a)=='de928963cb14eb880136bdfae8f6952328905ead8be85db868cd76e2e2d93bce'
out={'originalR21RuntimeSHA':sha(orig),'verifiedTapCompatRuntimeSHA':sha(tap),'priorR23ArtRuntimeSHA':sha(r23),'combinedR24RuntimeSHA':sha(r24),'tapPatchCount':len(patches),'peelPatchCount':inverse['patchCount'],'tapThenPeelEqualsPeelThenTapByteExact':True,'inverseTapReturnsExactR23':True,'inversePeelReturnsExactTapCompat':True,'shieldedOriginalR21InverseExact':True,'artAlphaExactSHA':sha(a),'artAlphaBytes':len(a),'scope':'Only verified TapCompat source patch and exact prior R23 art patch; no new art or marker/runtime diagnostics embedded.'}
(p/'commute-receipt.json').write_text(json.dumps(out,indent=2));print(out)
