// Source-derived Tailfin MIT material recipe; deterministic PCG64 and field evaluation.
// See upstream LICENSE. No source image is read at runtime.
const M=47026247687942121848144207491837523525n,M128=(1n<<128n)-1n,M64=(1n<<64n)-1n,R53=1/9007199254740992;
class RNG {constructor(p){this.s=BigInt(p[0]);this.i=BigInt(p[1])}u(){this.s=(this.s*M+this.i)&M128;const x=((this.s>>64n)^this.s)&M64,r=this.s>>122n;return Number((((x>>r)|(x<<((64n-r)&63n)))&M64)>>11n)*R53}}
const mod=(x,y)=>((x%y)+y)%y,clamp=x=>Math.max(0,Math.min(1,x)),sm=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)},F=Math.fround,pi=Math.PI;
function field(state){const rng=new RNG(state);return {
 noise(sx,sy=sx){const arr=Float32Array.from({length:sx*sy},()=>rng.u()*2-1);
 return (x,y)=>{const a=x*sx,b=y*sy,i=Math.floor(a),j=Math.floor(b),u=sm(0,1,a-i),v=sm(0,1,b-j),i0=mod(i,sx),j0=mod(j,sy),i1=(i0+1)%sx,j1=(j0+1)%sy;return (arr[j0*sx+i0]*(1-u)+arr[j0*sx+i1]*u)*(1-v)+(arr[j1*sx+i0]*(1-u)+arr[j1*sx+i1]*u)*v}},
 cells(n,m,jitter=.67){const lut=Float32Array.from({length:m*n*3},()=>rng.u()-.5);return (u,v)=>{const x=u*n,y=v*m,i=Math.floor(x),j=Math.floor(y);let nearest=4,next=4,pigment=0;
 for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){let a=i+di,b=j+dj,off=(mod(b,m)*n+mod(a,n))*3,ax=x-a-.5-jitter*lut[off]-mod(b,2)*.34,by=y-b-.5-jitter*lut[off+1],d=ax*ax+by*by;if(d<nearest)pigment=lut[off+2];next=Math.min(next,Math.max(d,nearest));nearest=Math.min(nearest,d)}
 return [Math.sqrt(nearest),Math.sqrt(next),pigment]}}
}}
function pebble(state){const f=field(state),g=f.noise(364),gr=f.noise(132),f1=f.noise(46),f2=f.noise(112),n8=f.noise(8,7),n8b=f.noise(8,7),n19=f.noise(19),cell=f.cells(22,29,.71),n148=f.noise(148);return (x,y)=>{
 const grit=g(x,y),grain=gr(x,y),foam=f1(x,y)+f2(x,y)*.38,u=x+n8(x,y)*.012+foam*.0015,v=y+n8b(x,y)*.013+n19(x,y)*.004+grain*.00061;
 const [d,o,patch]=cell(u,v),edge=o-d,bead=sm(.008,.18,edge),lip=sm(.253,.092,edge)*bead,ridged=bead*(1.21-.67*d)+lip*.105,weather=.244*foam+.287*grain+.25*grit,pits=sm(.51,.789,weather+.244*patch+.218*n148(x,y)),flake=.193*sm(.656,.277,d)*Math.sin((v+.0023*foam)*pi*148),height=ridged+.4*flake+.189*weather+.08*patch-.159*pits,shade=.564+.372*bead+.244*lip+.199*weather+.387*patch+.218*flake-.241*pits;
 return [shade+.126*patch,shade,shade-.177*patch,height,.704-.127*bead+.161*weather+.082*patch]}}
