// Original procedural material grammar, based on general observed wear in owner's videos.
// No frame sampling, embedded photography, or external models. Coordinates are local metres.
export const families=['brick','deep-plaster','flaking-plaster','pavement','rust-pipe','painted-steel','bark','aged-grille'];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, fract=x=>x-Math.floor(x), smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function hash(x,y,s){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1442695041);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295}
function noise(x,y,s){let i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);return mix(mix(hash(i,j,s),hash(i+1,j,s),u),mix(hash(i,j+1,s),hash(i+1,j+1,s),u),v)}
function fb(x,y,s){return noise(x,y,s)*.53+noise(x*2.13,y*2.13,s+11)*.28+noise(x*4.87,y*4.87,s+27)*.13+noise(x*11,y*11,s+43)*.06}
function cells(x,y,s){let i=Math.floor(x),j=Math.floor(y),a=100,b=100,k=0;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){let xx=i+dx,yy=j+dy,d=Math.hypot(xx+.12+.76*hash(xx,yy,s)-x,yy+.12+.76*hash(xx,yy,s+87)-y);if(d<a){b=a;a=d;k=hash(xx,yy,s+19)}else if(d<b)b=d}return [b-a,k]}
const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
export function sample(kind,x,y,s=123){
 if(!families.includes(kind))throw Error('unknown material '+kind);
 const n=fb(x*4,y*4,s), m=fb(x*17,y*17,s+7), grain=noise(x*220,y*220,s+123), grit=Math.pow(noise(x*91,y*91,s+41),3), broad=fb(x*1.4,y*1.4,s+193);
 const warp=(n-.5)*.032, wx=x+warp,wy=y+(m-.5)*.017;
 let c,h,r=.85,metal=0;
 if(kind==='brick'){
   const row=Math.floor(wy/.115), shift=(row%2)*.18+(hash(row,0,s)-.5)*.054;
   const xx=(wx+shift)/.36, col=Math.floor(xx), u=fract(xx)*.36, v=fract(wy/.115)*.115;
   const edge=Math.min(u,.36-u,v,.115-v), chip=(fb(x*45,y*45,s+3)-.5)*.015, body=smooth((edge+chip-.009)/.021), tone=hash(col,row,s+8);
   const stone=blend([145,121,106],[197,155,126],tone), mortar=blend([78,85,81],[139,141,131],m);
   c=blend(mortar,blend(stone,[158,157,143],clamp((n-.35)*2)),body);
   h=-.021+body*.037+(m-.5)*.009+grit*.003;
   r=.88;
 }else if(kind==='deep-plaster'||kind==='flaking-plaster'){
   const deep=kind==='deep-plaster';
   const [edge,cell]=cells((wx+(fb(x*11,y*11,s+99)-.5)*.12)*(deep?2.4:4.1),(wy+(fb(x*13,y*10,s+81)-.5)*.09)*(deep?2.4:4.1),s+12);
   const erosion=deep?Math.hypot((x-.07)*1.53,(y+.04)*.92) + (n-.5)*.45 : n+(m-.5)*.15;
   const exposed=deep?smooth((.29-erosion)/.025):smooth((.48-erosion)/.055);
   const crack=(1-smooth((edge-.008)/.019))*smooth((fb(x*3.1,y*3.1,s+74)-.43)/.18), peel=smooth((exposed-.10)/.18)-smooth((exposed-.80)/.17);
   const top=blend([173,165,148],[211,203,186],n);
   const sub=blend([83,80,77],[152,144,130],m);
   const salt=clamp((fb(x*35,y*31,s+42)-.56)*5)*exposed;
   c=blend(blend(top,sub,exposed),[203,207,193],salt);
   c=blend(c,[77,74,70],crack*(deep?.44:.58)*(1-exposed*.65));
   h=(deep?.026:.017)*(1-exposed)-crack*.007+(n-.5)*.010+grit*.002+peel*.009+(m-.5)*.006; r=.91;
 }else if(kind==='pavement'){
   const [d,cell]=cells((wx+(fb(x*10,y*10,s+93)-.5)*.19)*3.6,(wy+(fb(x*12,y*7,s+101)-.5)*.16)*3.0,s+95), fiss=(1-smooth((d-.009)/.025))*smooth((fb(x*3,y*3,s+3)-.29)/.24), slab=blend([104,108,109],[143,139,130],cell);
   const exposed=smooth((m-.49)/.19);c=blend(slab,[177,169,151],exposed*.65);c=blend(c,[52,48,41],fiss*.66); 
   h=cell*.010-fiss*.014+(n-.5)*.012+(m-.5)*.007+grit*.002; r=.89;
 }else if(kind==='rust-pipe'||kind==='painted-steel'||kind==='aged-grille'){
   const pipe=kind==='rust-pipe', grille=kind==='aged-grille';
   const runoff=fb(x*31,y*2.0,s+44), pits=fb(x*67,y*57,s+83), patch=fb(x*4.2,y*5.2,s+29);
   const oxide=clamp((patch-.46)*4+(runoff-.47)*1.65+(pipe?.24:grille?-.48:-.13));
   const flake=smooth((oxide-.37)/.22), rim=1-clamp(Math.abs(oxide-.45)*10);
   const base=pipe?[119,102,91]:grille?[99,104,104]:blend([171,174,162],[210,205,186],n);
   const rust=blend([82,54,43],[148,94,66],clamp(.16+pits*.64+runoff*.22));
   c=blend(base,rust,flake);c=blend(c,[60,39,30],rim*.36);
   if(grille)c=blend(c,[144,146,140],clamp((m-.57)*2));
   h=-flake*.006+rim*.004+(pits-.5)*.007+grit*.0015; r=mix(grille?.72:.78,.94,flake);metal=mix(grille?.42:.20,.02,flake);
 }else{
   // Anisotropic fibre ridges, split bark along longitudinal axis, knots warped by coarse fields.
   const u=x+Math.sin(y*5+s)*.008+(fb(x*9,y*2,s)-.5)*.05;
   const longitudinal=fb(u*42,y*2.3,s+59), furrow=1-smooth((longitudinal-.21)/.26);
   const fibre=noise(u*155,y*5.3,s+83); c=blend([66,39,28],[163,109,77],clamp(longitudinal*.87+fibre*.23));
   c=blend(c,[185,151,116],clamp((n-.54)*2.9)); h=.022*longitudinal-.012*furrow+(fibre-.5)*.004+(m-.5)*.006;r=.91;
 }
 c=c.map(v=>clamp(v+(grain-.5)*16+(m-.5)*19+(broad-.5)*13,0,255));
 return {c,h,r,metal};
}
export function bakeMaps(T,kind,seed=123,size=512,extent=1.25){
 const N=size*size, color=new Uint8Array(N*4), rough=new Uint8Array(N*4), normal=new Uint8Array(N*4), height=new Float32Array(N);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){let k=j*size+i,q=sample(kind,(i/(size-1)-.5)*extent,(j/(size-1)-.5)*extent,seed); height[k]=q.h;color.set([...q.c.map(Math.round),255],k*4);rough.set([255,Math.round(q.r*255),Math.round(q.metal*255),255],k*4)}
 const step=extent/(size-1);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){let k=j*size+i,dx=(height[j*size+Math.min(size-1,i+1)]-height[j*size+Math.max(0,i-1)])/(2*step),dy=(height[Math.min(size-1,j+1)*size+i]-height[Math.max(0,j-1)*size+i])/(2*step),f=1/Math.hypot(dx,dy,1);normal.set([Math.round((-.5*dx*f+.5)*255),Math.round((-.5*dy*f+.5)*255),Math.round((.5*f+.5)*255),255],k*4)}
 function tex(arr,srgb=false){let t=new T.DataTexture(arr,size,size,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
 const rm=tex(rough);
 return {material:new T.MeshStandardMaterial({map:tex(color,true),normalMap:tex(normal),normalScale:new T.Vector2(.48,.48),roughness:1,roughnessMap:rm,metalness:1,metalnessMap:rm,side:T.DoubleSide}),height,color,normal,rough,extent};
}
export function relief(T,kind,seed=123,resolution=144,extent=1.25){
 const g=new T.PlaneGeometry(extent,extent,resolution,resolution),a=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<a.count;i++){const x=(uv.getX(i)-.5)*extent,y=(uv.getY(i)-.5)*extent;a.setZ(i,sample(kind,x,y,seed).h)}
 g.computeVertexNormals();g.computeBoundingBox();return g;
}
export function cylindricalRelief(T,kind,seed=123,radius=.145,length=1.25,radial=96,vertical=96){
 const g=new T.CylinderGeometry(radius,radius,length,radial,vertical,false),p=g.attributes.position,uv=g.attributes.uv;
 // Only cylinder side; cap stays closed; displace taper to zero near caps for shared seam positions.
 const count=(radial+1)*(vertical+1);
 for(let i=0;i<count;i++){let u=uv.getX(i),v=uv.getY(i),a=u*2*Math.PI,fade=smooth(Math.min(v,1-v)*20),x=Math.sin(a)*radius,y=Math.cos(a)*radius,z=(v-.5)*length;
 let q=sample(kind,x+y*.35,z,seed),rr=radius+q.h*fade*.48;p.setXYZ(i,p.getX(i)*rr/radius,p.getY(i),p.getZ(i)*rr/radius)}
 g.computeVertexNormals();g.computeBoundingBox();return g;
}
