// Original small glTF/GLB skin reader for authorized camera-space hand assets.
// No DOM, renderer, network, audio or third-party code. Fail closed on unsupported formats.
const LIMIT=64, MAX=64*1024*1024;
const component={5120:[Int8Array,1,127],5121:[Uint8Array,1,255],5122:[Int16Array,2,32767],5123:[Uint16Array,2,65535],5125:[Uint32Array,4,4294967295],5126:[Float32Array,4,1]};
const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
function check(x,m){if(!x)throw Error('HAND_GLB: '+m);}
function integer(v,m){check(Number.isSafeInteger(v)&&v>=0,m);return v;}
const I=()=>new Float64Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
export function mul(a,b){const o=new Float64Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[4*c+r]+=a[4*k+r]*b[4*c+k];return o;}
function norm(q){let d=Math.hypot(...q);check(Number.isFinite(d)&&d>1e-12,'invalid quaternion');return Array.from(q,x=>x/d);}
export function slerp(a,b,u){a=norm(a);b=norm(b);let d=a.reduce((s,x,k)=>s+x*b[k],0);if(d<0){b=b.map(x=>-x);d=-d;}if(d>.9995)return norm(a.map((x,k)=>x*(1-u)+b[k]*u));let t=Math.acos(Math.max(-1,Math.min(1,d))),sn=Math.sin(t);return a.map((x,k)=>(x*Math.sin((1-u)*t)+b[k]*Math.sin(u*t))/sn);}
function trs(n){if(n.matrix){check(n.matrix.length===16&&n.matrix.every(Number.isFinite),'node matrix');return new Float64Array(n.matrix);}
 const p=n.translation||[0,0,0],sc=n.scale||[1,1,1],q=norm(n.rotation||[0,0,0,1]);check(p.length===3&&sc.length===3&&p.every(Number.isFinite)&&sc.every(x=>Number.isFinite(x)&&Math.abs(x)>1e-10),'node TRS');
 const [x,y,z,w]=q,a=I();a[0]=(1-2*(y*y+z*z))*sc[0];a[1]=2*(x*y+z*w)*sc[0];a[2]=2*(x*z-y*w)*sc[0];a[4]=2*(x*y-z*w)*sc[1];a[5]=(1-2*(x*x+z*z))*sc[1];a[6]=2*(y*z+x*w)*sc[1];a[8]=2*(x*z+y*w)*sc[2];a[9]=2*(y*z-x*w)*sc[2];a[10]=(1-2*(x*x+y*y))*sc[2];a.set(p,12);return a;}
