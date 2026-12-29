#!/usr/bin/env python3
"""Independently classify measured R4 evidence; do not convert HOLD gameplay to PASS."""
import json, sys
from pathlib import Path
def classify(d):
    if not __debug__:raise ValueError("Run with Python assertions enabled (no -O)")
    r=d['runs']
    assert len(r)==10
    assert d['gameSha256']=='c71a182be33e11f1cf8ec4df5c72eb63485292c68dc30e430d2a44ad1485f7e4'
    assert d['lintSha256']=='17b14abb3ccd4aa57f379c374dc0bb395b31c7ecdb99adb7d6fa5581ddd3572d'
    legacy=r[0]
    assert legacy['beforeRequery']['draws']>1000 and legacy['beforeRequery']['removed'] and legacy['oldHelperVisibleAgain'] and 'uniformSamplerInfos' in legacy['requeryFailure']
    devices=[]
    for c,x,still,nojump in [(r[1],r[2],r[6],r[8]),(r[3],r[4],r[7],r[9])]:
        assert c['mode']=='clean' and x['mode']=='bound' and c['device']==x['device']
        assert not any(t.get('exception') or t['pageErrors'] or t['networkRequests'] for t in [c,x,still,nojump])
        q=x['end']
        assert q['ticks']==q['frames'] and q['draws']>1000 and q['gets']==q['contexts']==1 and q['removed'] is False and q['launched'] and x['inMenu']['paused'] and not q['paused']
        matched=[]
        for k in ('launch','walk','jump','pause','resume'):
            assert c['captures'][k]==x['captures'][k] and x['captures'][k]['colors']>=24
            matched.append(k)
        n=x['negativeControls']
        assert all(n[k]['rejected'] for k in ['invalidEnum','missingTexture','unsetUniform'])
        assert n['boundTexturePixel']==[21,77,191,255] and n['setUniformPixel']==[255,0,0,255]
        walk=c['captures']['walk']!=still['captures']['walk'] and c['captures']['walk']==nojump['captures']['walk']
        assert walk
        jump=c['captures']['jump']!=nojump['captures']['jump']
        devices.append(dict(device=x['device'],draws=q['draws'],frames=q['frames'],matchingGameCaptures=matched,
           liveNegativeControls=3,walkVisibility="PASS_SCOPED",jumpAfterWalk="OBSERVED_DIFFERENT" if jump else "HOLD_NOT_DISTINGUISHED"))
    n=r[5];q=n['end']
    assert n['naturalSchedule'] and q['draws']>1250 and q['gets']==q['contexts']==1 and q['removed'] is False and q['launched'] and not (n.get('exception') or n['pageErrors'] or n['networkRequests'])
    actionable=any('uniform' in e.get('message','').lower() and e.get('count',0)>0 for t in [r[2],r[4]] for e in t.get('gameWarnings',[]))
    return {'instrumentationLifetime':'PASS_SCOPED','lintGameReport':'FINDINGS' if actionable else 'NO_UNIFORM_FINDING_IN_THIS_RUN','jumpAfterWalk':'HOLD_NOT_DISTINGUISHED' if any('HOLD' in x['jumpAfterWalk'] for x in devices) else 'OBSERVED_DIFFERENT','overallOriginalR2Gate':d['status'],'chromium':d['chromium'],'devices':devices,'naturalDraws':q['draws'],'naturalFrames':q['frames'],'warnings':'Inspect gameWarnings; tested R4 mesh queries optimized-away time uniform. Never suppress warnings for a clean label.','notTested':['physical iPhone','Windows/Obvra','human or platform certification','other games or future engine versions']}
if __name__=='__main__':
    try:
        d=json.loads(Path(sys.argv[1]).read_text());print(json.dumps(classify(d),indent=2,ensure_ascii=False))
    except (AssertionError,KeyError,ValueError,TypeError,IndexError) as e:
        print('BLOCKED_OR_FAILED: invalid/incomplete/mismatched evidence',file=sys.stderr);sys.exit(2)
