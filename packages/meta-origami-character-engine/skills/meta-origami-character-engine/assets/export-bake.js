import * as THREE from 'three';
import {creasePhoto} from './reference-paper.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/Math.max(1e-8,b-a));return t*t*(3-2*t)};
const frac=x=>x-Math.floor(x);
const wave=(x,y,z)=>.5+.5*Math.sin(1.9*x+2.3*y+1.3*z+Math.sin(y*1.7+z));
const srgb=x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4);
const encoded=x=>{x=clamp(x);return 255*(x<=.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055)};
const lut=Float32Array.from({length:256},(_,i)=>srgb(i/255));
function canvas(w,h=w){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function pixels(image){if(!image)return null;let c=canvas(image.width,image.height),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);return {w:c.width,h:c.height,d:ctx.getImageData(0,0,c.width,c.height).data}}
function lookup(tex,u,v,out){if(!tex){out[0]=out[1]=out[2]=255;return}let x=Math.min(tex.w-1,Math.floor(frac(u)*tex.w)),y=Math.min(tex.h-1,Math.floor(frac(1-v)*tex.h)),i=(y*tex.w+x)*4;out[0]=tex.d[i];out[1]=tex.d[i+1];out[2]=tex.d[i+2]}
function tangent(e1,e2,n,a,b,c){let u1=b.x-a.x,v1=b.y-a.y,u2=c.x-a.x,v2=c.y-a.y,det=u1*v2-u2*v1;let t=Math.abs(det)>1e-8?e1.clone().multiplyScalar(v2).addScaledVector(e2,-v1).multiplyScalar(Math.sign(det)).normalize():e1.clone().normalize();if(!t.lengthSq())t.set(1,0,0);let bt=n.clone().cross(t).multiplyScalar(det<0?-1:1).normalize();return [t,bt]}
function field(d,aa,owN,owBroad,owTorn,owPhotoL,owF,wave89){
 const w=.0065+.013*owBroad+.005*owTorn,
 mask=1-smooth(w,w+aa*1.4,d),
 inner=1-smooth(.0007,.0035+aa*.52,d),
 ridge=(1-smooth(.003,.010+aa,d))*(.72+.28*owN),
 crack=inner*smooth(.48,.82,owTorn)*smooth(.12,.73,owBroad+.16*owN)*(.55+.45*wave89),
 fiber=mask*smooth(.78,.96,owF)*smooth(.40,.80,owBroad)*(1-inner*.4);
 return {mask,ridge,crack,fiber,h:mask*(.0015*ridge+.0011*(owPhotoL-.5)+.0004*fiber)-crack*.0025}
}
// Re-rasterize source UV + crease mask into triangle islands. Positions, normals,
// skin weights, bone indices and animation targets stay byte-identical.
export async function bakePortablePaper(root,stock,{maximum=2048}={}){
 const meshes=[];let total=0;root.traverse(o=>{let g=o.geometry;if(o.isMesh&&!o.material?.userData?.clay&&g?.attributes?._origamiWear&&!g.index&&o.material?.map){meshes.push(o);total+=g.attributes.position.count/3}});
 if(!total)return ()=>{};
 const n=Math.ceil(Math.sqrt(total)),size=Math.min(maximum,total>850?2048:1024),cell=Math.floor(size/n);
 if(cell<8)throw Error('Paper bake atlas exceeds supported triangle budget');
 const color=canvas(size),normal=canvas(size),cc=color.getContext('2d'),nc=normal.getContext('2d'),ci=cc.createImageData(size,size),ni=nc.createImageData(size,size);
 for(let i=0;i<ci.data.length;i+=4){ci.data[i]=ci.data[i+1]=ci.data[i+2]=225;ci.data[i+3]=255;ni.data[i]=ni.data[i+1]=128;ni.data[i+2]=ni.data[i+3]=255;}
 const src=pixels(stock.material.map.image),nm=pixels(stock.material.normalMap?.image),photo=pixels(creasePhoto()?.image),rgb=[0,0,0],nr=[0,0,0],pr=[0,0,0];
 let k=0;const restoration=[];let atlasMaterial;
 try{
 for(const mesh of meshes){const original=mesh.geometry,geo=original.clone(),pos=geo.attributes.position,uv=geo.attributes.uv,wear=geo.attributes._origamiWear,out=new Float32Array(pos.count*2);
  for(let j=0;j<pos.count;j+=3,k++){
   const gx=(k%n)*cell,gy=Math.floor(k/n)*cell,pad=2,span=cell-1-pad*2;
   const A=new THREE.Vector3().fromBufferAttribute(pos,j),B=new THREE.Vector3().fromBufferAttribute(pos,j+1),C=new THREE.Vector3().fromBufferAttribute(pos,j+2),e1=B.clone().sub(A),e2=C.clone().sub(A),N=e1.clone().cross(e2).normalize();
   const a=new THREE.Vector2().fromBufferAttribute(uv,j),b=new THREE.Vector2().fromBufferAttribute(uv,j+1),c=new THREE.Vector2().fromBufferAttribute(uv,j+2),[T0,B0]=tangent(e1,e2,N,a,b,c),T1=e1.clone().normalize(),B1=N.clone().cross(T1).negate(),coef=[T0.dot(T1),B0.dot(T1),T0.dot(B1),B0.dot(B1)],l1=Math.max(e1.length(),1e-6),e2t=e2.dot(T1),e2b=e2.dot(B1),aa=clamp(Math.max(e1.length(),e2.length())/Math.max(span,1),.0005,.018);
   const d0=[wear.getX(j),wear.getY(j),wear.getZ(j)],d1=[wear.getX(j+1),wear.getY(j+1),wear.getZ(j+1)],d2=[wear.getX(j+2),wear.getY(j+2),wear.getZ(j+2)];
   const vt=[[gx+pad+.5,gy+pad+.5],[gx+pad+.5+span,gy+pad+.5],[gx+pad+.5,gy+pad+.5+span]];
   vt.forEach((q,i)=>{out[(j+i)*2]=q[0]/size;out[(j+i)*2+1]=1-q[1]/size});
   for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
    let u=clamp((x-pad)/span),v=clamp((y-pad)/span);if(u+v>1){const sum=u+v;u/=sum;v/=sum}
    let px=A.x+e1.x*u+e2.x*v,py=A.y+e1.y*u+e2.y*v,pz=A.z+e1.z*u+e2.z*v;
    let U=a.x+(b.x-a.x)*u+(c.x-a.x)*v,V=a.y+(b.y-a.y)*u+(c.y-a.y)*v;
    lookup(src,U,V,rgb);lookup(nm,U,V,nr);
    let ds=d0.map((d,i)=>d+(d1[i]-d)*u+(d2[i]-d)*v),edge=ds.indexOf(Math.min(...ds)),d=ds[edge];
    let R=lut[rgb[0]],G=lut[rgb[1]],B=lut[rgb[2]],nx=(nr[0]/127.5-1)*(stock.material.normalScale?.x??1),ny=(nr[1]/127.5-1)*(stock.material.normalScale?.y??1),nz=nm?nr[2]/127.5-1:1;
    let tx=coef[0]*nx+coef[1]*ny,ty=coef[2]*nx+coef[3]*ny;
    if(d<.072){
      const w41=wave(px*41,py*41,pz*41)*2,owN=wave(px*153+w41,py*153+w41,pz*153+w41),owBroad=wave(px*34,py*34,pz*34),w19=wave(px*19,py*19,pz*19)*3,owTorn=wave(px*37+w19,py*37+w19,pz*37+w19),w32=wave(px*32,py*32,pz*32)*4,owF=wave(px*157+w32,py*210+w32,pz*173+w32),w89=wave(px*89,py*89,pz*89);
      lookup(photo,(px+pz*.78)*2.2+.37,(py+pz*.35)*2.2+.37,pr);let pl=photo?.d?lut[pr[0]]*.2126+lut[pr[1]]*.7152+lut[pr[2]]*.0722:.74;
      const f=field(d,aa,owN,owBroad,owTorn,pl,owF,w89),mp=clamp(pl*.9+owN*.25),t=f.mask*(.72+.16*owN);
      R=mix(R,mix(.87,.97,mp),t);G=mix(G,mix(.83,.94,mp),t);B=mix(B,mix(.74,.88,mp),t);
      let q=f.ridge*.63*(1-f.crack);R=mix(R,.99,q);G=mix(G,.98,q);B=mix(B,.93,q);q=f.crack*.88;R=mix(R,.23,q);G=mix(G,.185,q);B=mix(B,.135,q);q=f.fiber*.48;R=mix(R,.99,q);G=mix(G,.95,q);B=mix(B,.86,q);
      let dh=(field(d+.001,aa,owN,owBroad,owTorn,pl,owF,w89).h-field(d-.001,aa,owN,owBroad,owTorn,pl,owF,w89).h)/.002,gu=dh*(d1[edge]-d0[edge])/l1,gv=Math.abs(e2b)>1e-6?(dh*(d2[edge]-d0[edge])-gu*e2t)/e2b:0;tx-=clamp(gu,-.75,.75);ty-=clamp(gv,-.75,.75);
    }
    let id=((gy+y)*size+gx+x)*4,ln=Math.hypot(tx,ty,nz)||1;ci.data[id]=encoded(R);ci.data[id+1]=encoded(G);ci.data[id+2]=encoded(B);ni.data[id]=127.5+127.5*tx/ln;ni.data[id+1]=127.5+127.5*ty/ln;ni.data[id+2]=127.5+127.5*nz/ln;
   }
   // browser stays responsive during a large sketch bake
   if(k%144===143)await new Promise(r=>setTimeout(r,0));
  }
  geo.setAttribute('uv',new THREE.BufferAttribute(out,2));geo.deleteAttribute('_origamiWear');restoration.push([mesh,original,mesh.material,geo]);
 }
 cc.putImageData(ci,0,0);nc.putImageData(ni,0,0);
 const map=new THREE.CanvasTexture(color),bump=new THREE.CanvasTexture(normal);map.colorSpace=THREE.SRGBColorSpace;map.userData.mimeType='image/jpeg';map.anisotropy=4;bump.colorSpace=THREE.NoColorSpace;bump.anisotropy=4;
 atlasMaterial=new THREE.MeshStandardMaterial({map,normalMap:bump,normalScale:new THREE.Vector2(1,1),vertexColors:true,color:0xffffff,roughness:stock.material.roughness,metalness:0,side:THREE.DoubleSide});atlasMaterial.name='Paper / baked fold wear';
 for(const [mesh,,,geo] of restoration){mesh.geometry=geo;mesh.material=atlasMaterial}
 return ()=>{for(const [mesh,g,m,geo] of restoration){mesh.geometry=g;mesh.material=m;geo.dispose()}map.dispose();bump.dispose();atlasMaterial.dispose()};
 }catch(e){for(const [mesh,g,m,geo] of restoration){mesh.geometry=g;mesh.material=m;geo.dispose()}atlasMaterial?.dispose();throw e}
}
