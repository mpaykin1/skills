'use strict';
const zlib=require('zlib');
const crcTable=Array.from({length:256},(_,n)=>{let c=n;for(let i=0;i<8;i++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function crc(b){let n=0xffffffff;for(let v of b)n=crcTable[(n^v)&255]^(n>>>8);return (n^0xffffffff)>>>0}
function chunk(type,data){let t=Buffer.from(type),head=Buffer.alloc(8),tail=Buffer.alloc(4);head.writeUInt32BE(data.length,0);t.copy(head,4);tail.writeUInt32BE(crc(Buffer.concat([t,data])));return Buffer.concat([head,data,tail]);}
function png(N,p){let raw=Buffer.alloc(N*(N*3+1));for(let y=0;y<N;y++)Buffer.from(p.subarray(y*N*3,(y+1)*N*3)).copy(raw,y*(N*3+1)+1);let h=Buffer.alloc(13);h.writeUInt32BE(N,0);h.writeUInt32BE(N,4);h[8]=8;h[9]=2;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);}
const fract=x=>x-Math.floor(x),hash=(x,y,s)=>fract(Math.sin(x*127.1+y*311.7+s*71.9)*43758.5453123),smooth=x=>x*x*(3-2*x),lerp=(a,b,t)=>a+(b-a)*t;
function noise(u,v,nx,ny,seed){let X=u*nx,Y=v*ny,x=Math.floor(X),y=Math.floor(Y),a=smooth(fract(X)),b=smooth(fract(Y)),H=(i,j)=>hash((i%nx+nx)%nx,(j%ny+ny)%ny,seed);return lerp(lerp(H(x,y),H(x+1,y),a),lerp(H(x,y+1),H(x+1,y+1),a),b)}
function maps(kind){let N=(kind==='wood'||kind==='stone')?256:128,base=new Uint8Array(N*N*3),normal=new Uint8Array(N*N*3),mr=new Uint8Array(N*N*3),height=new Float32Array(N*N),metal=new Float32Array(N*N),rough=new Float32Array(N*N),clamp=x=>Math.max(0,Math.min(1,x)),B=x=>Math.round(255*clamp(x));
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let u=x/N,v=y/N,i=y*N+x,fine=noise(u,v,83,79,3),coarse=noise(u,v,7,9,5),medium=noise(u,v,24,27,11),r,g,b,H,R,M=0;
  if(kind==='wood'){let warp=(noise(u,v,6,3,10)-.5)*.031,grain=.5+.5*Math.sin((u+warp)*Math.PI*2*25+noise(u,v,13,4,9)*4.1),long=noise(u,v,70,4,4),knots=Math.exp(-Math.pow((noise(u,v,7,5,19)-.47)*18,2))*.20;let a=.70+.20*grain+.13*long-.14*knots; r=a;g=a*.91;b=a*.79;H=.64*grain+.23*long-.14*knots;R=.72+.22*long;}
  else if(kind==='metal'){let rust=Math.max(0,(coarse*.71+medium*.29-.51)*2.4),p=fine*.18; r=.67+p+.28*rust;g=.70+p-.22*rust;b=.73+p-.38*rust;H=fine*.28+rust*.45;R=.42+.47*rust;M=.83-.77*rust;}
  else if(kind==='roof'){let a=.78+.15*medium+.08*fine-.11*Math.pow(coarse,2);r=a;g=a*.99;b=a;H=medium*.30+fine*.27;R=.70+.25*medium;}
  else if(kind==='moss'){let a=.61+.27*coarse+.14*fine;r=a*.84;g=a;b=a*.68;H=coarse*.66+fine*.19;R=.85+.14*fine;}
  else{let stain=Math.max(0,(coarse-.54)*.36),a=.78+.13*medium+.12*fine-stain; r=a;g=a*.985;b=a*.965;H=.44*fine+.31*medium+.09*coarse;R=.80+.18*medium;}
  base[i*3]=B(r);base[i*3+1]=B(g);base[i*3+2]=B(b);height[i]=H;rough[i]=clamp(R);metal[i]=clamp(M);
 }
 const at=(x,y)=>height[((y+N)%N)*N+(x+N)%N];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let i=y*N+x,xx=(at(x-1,y)-at(x+1,y))*.72,yy=(at(x,y+1)-at(x,y-1))*.72,L=Math.hypot(xx,yy,1);normal[i*3]=B(xx/L*.5+.5);normal[i*3+1]=B(yy/L*.5+.5);normal[i*3+2]=B(1/L*.5+.5);mr[i*3]=255;mr[i*3+1]=B(rough[i]);mr[i*3+2]=B(metal[i]);}
 return {N,base:png(N,base),normal:png(N,normal),metalRough:png(N,mr)};
}
module.exports={maps};
