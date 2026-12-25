const m14fAudit={houses:[],actualMappedMeshes:0,actualUvTriangles:0,minUvArea:1,sourcePositionsUnchanged:true,indexUnchanged:true,atlas:null,shaderCompiles:0,textureObjects:1,previousTextureObjects:7,textureBytes:0,previousTextureBytes:7*192*192*4};
let m14fShared;
function m14fWallMaterial(kind,k){
 if(!m14fShared){let a=m14fAtlas(tf),c=document.createElement('canvas');c.width=a.width;c.height=a.height;let ctx=c.getContext('2d'),im=ctx.createImageData(a.width,a.height);im.data.set(a.data);ctx.putImageData(im,0,0);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.ClampToEdgeWrapping;tex.wrapT=T.ClampToEdgeWrapping;tex.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());m14fShared=new T.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:.008,color:0xffffff,roughness:.94,metalness:0});m14fAttachShader(m14fShared,m14fAudit);
  m14fAudit.textureBytes=a.width*a.height*4;m14fAudit.atlas={width:a.width,height:a.height,tile:a.tile,houses:a.houses.map(({k,kind,seed,paint,min,max,mean})=>({k,kind,seed,paint,min,max,mean})),sharedBump:true,metricWorldRelief:true};}
 let q=m14fPalette(tf,k);if(q.kind!==kind)throw Error('M14f source family drift');return{m:m14fShared,kind,seed:q.seed,paint:q.paint};
}
function m14fRemapHouse(g,k,old){
 let rec={k,kind:old.kind,meshes:0,triangles:0};
 g.traverse(o=>{if(!o.isMesh||o.material!==m14fShared)return;let original=o.geometry,src=original.attributes.position.array,idx=original.index?.array,uv0=original.attributes.uv;if(!uv0)throw Error('M14f source UV absent');
 // The only shared source box is the original chimney primitive; clone its geometry before changing UV.
 if(original===boxGeo)o.geometry=original.clone();let geo=o.geometry,uv=geo.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,...m14fUV(k,uv0.getX(i),uv0.getY(i)));
 uv.needsUpdate=true;let p=geo.attributes.position.array,n=geo.index?.array;if(p.length!==src.length||p.some((v,i)=>v!==src[i])||Boolean(idx)!==Boolean(n)||n&&n.some((v,i)=>v!==idx[i]))throw Error('M14f geometry changed during UV remap');
 let count=n?n.length:geo.attributes.position.count;for(let i=0;i<count;i+=3){let a=n?n[i]:i,b=n?n[i+1]:i+1,c=n?n[i+2]:i+2,area=Math.abs((uv.getX(b)-uv.getX(a))*(uv.getY(c)-uv.getY(a))-(uv.getY(b)-uv.getY(a))*(uv.getX(c)-uv.getX(a)))*.5;if(!(area>1e-12))throw Error('M14f zero-area source triangle UV');m14fAudit.minUvArea=Math.min(m14fAudit.minUvArea,area);m14fAudit.actualUvTriangles++;rec.triangles++;}
 rec.meshes++;m14fAudit.actualMappedMeshes++;
 });m14fAudit.houses.push(rec);
}
window.__winterFacadeAudit=m14fAudit;