function keratin(state){const f=field(state),nwear=f.noise(7,11),g1=f.noise(85,11),g2=f.noise(176,64),np=f.noise(241),n6=f.noise(6,3),n81=f.noise(81,13);return (s,t)=>{
const wear=nwear(s,t),grain=g1(s,t)+g2(s,t)*.46,pores=np(s,t),x=s+.019*n6(s,t)+.0021*grain,y=t+.016*wear,ridge=Math.sin(pi*2*(x*96+y*6+wear*.47)),crack=sm(.671,.826,n81(x,y)+grain*.186),buff=grain*.249+pores*.216+wear*.321+ridge*.089,coat=.866+.337*buff-.36*crack;
return [coat,coat,coat,.23*buff-.226*crack+.041*ridge,.548+.163*buff+.174*crack]}}
function armor(state){const f=field(state),m1=f.noise(7,9),m2=f.noise(21,39),fi=f.noise(117,51),f2=f.noise(327),n8=f.noise(8,11),n17=f.noise(17,12),cell=f.cells(33,24,.875),st=f.noise(159,17),sc=f.noise(131,22);return(x,y)=>{
const marble=m1(x,y)+m2(x,y)*.37,fine=fi(x,y)+.24*f2(x,y),u=x+.015*n8(x,y)+.0018*fine,v=y+.008*n17(x,y),[d,e,patch]=cell(u,v),seams=sm(.145,.012,e-d),ridge=sm(.086,.19,e-d)*sm(.49,.26,e-d),ring=Math.cos((d+.04*fine)*pi*4),stripe=st(u,v),scar=sm(.716,.937,sc(u,v)+.251*fine),rough=.581+.149*seams+.062*fine-.113*scar+.124*patch+.108*marble,relief=.171*d-.273*seams+.084*ridge+.073*stripe+.038*fine+.043*ring-.167*scar,shade=.808+.167*marble+.127*stripe+.103*fine+.18*patch-.194*seams+.22*scar+.086*ring;
return [shade+.214*scar+.138*patch,shade,shade-.147*patch-.105*scar,relief,rough]}}
function trace(img,size,ax,ay,bx,by,radius,weight){const pad=radius+1.5,x0=Math.max(0,Math.trunc(Math.min(ax,bx)-pad)),x1=Math.min(size,Math.trunc(Math.max(ax,bx)+pad)+1),y0=Math.max(0,Math.trunc(Math.min(ay,by)-pad)),y1=Math.min(size,Math.trunc(Math.max(ay,by)+pad)+1),dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy+1e-5;
for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const u=clamp(((x-ax)*dx+(y-ay)*dy)/l),d=Math.hypot(x-ax-dx*u,y-ay-dy*u),i=y*size+x;img[i]=Math.max(img[i],weight*sm(radius+.72,Math.max(0,radius-.86),d))}}
function wingPanel(state,veins,healed,size){const f=field(state),b=f.noise(6,5),h=f.noise(18,24),mi=f.noise(36,37),gr=f.noise(238,189),po=f.noise(392,432),d1=f.noise(5,6),d2=f.noise(17,13),d3=f.noise(6,4),d4=f.noise(25,13),a1=f.noise(247,21),a2=f.noise(467,61),r1=f.noise(37,6),r2=f.noise(79,9),crossN=f.noise(28,118),mus=f.noise(16,8);
return(s,t,i,j)=>{
const big=b(s,t),haze=h(s,t),middles=mi(s,t),grain=gr(s,t),pores=po(s,t),drift=.031*d1(s,t)+.0046*d2(s,t)+.0015*middles+.0006*grain,x=s+drift+.051*Math.sin(t*7+3*s)*Math.sin(pi*s),y=t+.023*d3(s,t)+.003*d4(s,t),axial=a1(x,y)+.43*a2(x,y),ribs=r1(x,y)+.41*r2(x,y),cross=crossN(x,y),muscle=mus(x,y),lines=Math.cos((63*x+1.67*t+muscle*.8)*pi*2),tissue=big*.203+haze*.162+middles*.106+pores*.091+grain*.086,pigment=.79+tissue+.071*ribs+.062*axial+.047*muscle,vein=veins[j*size+i],scar=healed[j*size+i],halo=(veins[mod(j+2,size)*size+i]+veins[mod(j-2,size)*size+i]+veins[j*size+mod(i+2,size)]+veins[j*size+mod(i-2,size)])*.25,blood=.71*vein+.29*halo,mottled=sm(.57,.93,.42*big+.73*haze+.32*middles+.27*grain);
return [pigment+.043-.414*blood+.137*scar-.22*mottled,pigment-.078+.076*big+.06*haze-.504*blood+.183*scar-.179*mottled,pigment-.132+.062*grain-.367*blood+.194*scar-.136*mottled,.149*vein+.086*halo+.122*ribs+.054*muscle+.034*axial+.019*cross+.009*lines+.014*grain+.012*pores-.091*scar,.675+.072*grain+.11*muscle-.104*blood-.111*scar+.053*middles]}}
const pixel=x=>Math.round(clamp(x)*255);
function alloc(size){return {size,albedo:new Uint8Array(size*size*4),normal:new Uint8Array(size*size*4),rough:new Uint8Array(size*size*4),height:new Float32Array(size*size)}}
function fill(dst,fn,size,offX=0,offY=0){for(let y=0;y<size;y++)for(let x=0;x<size;x++){const [r,g,b,h,w]=fn(x/size,y/size,x,y),p=(y+offY)*dst.size+x+offX,j=((dst.size-1-(y+offY))*dst.size+x+offX)*4;dst.albedo[j]=pixel(r);dst.albedo[j+1]=pixel(g);dst.albedo[j+2]=pixel(b);dst.albedo[j+3]=255;dst.height[p]=h;dst.rough[j]=255;dst.rough[j+1]=pixel(w);dst.rough[j+2]=255;dst.rough[j+3]=255}}
function normals(dst,strength){const size=dst.size,h=dst.height;for(let y=0;y<size;y++)for(let x=0;x<size;x++){const red=(h[y*size+mod(x-1,size)]-h[y*size+mod(x+1,size)])*strength,green=(h[mod(y-1,size)*size+x]-h[mod(y+1,size)*size+x])*strength,d=Math.hypot(red,green,1),j=((size-1-y)*size+x)*4;dst.normal[j]=pixel(red/d*.5+.5);dst.normal[j+1]=pixel(green/d*.5+.5);dst.normal[j+2]=pixel(1/d*.5+.5);dst.normal[j+3]=255}delete dst.height}
export function generateMaterial(index,recipes,segments){
 let mat; if(index===0){mat=alloc(768);fill(mat,pebble(recipes.initial['284']),768);normals(mat,.938)}
 else if(index===1){mat=alloc(512);fill(mat,keratin(recipes.initial['74']),512);normals(mat,1.06)}
 else if(index===2){mat=alloc(768);fill(mat,armor(recipes.initial['1984']),768);normals(mat,1.327)}
 else if(index===3){const size=896,dt=new DataView(segments.buffer,segments.byteOffset,segments.length);let off=0;mat=alloc(size*2);
  for(let pi=0;pi<4;pi++){const spec=recipes.panels[pi],veins=new Float32Array(size*size),scars=new Float32Array(size*size);for(let i=0;i<spec.segments;i++){let idx=dt.getUint8(off++),a=[];for(let j=0;j<6;j++){a.push(dt.getInt16(off,true)/(j<4?16:j===4?1024:32767));off+=2}trace(idx===0?veins:scars,size,...a)}
   fill(mat,wingPanel(spec.state,veins,scars,size),size,(pi%2)*size,Math.floor(pi/2)*size);
  }if(off!==segments.length)throw Error('segment count');normals(mat,1.16)}
 else throw Error('unknown material '+index);return mat;
}
