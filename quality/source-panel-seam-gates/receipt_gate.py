import json, pathlib
def verify(r):
 a=r['relief']; assert a['accepted']>=4 and a['nativeCases']>=10 and a['poseAndOffExact'] and a['posedSamples']>=45
 assert all(p['volume']>0 and p['supportPairs']>0 and not any(p[k] for k in ['unrelatedStaticPairs','movingPairs45','otherPanels','nonAdjacentSelfPairs']) for p in a['finalPanels'])
 assert len(a['finalPanels'])==a['accepted']
 for p in r['seam']['patches']:
  assert p['directedBoundaryExact'] and p['geometryGate'] and p['attributeGate'] and not any(p[k] for k in ['outsideContacts','selfContacts','nonManifold'])
  assert all(x['p95']<=.0015 and x['max']<=.006 for x in p['shape'])
  assert all(not x['missingChart'] and x['UV']['p95']<=.0005 and x['UV']['max']<=.003 and x['normalDegrees']['p95']<=5 and x['normalDegrees']['max']<=30 for x in p['attributes'])
 return 'SCOPED_RECEIPT_PASS_NOT_PRODUCTION'
if __name__=='__main__':
 r=json.loads(pathlib.Path(__file__).with_name('aggregate.json').read_text()); print(verify(r))
 r['seam']['patches'][1]['attributes'][1]['UV']['max']=.003001
 try: verify(r)
 except AssertionError: print('FAIL_CLOSED_UV_PASS')
 else: raise AssertionError('threshold bypass')
