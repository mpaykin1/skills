from pathlib import Path
import hashlib,sys
b=Path(sys.argv[1] if len(sys.argv)>1 else '../m14h/Winter26-M14h-candidate.html').read_bytes();assert hashlib.sha256(b).hexdigest()=='7f930c6ec515204bccbe7c2d0986e1dc55bdda32c96e8b1a23c7fe6a4049bf41';s=b.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b,1)
rep('function m14hSnowbanks(){',Path('snow-surface.js').read_text()+'\nfunction m14hSnowbanks(){')
rep('const material=prior.material.clone();material.vertexColors=true;material.roughness=.92;',"""const material=prior.material.clone();material.vertexColors=true;material.roughness=.92;
 const m14iAudit={scope:'81 existing roadside snowbanks only',materialCount:1,addedTextures:0,addedDraws:0,addedVertices:0,addedTriangles:0,addedBuffers:0,worldMetric:true,normalOnly:true,displacement:false,roughness:[.37,.98],heightAbsoluteBound:.004,compiled:0};
 m14iAttach(material,m14iAudit);window.__winterSnowSurfaceAudit=m14iAudit;""")
Path('Winter27-M14i-candidate.html').write_text(s)
