from pathlib import Path
import json
p=Path.cwd();r=json.loads((p/'native-R24/143/native-receipt.json').read_text());v=r['views'];h=r['originalIndependentRepeats'];neg=r['negatives'];assert len(v)==26 and len(h)==26 and len(neg)==4
keys=['oldOFFexact','OFFreturnExact','ONreturnExact','oldDrawExact','oldEmitterDirectExact','oldEmitterMirrorExact']
q={k:sum(x[k]for x in v)for k in keys};outside={'direct':sum(x['directOnly']['outsideAny']for x in v),'mirror':sum(x['mirror']['outsideAny']for x in v)}
views=[]
for o in ['L','P']:
 a=[x for x in v if x['orientation']==o];g=[x for x in a if x['kind']=='ground'];c=[x for x in a if x['kind']=='close'];views.append({'orientation':o,'groundSignificanceCount':sum(x['directOnly']['delta3']>=30 for x in g),'groundCount':len(g),'closeSignificanceCount':sum(x['directOnly']['delta3']>=100 for x in c),'closeCount':len(c),'directDelta3Total':sum(x['directOnly']['delta3']for x in a),'mirrorDelta3Total':sum(x['mirror']['delta3']for x in a)})
ptr=[]
for o in ['L','P']:
 x=json.loads((p/f'native-pointer/{o}/pass.json').read_text());ptr.append({'orientation':o,'oldPointerReturnExact':x['oldPointerReturnExact'],'newArtON':x['candidateArtONDuringPointer'],'oldHeroOFFExact':x['heroExact'],'oldCloseOFFExact':x['closeExact'],'actualInput':x['physicalInput'],'selected':x['selected'],'selectedHousing':x['close']['hit'],'directRays':len(x['direct']),'visibilityGuardNegatives':sum(a[k] is None for a in x['direct']for k in ['a','b','c']),'returnExact':x['return']==x['before'],'restoreExact':x['restoreExact'],'errors':x['errors'],'network':x['network']})
passed=all(n==26 for n in q.values()) and sum(x['fullExact'] for x in h)==26 and all(n==0 for n in outside.values()) and all(x['groundSignificanceCount']>=4 and x['closeSignificanceCount']==4 for x in views) and all(x['pass']for x in neg) and all(x['oldPointerReturnExact']and x['newArtON']and x['returnExact']and x['restoreExact']and x['directRays']==12 and x['visibilityGuardNegatives']==36 and not x['errors'] and not x['network'] for x in ptr)
s={'status':'PASS scoped historical143 corrected diagnostic and TapCompat pointer suite' if passed else 'STRICT HOLD','candidate':r['candidate'],'oldR21TapCompatIndependentRepeatExact':sum(x['fullExact']for x in h),'exactGates':q,'outsideAny':outside,'significance':views,'negatives':neg,'pointer':ptr,'scope':'Distinct R24 combined candidate. Prior R23 original frozen151/143 HOLD unchanged. No current151 parity, physical iPhone/FPS, 85% signage/art acceptance or automatic release claim.'}
(p/'native-summary.json').write_text(json.dumps(s,indent=2));print(s)
