import json
out={}
for high in [False,True]:
 suf='-high'if high else''
 D=json.load(open('static-depth-V'+suf+'.json'));src=json.load(open('primary-V-high-extra.json'if high else'primary-V-light.json'));pr=json.load(open('static-depth-V'+suf+'-proof.json'));depth={(x['family'],str(x['id'])):x for x in pr['records']}
 for f,rs in src.items():
  key=f+('-high'if high else'');out[key]={}
  for r in rs:
   i=str(r['id']);q=depth[(f,i)]
   out[key][i]={'data':D[f][i],'origin':r['origin'],'center':r['center'],'normal':r['normal'],'w':r['w'],'h':r['h'],'range':q['range'],'worldSource':[q['source'][0],q['source'][2],-q['source'][1]]}
open('static-depth-manifest-V.json','w').write(json.dumps(out,separators=(',',':')))
