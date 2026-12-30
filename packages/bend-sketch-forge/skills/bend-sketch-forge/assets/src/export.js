// ===== Экспорт: GLB (glTF 2.0) и OBJ. Высоты запекаются видеокартой в RGBA8 (по 16 бит), сетка собирается один раз =====
function bakePatch(p){const G=R.G,gl=R.gl,n=GRID,rt=G.rt(n,n,G.FMT.rgba8,false),out=[];
  for(const mode of[0,1]){G.target(rt);R.P.bake.use().t('uDisp',p.gpu.tgt.t).t('uSdf',p.gpu.sdf.t).f('uMode',mode);G.full();const px=new Uint8Array(n*n*4);gl.readPixels(0,0,n,n,gl.RGBA,gl.UNSIGNED_BYTE,px);out.push(px);}
  rt.free();const un=(a,b)=>(a*256+b)/65535,F=new Float32Array(n*n),B=new Float32Array(n*n),D=new Float32Array(n*n);
  for(let i=0;i<n*n;i++){const a=out[0],s=out[1];F[i]=un(a[i*4],a[i*4+1])*4-2;B[i]=un(a[i*4+2],a[i*4+3])*4-2;D[i]=un(s[i*4],s[i*4+1])*2-1;}return{F,B,D,n};}
function meshOf(p){const{F,B,D,n}=bakePatch(p),cell=1/(n-1),sheet=p.kind==='sheet',pos=[],uv=[],idx=[],fid=new Int32Array(n*n).fill(-1),bid=new Int32Array(n*n).fill(-1);
  const samp=(A,u,v)=>{const x=Math.min(n-1.001,Math.max(0,u*(n-1))),y=Math.min(n-1.001,Math.max(0,v*(n-1))),i=x|0,j=y|0,fx=x-i,fy=y-j,k=j*n+i;return A[k]*(1-fx)*(1-fy)+A[k+1]*fx*(1-fy)+A[k+n]*(1-fx)*fy+A[k+n+1]*fx*fy;};
  const W=(u,v,z)=>{const q=V3.add(p.O,V3.add(V3.mul(p.R,(u-.5)*p.S),V3.add(V3.mul(p.U,(v-.5)*p.S),V3.mul(p.N,z*p.S))));pos.push(q[0],q[1],q[2]);uv.push(u,v);return pos.length/3-1;};
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,s=D[k];if(s>cell*.7)continue;let u=i*cell,v=j*cell;
    if(s>0){const gx=samp(D,u+cell*.5,v)-samp(D,u-cell*.5,v),gy=samp(D,u,v+cell*.5)-samp(D,u,v-cell*.5),l=Math.hypot(gx,gy)||1;u-=gx/l*s;v-=gy/l*s;
      const z=(samp(F,u,v)+samp(B,u,v))/2;fid[k]=bid[k]=W(u,v,z);}
    else{fid[k]=W(u,v,samp(F,u,v));bid[k]=sheet?fid[k]:W(u,v,samp(B,u,v));}}
  for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;if(fid[a]<0||fid[b]<0||fid[c]<0||fid[d]<0)continue;if(D[a]>0&&D[b]>0&&D[c]>0&&D[d]>0)continue;
    idx.push(fid[a],fid[b],fid[d],fid[a],fid[d],fid[c]);if(!sheet)idx.push(bid[a],bid[d],bid[b],bid[a],bid[c],bid[d]);}
  const P=new Float32Array(pos),I=new Uint32Array(idx),Nm=new Float32Array(P.length);
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,e1=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],e2=[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]],nn=V3.cross(e1,e2);for(const q of[a,b,c]){Nm[q]+=nn[0];Nm[q+1]+=nn[1];Nm[q+2]+=nn[2];}}
  for(let q=0;q<Nm.length;q+=3){const l=Math.hypot(Nm[q],Nm[q+1],Nm[q+2])||1;Nm[q]/=l;Nm[q+1]/=l;Nm[q+2]/=l;}return{P,N:Nm,I,color:p.color,sheet,UV:uv};}
function toGLB(){const ms=S.patches.filter(p=>p.gpu).map(meshOf).filter(m=>m.I.length);if(!ms.length)return null;
  const bins=[],views=[],acc=[],prims=[],mats=[];let off=0;const push=(arr,target)=>{const b=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength);bins.push(b);const pad=(4-b.length%4)%4;if(pad)bins.push(new Uint8Array(pad));views.push({buffer:0,byteOffset:off,byteLength:b.length,target});off+=b.length+pad;return views.length-1;};
  ms.forEach((m,i)=>{let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let k=0;k<m.P.length;k+=3)for(let c=0;c<3;c++){mn[c]=Math.min(mn[c],m.P[k+c]);mx[c]=Math.max(mx[c],m.P[k+c]);}
    const vp=push(m.P,34962),vn=push(m.N,34962),vi=push(m.I,34963);acc.push({bufferView:vp,componentType:5126,count:m.P.length/3,type:'VEC3',min:mn,max:mx},{bufferView:vn,componentType:5126,count:m.N.length/3,type:'VEC3'},{bufferView:vi,componentType:5125,count:m.I.length,type:'SCALAR'});
    mats.push({pbrMetallicRoughness:{baseColorFactor:[...m.color,1],metallicFactor:0,roughnessFactor:.7},doubleSided:m.sheet});prims.push({attributes:{POSITION:i*3,NORMAL:i*3+1},indices:i*3+2,material:i});});
  const json={asset:{version:'2.0',generator:'bend-sketch-forge'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:'sketch'}],meshes:[{primitives:prims}],materials:mats,accessors:acc,bufferViews:views,buffers:[{byteLength:off}]};
  let js=new TextEncoder().encode(JSON.stringify(json));const jp=(4-js.length%4)%4;const jb=new Uint8Array(js.length+jp).fill(32);jb.set(js);
  const total=12+8+jb.length+8+off,out=new Uint8Array(total),dv=new DataView(out.buffer);dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);
  dv.setUint32(12,jb.length,true);dv.setUint32(16,0x4E4F534A,true);out.set(jb,20);let o=20+jb.length;dv.setUint32(o,off,true);dv.setUint32(o+4,0x004E4942,true);o+=8;for(const b of bins){out.set(b,o);o+=b.length;}return out.buffer;}