function readScalar(dv,type,p){switch(type){case 5120:return dv.getInt8(p);case 5121:return dv.getUint8(p);case 5122:return dv.getInt16(p,true);case 5123:return dv.getUint16(p,true);case 5125:return dv.getUint32(p,true);case 5126:return dv.getFloat32(p,true);default:throw Error('unsupported component');}}
export function parseHandGLB(input){
 const u=input instanceof Uint8Array?input:new Uint8Array(input);check(u.byteLength>=28&&u.byteLength<=MAX,'container size');let d=new DataView(u.buffer,u.byteOffset,u.byteLength);
 check(d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===u.byteLength,'header');
 let j=null,bin=null,pos=12;while(pos<u.byteLength){check(pos+8<=u.byteLength,'truncated chunk');let len=d.getUint32(pos,true),type=d.getUint32(pos+4,true);check(len%4===0&&pos+8+len<=u.byteLength,'chunk bounds');let v=u.subarray(pos+8,pos+8+len);if(type===0x4e4f534a){check(!j,'duplicate JSON');j=JSON.parse(new TextDecoder().decode(v));}else if(type===0x004e4942){check(!bin,'duplicate BIN');bin=v;}else throw Error('HAND_GLB: unknown chunk');pos+=8+len;}
 check(j&&bin&&j.asset?.version==='2.0','required JSON/BIN');
 check((j.buffers||[]).length===1&&!j.buffers[0].uri&&Number.isSafeInteger(j.buffers[0].byteLength)&&j.buffers[0].byteLength>0&&j.buffers[0].byteLength<=bin.byteLength,'only embedded single buffer');
 check([...(j.extensionsRequired||[]),...(j.extensionsUsed||[])].every(x=>['KHR_materials_emissive_strength','KHR_materials_specular','EXT_texture_webp'].includes(x)),'unsupported extension affects appearance');
 const views=j.bufferViews||[],acs=j.accessors||[],nodes=j.nodes||[];check(nodes.length>0&&nodes.length<=8192,'node limit');
 const get=(a,i,m)=>{check(Number.isInteger(i)&&i>=0&&i<a.length,m);return a[i];};
 function view(i){const v=get(views,i,'bufferView');check(v.buffer===0,'external buffer');let s=integer(v.byteOffset||0,'view offset'),n=integer(v.byteLength,'view length');check(s+n<=j.buffers[0].byteLength,'view outside internal buffer');return bin.subarray(s,s+n);}
 const cache=new Map();
 function accessor(i,float=false){const key=i+':'+float;if(cache.has(key))return cache.get(key);const a=get(acs,i,'accessor');check(!a.sparse&&a.bufferView!==undefined,'sparse/missing accessor');const c=component[a.componentType],w=width[a.type];check(c&&w,'accessor type');let n=integer(a.count,'accessor count');check(n>0&&n*w<=MAX/4,'accessor count limit');let v=get(views,a.bufferView,'view index'),buf=view(a.bufferView),stride=v.byteStride||w*c[1],o=integer(a.byteOffset||0,'accessor offset');check(stride>=w*c[1]&&stride%c[1]===0&&o+(n-1)*stride+w*c[1]<=buf.byteLength,'accessor bounds');let dv=new DataView(buf.buffer,buf.byteOffset,buf.byteLength),out=new (float?Float32Array:c[0])(n*w);
 for(let k=0;k<n;k++)for(let l=0;l<w;l++){let x=readScalar(dv,a.componentType,o+k*stride+l*c[1]);if(float&&a.normalized&&a.componentType!==5126)x=Math.max(a.componentType===5120||a.componentType===5122?-1:0,x/c[2]);check(Number.isFinite(x),'nonfinite accessor');out[k*w+l]=x;}
 let result={data:out,count:n,width:w,type:a.componentType,normalized:!!a.normalized};cache.set(key,result);return result;}
 const par=new Int32Array(nodes.length).fill(-1);for(let i=0;i<nodes.length;i++){trs(nodes[i]);for(const c of nodes[i].children||[]){get(nodes,c,'child');check(par[c]===-1&&i!==c,'multiple parent/self loop');par[c]=i;}}
 const visiting=new Uint8Array(nodes.length),order=[];function visit(i){check(visiting[i]!==1,'node cycle');if(visiting[i]===2)return;visiting[i]=1;if(par[i]>=0)visit(par[i]);visiting[i]=2;order.push(i);}for(let i=0;i<nodes.length;i++)visit(i);
 const skins=(j.skins||[]).map(s=>{let ns=s.joints||[];check(ns.length>0&&ns.length<=LIMIT&&new Set(ns).size===ns.length,'bone count');for(let a of ns)get(nodes,a,'joint node');let b=accessor(s.inverseBindMatrices,true);check(b.width===16&&b.count===ns.length,'inverse bind dimensions');return{joints:ns,bind:b.data};});
 const primitives=[];
 for(let ni=0;ni<nodes.length;ni++){const n=nodes[ni];if(n.mesh===undefined)continue;const mesh=get(j.meshes||[],n.mesh,'mesh');const skin=n.skin===undefined?null:get(skins,n.skin,'skin');
 for(const p of mesh.primitives||[]){check((p.mode===undefined||p.mode===4)&&!p.targets&&!p.extensions,'triangles only, no morph/extensions');const attrs=p.attributes||{};const P=accessor(attrs.POSITION,true),N=accessor(attrs.NORMAL,true),UV=accessor(attrs.TEXCOORD_0,true);check(P.width===3&&N.width===3&&UV.width===2&&P.count===N.count&&P.count===UV.count,'position/normal/UV dimensions');let ind=accessor(p.indices);check(ind.width===1&&[5121,5123,5125].includes(ind.type)&&ind.count%3===0,'indices');for(let s of ind.data)check(s<P.count,'index range');
 let J=null,W=null;if(skin){check(attrs.JOINTS_1===undefined&&attrs.WEIGHTS_1===undefined,'more than four influences unsupported');J=accessor(attrs.JOINTS_0);W=accessor(attrs.WEIGHTS_0,true);check([5121,5123].includes(J.type)&&J.width===4&&W.width===4&&J.count===P.count&&W.count===P.count,'4 skin weights');for(let i=0;i<P.count;i++){let z=0;for(let k=0;k<4;k++){let idx=4*i+k;check(J.data[idx]<skin.joints.length&&W.data[idx]>=0,'joint/weight range');z+=W.data[idx];}check(Math.abs(z-1)<1e-4,'unnormalized skin weights');}}
 if(!skin)check(attrs.JOINTS_0===undefined&&attrs.WEIGHTS_0===undefined,'weights without skin');
 let T=null;if(attrs.TANGENT!==undefined){T=accessor(attrs.TANGENT,true);check(T.width===4&&T.count===P.count,'tangent dimensions');for(let i=3;i<T.data.length;i+=4)check(Math.abs(Math.abs(T.data[i])-1)<1e-4,'tangent sign');}primitives.push({node:ni,name:n.name||mesh.name||'mesh',material:p.material??-1,skin:n.skin??-1,P:P.data,N:N.data,UV:UV.data,T:T?.data,I:ind.data,J:J?.data,W:W?.data,count:P.count});}}
 check(primitives.length>0,'no drawable primitives');
 const clips=new Map();
 for(const anim of j.animations||[]){check(anim.name&&!clips.has(anim.name),'clip name');let channels=[],min=Infinity,max=-Infinity,keyset=new Set();for(const c of anim.channels){const q=get(anim.samplers,c.sampler,'sampler'),node=get(nodes,c.target.node,'anim node'),path=c.target.path;check(!node.matrix&&['rotation','translation','scale'].includes(path),'unsupported animated property');let key=c.target.node+':'+path;check(!keyset.has(key),'duplicate animation target');keyset.add(key);
 const time=accessor(q.input,true),val=accessor(q.output,true);check(time.width===1&&val.width===(path==='rotation'?4:3)&&val.count===time.count&&['LINEAR','STEP'].includes(q.interpolation||'LINEAR'),'animation format');
 for(let i=1;i<time.count;i++)check(time.data[i]>time.data[i-1],'nonmonotonic animation time');min=Math.min(min,time.data[0]);max=Math.max(max,time.data[time.count-1]);channels.push({node:c.target.node,path,t:time.data,v:val.data,w:val.width,mode:q.interpolation||'LINEAR'});}
 check(channels.length>0&&max>min,'empty clip');clips.set(anim.name,{channels,min,max});}
 const images=(j.images||[]).map(im=>{check(!im.uri&&['image/png','image/jpeg','image/webp'].includes(im.mimeType),'embedded image');return{bytes:view(im.bufferView),mime:im.mimeType};});
 const textures=(j.textures||[]).map(tex=>{const webp=tex.extensions?.EXT_texture_webp;if(webp){check(j.extensionsUsed?.includes('EXT_texture_webp')&&Number.isInteger(webp.source)&&get(images,webp.source,'webp image').mime==='image/webp','WebP extension');check(tex.source===undefined||Number.isInteger(tex.source)&&get(images,tex.source,'fallback image').mime!=='image/webp','invalid WebP fallback');}const source=webp?webp.source:tex.source;get(images,source,'texture source');if(tex.sampler!==undefined)get(j.samplers||[],tex.sampler,'sampler');return{...tex,source};});
 const materials=(j.materials||[]).map(m=>{check(!m.alphaMode||m.alphaMode==='OPAQUE'||m.alphaMode==='MASK','transparent material unsupported in opaque viewmodel adapter');const p=m.pbrMetallicRoughness||{},spec=m.extensions?.KHR_materials_specular;if(spec){check(spec.specularFactor===undefined||Number.isFinite(spec.specularFactor)&&spec.specularFactor>=0&&spec.specularFactor<=1,'specular factor');check(!spec.specularColorTexture,'textured specular color unsupported');}for(let tex of [p.baseColorTexture,p.metallicRoughnessTexture,m.normalTexture,m.emissiveTexture,m.occlusionTexture,spec?.specularTexture])if(tex){get(textures,tex.index,'material texture');check(!tex.texCoord&&!tex.extensions,'only UV0 and no texture transforms');}return m;});
 for(let p of primitives)check(p.material===-1||Number.isInteger(p.material)&&p.material>=0&&p.material<materials.length,'material index');
 return{j,nodes,order,par,skins,primitives,clips,images,textures,materials};
}
function channel(c,time){let t=c.t,v=c.v,w=c.w;if(time<=t[0])return Array.from(v.subarray(0,w));if(time>=t[t.length-1])return Array.from(v.subarray(v.length-w));let l=0,r=t.length-1;while(r-l>1){let m=(l+r)>>1;if(t[m]<=time)l=m;else r=m;}let a=Array.from(v.subarray(l*w,l*w+w));if(c.mode==='STEP')return a;let b=Array.from(v.subarray(r*w,r*w+w)),f=(time-t[l])/(t[r]-t[l]);return c.path==='rotation'?slerp(a,b,f):a.map((x,k)=>x*(1-f)+b[k]*f);}
export function evaluate(asset,clipName=null,time=0){
 const local=asset.nodes.map(n=>Object.assign({},n));if(clipName!==null){const c=asset.clips.get(clipName);check(c&&Number.isFinite(time),'clip/time');for(const ch of c.channels)local[ch.node][ch.path]=channel(ch,time);}
 const world=[];for(const i of asset.order){const m=trs(local[i]);world[i]=asset.par[i]<0?m:mul(world[asset.par[i]],m);}
 const palettes=asset.skins.map(s=>{let out=new Float32Array(s.joints.length*16);s.joints.forEach((i,k)=>out.set(mul(world[i],s.bind.subarray(k*16,k*16+16)),k*16));return out;});
 return{world,palettes};
}
export function cpuSkin(primitive,pose){let out=new Float32Array(primitive.P.length);const p=primitive.P;if(primitive.skin<0){const m=pose.world[primitive.node];for(let i=0;i<primitive.count;i++)for(let k=0;k<3;k++)out[i*3+k]=m[k]*p[i*3]+m[k+4]*p[i*3+1]+m[k+8]*p[i*3+2]+m[k+12];return out;}
 let palette=pose.palettes[primitive.skin];for(let i=0;i<primitive.count;i++)for(let u=0;u<4;u++){let w=primitive.W[i*4+u],o=primitive.J[i*4+u]*16;if(!w)continue;for(let k=0;k<3;k++)out[i*3+k]+=w*(palette[o+k]*p[i*3]+palette[o+k+4]*p[i*3+1]+palette[o+k+8]*p[i*3+2]+palette[o+k+12]);}return out;
}
// Independent deterministic hand state. Never interpolate directly between distinct untested closed poses.
const ROLES={left:{rewind:'grip',freeze:'pinch'},right:{advance:'grip',accelerate:'pinch'}};
export class HandSlot{
 constructor(asset,side,{grip='Official_Grip_SAFE',pinch='Official_Pinch_SAFE',steps=18}={}){
  check(side in ROLES,'side');check(asset.clips.has(grip)&&asset.clips.has(pinch)&&Number.isInteger(steps)&&steps>0&&steps<=120,'required source-safe pose clips');this.asset=asset;this.side=side;this.clips={grip,pinch};this.steps=steps;this.active=null;this.request=null;this.progress=0;
 }
 action(name,pressed=true){check(name in ROLES[this.side],'action belongs to other hand or unknown');let mode=ROLES[this.side][name];if(pressed){this.request=mode;}else if(this.request===mode)this.request=null;}
 tick(){if(this.active!==this.request&&this.progress>0){this.progress--;if(!this.progress)this.active=null;return;}if(this.active!==this.request)this.active=this.request;if(this.active)this.progress=Math.min(this.steps,this.progress+1);}
 getPose(){if(!this.active||!this.progress)return evaluate(this.asset);let name=this.clips[this.active],c=this.asset.clips.get(name),t=c.min+(c.max-c.min)*.5*this.progress/this.steps;return evaluate(this.asset,name,t);}
 snapshot(){return{side:this.side,active:this.active,request:this.request,progress:this.progress};}
 restore(s){check(s&&s.side===this.side&&[null,'grip','pinch'].includes(s.active)&&[null,'grip','pinch'].includes(s.request)&&Number.isInteger(s.progress)&&s.progress>=0&&s.progress<=this.steps&&(!s.progress||s.active),'invalid slot snapshot');this.active=s.active;this.request=s.request;this.progress=s.progress;}
}
