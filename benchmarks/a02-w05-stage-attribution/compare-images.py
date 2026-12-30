"""Offline independent comparison of every native calibrated framebuffer image. No pixels/owner mesh in public output."""
from pathlib import Path as P
from PIL import Image
import numpy as np,json,hashlib
import os
p=P(os.environ['OUTPUT_DIR']).resolve()
h=lambda x:hashlib.sha256(x).hexdigest()
read=lambda n:json.loads((p/n).read_bytes())
a=read('private-report.json')
assert a.get('status')=='COMPLETE'
def load(scene,name):
 d=(p/(scene+'-'+name+'.png')).read_bytes(); m=a['runs'][scene]['frames'][name];im=np.asarray(Image.open(p/(scene+'-'+name+'.png')).convert('RGBA'));assert h(d)==m['png'] and h(im.tobytes())==m['rgba'] and m['driverError']==0 and m['exactPose'] and im.shape==(490,844,4);return im.astype(np.int16)
frames={(scene,n):load(scene,n) for scene,v in a['runs'].items() for n in v['frames']}
for v in a['runs'].values(): assert not v['errors'] and not v['network']
B=lambda n:frames['baseline',n]
C=lambda n:frames['candidate',n]
def diff(x,y):
 d=np.abs(x-y)
 m=d[:,:,:3].max(2)
 return {'anyRGB':int((m>0).sum()),'RGBat3':int((m>=3).sum()),'maxRGB':int(m.max()),'alphaDifferences':int((d[:,:,3]>0).sum()),'RGBAexact':bool(not d.any())}
con={};off={};on={}
for state,out in [('off',off),('on',on)]:
 for mode in ['screenonly','rtonly','alloff']:
  q=C(state+'-'+mode);out[mode]={'againstBaseline':diff(B(state),q),'againstNativeCandidate':diff(C(state),q),'drawCallsPerPose':a['runs']['candidate']['frames'][state+'-'+mode]['meshDraws']}
for name,x,y in [('off',C('off'),B('off')),('on',C('on'),B('on')),('hook-neutral',C('hooked-off'),C('off')),('sameBuildPavingOff',C('paving-off-with-transmission-off'),B('off')),('pavingRestoredOff',C('restored-off'),C('off')),('baseReon',B('reon'),B('on')),('candidateReon',C('reon'),C('on')),('finalNeutral',C('final'),C('on'))]:
 con[name]=diff(x,y)
assert [con['off'][k] for k in ('anyRGB','RGBat3','maxRGB')]==[53,34,29] and all(con[k]['RGBAexact'] for k in ['hook-neutral','sameBuildPavingOff','pavingRestoredOff','baseReon','candidateReon','finalNeutral'])
offDirect=off['screenonly']['againstNativeCandidate']['RGBAexact'] and off['rtonly']['againstBaseline']['RGBAexact'] and off['alloff']['againstBaseline']['RGBAexact'];onStrong=on['rtonly']['againstBaseline']['anyRGB']>1000 and on['alloff']['againstBaseline']['RGBAexact']
src=P(os.environ['PRIOR_NUMERIC_SUMMARY'])
safe={'schema':'a02-w05-paving-framebuffer-stage-attribution-1','scope':'Compact landscape pose, unchanged corrected 512 inputs. No global or artistic pass. No production code or thresholds modified.','outcome':'DIRECT_SCREEN_SOURCE_ATTRIBUTION' if offDirect and onStrong else 'HOLD_UNRESOLVED','inputSHA256':{k:v['sha'] for k,v in a['runs'].items()},'priorMaskReceiptSHA256':h(src.read_bytes()),'frozenContractSHA256':a['guard'],'chromium':a['browser'],'independentNativeCaptures':len(frames),'zeroJsHttpGLErrors':True,'controls':con,'transmissionDisabled':off,'transmissionEnabledPositiveControl':on,'method':'After unmodified on/off source pinning, suppress only metaPaveOn for each targeted WebGL draw according to bound draw framebuffer. Restore the original uniform immediately after the draw. Native material, other draw calls, geometry, water shaders, camera/time, texture storage and render targets remain unchanged. Native pose forces two consecutive invalidated draws. Pixel comparisons include all RGBA bytes, plus historical RGB thresholds.','boundary':'Historical cross-build OFF identity is still false. This test determines its source, not permission to revise that negative control. Full W05/HQ/Q08/physical iPhone/art remain unaccepted; strict board 10/85 with 75 NEEDS_REWORK unchanged.','imageHashes':{k:{n:w['rgba'] for n,w in v['frames'].items()} for k,v in a['runs'].items()}}
m=np.any(C('off')[:,:,:3]!=B('off')[:,:,:3],axis=2)
safe['residualSubset']={'pixelCount':int(m.sum()),'baselineTransmissionSwitchChangedAnyRGBA':int(np.any(B('off')!=B('on'),axis=2)[m].sum()),'candidateTransmissionSwitchChangedAnyRGBA':int(np.any(C('off')!=C('on'),axis=2)[m].sum()),'nonidenticalCrossBuildSignedDeltaWithTransmissionOn':int(np.any((C('on')-B('on'))!=(C('off')-B('off')),axis=2)[m].sum())}
screen=C('on-screenonly')-B('on');rt=C('on-rtonly')-B('on');unmodified=C('on')-B('on')
safe['enabledSignedDecomposition']={'screenSupportOnly':int(np.any(screen,2).sum()),'intermediateSupportOnly':int(np.any(rt,2).sum()),'overlapPixels':int((np.any(screen,2)&np.any(rt,2)).sum()),'mismatchedPixelsFullSignedRGBA':int(np.any(unmodified!=(screen+rt),2).sum()),'maxAbsChannelError':int(np.abs(unmodified-screen-rt).max())}
d=p/'public';d.mkdir(exist_ok=True);(d/'stage-summary.json').write_text(json.dumps(safe,indent=2)+'\n')
print(safe['outcome'],len(frames),json.dumps(con['off']),json.dumps(off),json.dumps(on));print('public SHA',h((d/'stage-summary.json').read_bytes()))
