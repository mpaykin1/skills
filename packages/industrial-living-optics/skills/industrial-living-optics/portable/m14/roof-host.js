const m14RoofAudit={patches:0,triangles:0,sourceTriangles:0,minClearance:1e9,maxContactError:0,maxOutside:0,texture:null,seeds:[]};
let m14RoofSnowMaterial=null;
function m14SnowMat(){if(m14RoofSnowMaterial)return m14RoofSnowMaterial;let data=m14SnowTexels(),maps=[data.color,data.height].map((bytes,i)=>{let c=document.createElement('canvas');c.width=c.height=data.N;let ctx=c.getContext('2d'),im=ctx.createImageData(data.N,data.N);im.data.set(bytes);ctx.putImageData(im,0,0);let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,2);t.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());if(i===0)t.colorSpace=T.SRGBColorSpace;return t;});m14RoofAudit.texture={resolution:data.N,min:data.min,max:data.max,maps:2};m14RoofSnowMaterial=new T.MeshStandardMaterial({map:maps[0],bumpMap:maps[1],bumpScale:.016,roughness:.91,metalness:0,color:0xffffff});return m14RoofSnowMaterial;}
function roofSnowPatch(parent,roof,cx,cz,w,d,seed){
 const a=m14RoofAnchor(roof.scale.x,roof.scale.z,roof.scale.y,roof.position.x,roof.position.y,roof.position.z,roof.rotation.z,cx,cz,w,d),q=m14Drift(a.w,a.d,seed*127+m14RoofAudit.patches);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q.positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(q.uv,2));g.setIndex(q.indices);g.computeVertexNormals();
 let patch=deMesh(g,m14SnowMat(),parent,a.x,a.y,a.z,'Нерегулярный объёмный снеговой занос на кровле');patch.rotation.copy(roof.rotation);
 // Exact real geometry→actual roof-local transform. Unit box scale unrolled in meters.
 parent.updateWorldMatrix(true,true);let inv=roof.matrixWorld.clone().invert(),m=inv.multiply(patch.matrixWorld),p=g.attributes.position,min=1e9,out=0,contact=0;
 for(let i=0;i<p.count;i++){let v=V().fromBufferAttribute(p,i).applyMatrix4(m);let y=(v.y-.5)*roof.scale.y;min=Math.min(min,y);out=Math.max(out,Math.abs(v.x)-.5,Math.abs(v.z)-.5);if(i>=1+2*q.N)contact=Math.max(contact,Math.abs(y));}
 if(min<-.000001||out>.000001||contact>.000001)throw Error('M14 snow escaped true roof support');
 m14RoofAudit.patches++;m14RoofAudit.triangles+=q.indices.length/3;m14RoofAudit.sourceTriangles+=20;m14RoofAudit.minClearance=Math.min(m14RoofAudit.minClearance,min);m14RoofAudit.maxContactError=Math.max(m14RoofAudit.maxContactError,contact);m14RoofAudit.maxOutside=Math.max(m14RoofAudit.maxOutside,out);m14RoofAudit.seeds.push(q.seed);mobile.m14RoofSnow=m14RoofAudit;return patch;
}
