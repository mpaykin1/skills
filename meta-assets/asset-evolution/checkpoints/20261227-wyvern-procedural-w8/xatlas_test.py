import sys,pathlib,numpy as np,json,time
root=pathlib.Path(__file__).resolve().parent;sys.path.insert(0,str(root/'tools/xatlas-py'));import xatlas
p=root/'xatlas-test'
V=np.fromfile(p/'POSITION.bin',dtype='<f4').reshape(-1,3);N=np.fromfile(p/'NORMAL.bin',dtype='<f4').reshape(-1,3);uv=np.fromfile(p/'TEXCOORD_0.bin',dtype='<f4').reshape(-1,2);a=json.loads((p/'INDICES.json').read_text());I=np.fromfile(p/'INDICES.bin',dtype='<u2' if a['componentType']==5123 else '<u4').reshape(-1,3).astype('uint32')
start=time.monotonic();atlas=xatlas.Atlas();atlas.add_mesh(V,I,N,uv);opts=xatlas.PackOptions();opts.resolution=1024;opts.padding=4;atlas.generate(pack_options=opts)
vm,ind,newuv=atlas[0];elapsed=time.monotonic()-start
assert len(ind)==len(I) and np.all(vm<len(V)) and np.all(ind<len(vm));oldtri=np.sort(I,axis=1);newtri=np.sort(vm[ind],axis=1)
assert np.array_equal(np.sort(oldtri.view([('a','<u4'),('b','<u4'),('c','<u4')]).reshape(-1)),np.sort(newtri.view([('a','<u4'),('b','<u4'),('c','<u4')]).reshape(-1)))
r={'source':'actual Ironback Hide LOD50','oldVertices':int(len(V)),'newVertices':int(len(vm)),'triangles':int(len(I)),'atlasCount':atlas.atlas_count,'chartCount':atlas.chart_count,'width':atlas.width,'height':atlas.height,'seconds':elapsed,'sourceTriangleIdentity':True,'maxUVChange':float(np.abs(uv[vm]-newuv).max()),'decision':'HOLD: changed UV and additional vertices require re-bake; current procedural recipe depends on exact source UV.'}
print(r);(p/'receipt.json').write_text(json.dumps(r,indent=2));np.savez(p/'repacked.npz',vm=vm,indices=ind,uv=newuv)