function toOBJ(){const ms=S.patches.filter(p=>p.gpu).map(meshOf);let s='# bend-sketch-forge\n',base=1;ms.forEach((m,i)=>{s+='o patch'+(i+1)+'\n';for(let k=0;k<m.P.length;k+=3)s+='v '+m.P[k].toFixed(5)+' '+m.P[k+1].toFixed(5)+' '+m.P[k+2].toFixed(5)+'\n';
  for(let k=0;k<m.N.length;k+=3)s+='vn '+m.N[k].toFixed(4)+' '+m.N[k+1].toFixed(4)+' '+m.N[k+2].toFixed(4)+'\n';for(let k=0;k<m.I.length;k+=3){const a=m.I[k]+base,b=m.I[k+1]+base,c=m.I[k+2]+base;s+='f '+a+'//'+a+' '+b+'//'+b+' '+c+'//'+c+'\n';}base+=m.P.length/3;});return s;}
function toSTL(){const ms=S.patches.filter(p=>p.gpu).map(meshOf);let n=0;ms.forEach(m=>n+=m.I.length/3);const b=new ArrayBuffer(84+n*50),dv=new DataView(b);dv.setUint32(80,n,true);let o=84;
  for(const m of ms)for(let t=0;t<m.I.length;t+=3){const a=m.I[t]*3,c=m.I[t+1]*3,d=m.I[t+2]*3,P=m.P,nn=V3.norm(V3.cross([P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]],[P[d]-P[a],P[d+1]-P[a+1],P[d+2]-P[a+2]]));
    for(const v of[nn[0],nn[1],nn[2],P[a],P[a+1],P[a+2],P[c],P[c+1],P[c+2],P[d],P[d+1],P[d+2]]){dv.setFloat32(o,v,true);o+=4;}o+=2;}return b;}
// ZIP без сжатия (store): GLB + OBJ одним файлом — площадка разрешает сохранять .zip
const CRC=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[i]=c>>>0;}return t;})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0;}
function zip(files){const parts=[],cen=[];let off=0;for(const f of files){const name=new TextEncoder().encode(f.name),d=f.data instanceof Uint8Array?f.data:new Uint8Array(f.data),c=crc32(d),h=new DataView(new ArrayBuffer(30));
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint32(14,c,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,name.length,true);parts.push(new Uint8Array(h.buffer),name,d);
  const z=new DataView(new ArrayBuffer(46));z.setUint32(0,0x02014b50,true);z.setUint16(4,20,true);z.setUint16(6,20,true);z.setUint32(16,c,true);z.setUint32(20,d.length,true);z.setUint32(24,d.length,true);z.setUint16(28,name.length,true);z.setUint32(42,off,true);cen.push(new Uint8Array(z.buffer),name);off+=30+name.length+d.length;}
  let cs=0;cen.forEach(c=>cs+=c.length);const end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,cs,true);end.setUint32(16,off,true);
  return new Blob([...parts,...cen,new Uint8Array(end.buffer)],{type:'application/zip'});}
async function download(data,name){// внутри claude.ai — через capability downloads; отдельным файлом — обычная ссылка
  const b=data instanceof Blob?data:new Blob([data]);
  if(window.claude&&window.claude.use){let d=null;try{d=await window.claude.use('downloads');}catch(_){}
    if(!d){showSheet('<p>Сохранение файлов в этом окне недоступно. Откройте страницу в браузере или на компьютере.</p>');return;}
    try{await d.save({filename:name,data:b});}catch(e){if(e&&e.code==='host_unavailable')showSheet('<p>Это приложение не умеет сохранять файлы. Откройте страницу в браузере или на компьютере.</p>');}return;}
  const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);}
function saveModel(){const g=toGLB();if(!g)return;download(zip([{name:'bend-sketch.glb',data:g},{name:'bend-sketch.obj',data:new TextEncoder().encode(toOBJ())}]),'bend-sketch.zip');S.glitch=.5;}
function saveSTL(){if(!S.patches.length)return;download(new Blob([toSTL()]),'bend-sketch.stl');S.glitch=.5;}
