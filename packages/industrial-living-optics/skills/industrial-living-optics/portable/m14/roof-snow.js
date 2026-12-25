// M14: real low-poly closed wind drift on actual roof support, not flat colored discs.
// All dimensions are meters, UVs are deterministic and seeded.
const m14Clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function m14Hash(x,y=0){let v=Math.sin(x*127.1+y*311.7+19.37)*43758.5453123;return v-Math.floor(v);}
function m14Noise(x,y,period=0){let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);const wrap=x=>period?((x%period)+period)%period:x;return (m14Hash(wrap(a),wrap(b))*(1-u)+m14Hash(wrap(a+1),wrap(b))*u)*(1-v)+(m14Hash(wrap(a),wrap(b+1))*(1-u)+m14Hash(wrap(a+1),wrap(b+1))*u)*v;}
function m14Drift(w,d,seed){
 if(![w,d,seed].every(Number.isFinite)||w<.12||d<.12||w>50||d>50)throw Error('invalid roof drift size');
 const N=24,positions=[],uv=[],indices=[],radii=[],rot=m14Hash(seed,6)*Math.PI*2,phase=m14Hash(seed,9)*Math.PI*2,offsetU=m14Hash(seed,21),offsetV=m14Hash(seed,31),h=Math.min(.15,.065+.038*Math.sqrt(w*d));
 const add=(x,y,z)=>{positions.push(x,y,z);uv.push(.5+x/w+offsetU,.5+z/d+offsetV);};
 // Three identical angular rays: inner crest, irregular upper edge, true contact rim.
 for(let k=0;k<N;k++){let a=k/N*Math.PI*2,r=.73+.115*Math.sin(a*3+rot)+.073*Math.sin(a*5+phase)+.055*(m14Hash(seed,k)-.5);r=m14Clamp(r,.51,.96);radii.push(r);}
 add(0,h*.93,0);
 for(let ring=0;ring<3;ring++)for(let k=0;k<N;k++){let a=k/N*Math.PI*2,r=radii[k]*(ring===0?.57:1),x=w*.5*r*Math.cos(a),z=d*.5*r*Math.sin(a),ridge=.60+.29*Math.cos(a-rot)+.09*Math.sin(3*a+phase),y=ring===0?h*(.45+.56*ridge):ring===1?.007+.016*m14Hash(k,seed+10):0;add(x,y,z);}
 const base=positions.length/3;add(0,0,0);
 for(let k=0;k<N;k++){let j=(k+1)%N,a=1+k,b=1+j,c=1+N+k,d=1+N+j,e=1+2*N+k,f=1+2*N+j;
 // +Y top winding; outward skirt and downward support face.
 indices.push(0,b,a,a,b,c,b,d,c,c,d,e,d,f,e,base,e,f);}
 return{positions,uv,indices,N,h,radii,w,d,seed};
}
function m14RoofAnchor(roofW,roofD,roofH,roofX,roofY,roofZ,slope,cx,cz,w,d){
 if(![roofW,roofD,roofH,roofX,roofY,roofZ,slope,cx,cz,w,d].every(Number.isFinite)||roofW<=0||roofD<=0||roofH<=0||Math.abs(slope)>.35)throw Error('invalid roof support');
 let c=Math.cos(slope),s=Math.sin(slope),lx=(cx-roofX)/c,lz=cz-roofZ,half=roofH*.5;
 w=Math.min(w,2*(roofW*.5-Math.abs(lx)-.035));d=Math.min(d,2*(roofD*.5-Math.abs(lz)-.035));if(w<.12||d<.12)throw Error('roof drift outside support');
 return{x:roofX+lx*c-half*s,y:roofY+lx*s+half*c,z:roofZ+lz,lx,lz,w,d,slope,half};
}
function m14SnowTexels(N=128){
 if(!Number.isInteger(N)||N<16||N>256)throw Error('invalid snow texture resolution');
 let color=new Uint8ClampedArray(N*N*4),height=new Uint8ClampedArray(N*N*4),min=255,max=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++){
 let u=x/N,v=y/N,coarse=m14Noise(u*8,v*8,8),drift=m14Noise(u*20+coarse*.7,v*20,20),grain=m14Noise(u*64,v*64,64),wind=m14Noise(u*12,v*12+drift*.8,12),grit=m14Hash(x,y);let dirt=Math.max(0,(coarse*.6+drift*.4-.62)*1.9),spark=grit>.975?16:0,b=m14Clamp(178+38*coarse+17*grain+12*wind-42*dirt+spark,120,248),p=(y*N+x)*4;
 color.set([b-7*dirt,b+3-2*dirt,b+8,255],p);let h=Math.round(m14Clamp(122+48*drift+40*grain+23*wind-22*dirt,0,255));height.set([h,h,h,255],p);min=Math.min(min,h);max=Math.max(max,h);
 }return{color,height,min,max,N};
}
if(typeof module!=='undefined'&&module.exports)module.exports={m14Drift,m14RoofAnchor,m14SnowTexels};
