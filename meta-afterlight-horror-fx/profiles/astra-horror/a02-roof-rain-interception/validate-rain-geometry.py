import json, pathlib, numpy as np
p=pathlib.Path('.')
q=json.loads((p/'quick-probe.json').read_text())
def triangle_point(point,verts):
 p=np.array(point);a,b,c=np.array(verts);v=b-a;w=c-a;n=np.cross(v,w);norm=np.linalg.norm(n);assert norm>1e-12
 distance=abs(np.dot(p-a,n))/norm
 uv=np.linalg.lstsq(np.stack([v,w],axis=1),p-a,rcond=None)[0]
 return float(distance),uv.tolist(),bool(min(uv)>=-1e-5 and sum(uv)<=1+1e-5)
anchors=[]
for d in q['anchors']:
 t=np.array(d['triangle'][:9]).reshape(-1,3)
 dist,uv,inside=triangle_point(d['anchor'],t)
 edge=d['edge'];pd,pu,pi=triangle_point(d['panePoint'],[edge[0],edge[1],edge[3]])
 gap=d['anchor'][1]-d['top'];assert dist<1e-6 and inside and pd<1e-6 and pi and abs(gap-.002)<1e-8 and d['top']>d['stop']
 anchors.append({'anchor':d['anchor'],'trueSurfaceErrorM':dist,'surfaceBarycentric':uv,'panePointErrorM':pd,'paneEdgeBarycentric':pu,'gapM':gap,'downstreamStopM':d['stop'],'directRunoffSurfaces':len(d['runoffContacts'])})
out={'actualSourceTriangles':q['triangles'],'roof':q['roofTriangles'],'glass':q['glassTriangles'],'narrowAudit':q['narrowAudit'],'anchors':anchors,'allAnchorsOnRealSurfaces':True,'scope':'Independent Python barycentric/plane audit of actual emitted anchor receipts; not full scene dynamic mesh collision.'};(p/'rain-geometry-audit.json').write_text(json.dumps(out,indent=2));print('anchors',len(anchors),'max surface error',max(d['trueSurfaceErrorM'] for d in anchors),'max pane error',max(d['panePointErrorM'] for d in anchors))
