// P12: localized worn non-slip steel flooring, real metric UV, immutable geometry.
// Targets only the three existing P5 floor semantics at creation, before batching.
const TX12_NAMES=new Set(['Решетчатая планка настила','Сплошной дальний уровень настила','Монтажная площадка у галереи']);
const TX12_PERIOD=1.44,TX12_SEED=121247;
function tx12Tread(u,v,seed=TX12_SEED){
 if(![u,v,seed].every(Number.isFinite))throw Error('invalid deck sample');
 // Alternating raised lentils laid out in a manufactured anti-slip pattern.
 // Periodic integer lattice; soft rounded ends, chipped ridges and local abrasion.
 let x=u*12,y=v*12,i=Math.floor(x),j=Math.floor(y),a=x-i-.5,b=y-j-.5,wrap=k=>((k%12)+12)%12,k=(wrap(i)+wrap(j))%2?1:-1;
 let s=(a+k*b)*Math.SQRT1_2,t=(a-k*b)*Math.SQRT1_2;
 let d=Math.hypot(Math.max(0,Math.abs(s)-.22),t)/.105,edge=tx10Clamp((1-d)*5);
 edge=edge*edge*(3-2*edge);
 let chip=tx10Clamp((tx10Noise(u,v,91,91,seed+61)-.67)*3.4),wear=tx10Clamp((tx10Noise(u+.16,v+.31,7,7,seed+13)-.39)*2.9),worn=wear*edge;
 let rib=edge*(1-chip*.72)*(1-wear*.28),P={metal:[113,125,133],oxide:[123,67,38],secondary:[63,59,55],rough:[.33,.94],rust:.54,streak:.16};
 let q=tx10Sample(P,u,v,seed),rust=tx10Clamp(q.rust*(1-worn*.8)),polished=tx10Clamp(.22*edge+.73*worn),contrast=(1-rust)*polished;
 let mottling=tx10Noise(u+.33,v+.18,13,13,seed+182),oxideTone=tx10Noise(u,v,5,5,seed+96);let c=P.metal.map((m,j)=>tx10Clamp(q.c[j]*(.9+.16*mottling)*(1-polished*.64)+m*polished*.64+contrast*42+rib*(13+wear*29)+rust*(oxideTone-.5)*[31,24,14][j],0,255));
 let rough=tx10Clamp(q.rough*(1-polished*.65)+.18*polished,.12,.98),metal=tx10Clamp(q.metal+(1-q.metal)*polished*.85,.07,.96),height=tx10Clamp(q.height-19*worn+rib*85,0,255);
 return {c,rough,metal,height,rib,wear,polished,rust};
}
const TX12={pieces:0,triBefore:0,triAfter:0,materialSets:0,textures:0,byName:{},records:[],stats:null};let tx12Material=null;
function tx12Mat(original){
 if(tx12Material)return tx12Material;
 let N=256,cv=Array.from({length:3},()=>{let c=document.createElement('canvas');c.width=c.height=N;return c;}),ct=cv.map(c=>c.getContext('2d')),im=ct.map(c=>c.createImageData(N,N)),stats={N,period:TX12_PERIOD,ribs:0,polished:0,rust:0,roughMin:1,roughMax:0,metalMin:1,metalMax:0};
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let q=tx12Tread((x+.5)/N,(y+.5)/N),i=(y*N+x)*4;im[0].data.set([...q.c,255],i);im[1].data.set([0,q.rough*255,q.metal*255,255],i);im[2].data.set([q.height,q.height,q.height,255],i);if(q.rib>.35)stats.ribs++;if(q.polished>.35)stats.polished++;if(q.rust>.6)stats.rust++;stats.roughMin=Math.min(stats.roughMin,q.rough);stats.roughMax=Math.max(stats.roughMax,q.rough);stats.metalMin=Math.min(stats.metalMin,q.metal);stats.metalMax=Math.max(stats.metalMax,q.metal);}
 let maps=cv.map((c,i)=>{ct[i].putImageData(im[i],0,0);let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1,1);t.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());if(i===0)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;});
 let m=original.clone();m.onBeforeCompile=original.onBeforeCompile;m.customProgramCacheKey=original.customProgramCacheKey.bind(original);m.map=maps[0];m.roughnessMap=m.metalnessMap=maps[1];m.bumpMap=maps[2];m.bumpScale=.0045;m.needsUpdate=true;m.userData.tx12Deck={period:TX12_PERIOD,N,kind:'wornLentilSteel'};tx12Material=m;TX12.materialSets=1;TX12.textures=3;TX12.stats=stats;return m;
}
function tx12Offset(x,y,z,name){let seed=tx10KindSeed(name);return [tx10Hash(Math.round(x*563+y*19),Math.round(z*213),seed),tx10Hash(Math.round(x*97),Math.round(y*233+z*317),seed+37)];}
function tx12Apply(o,m,name){
 let src=o.geometry;if(src!==deBoxGeo||src.attributes.position.count!==24||src.index.count!==36)throw Error('unexpected deck geometry');
 let g=src.clone(),p=g.attributes.position,norm=g.attributes.normal,uv=g.attributes.uv,scale=o.scale.toArray(),q=o.position,offset=tx12Offset(q.x,q.y,q.z,name);
 for(let i=0;i<p.count;i++)uv.setXY(i,...tx10UV([p.getX(i),p.getY(i),p.getZ(i)],[norm.getX(i),norm.getY(i),norm.getZ(i)],scale,TX12_PERIOD,offset));
 uv.needsUpdate=true;o.geometry=g;o.material=tx12Mat(m);TX12.pieces++;TX12.triBefore+=src.index.count/3;TX12.triAfter+=g.index.count/3;TX12.byName[name]=(TX12.byName[name]||0)+1;TX12.records.push({name,scale,position:q.toArray(),offset});
 return o;
}
if(!window.__mapDonorOnly&&typeof W!=='undefined'&&window.__world){let previous=colBox;colBox=function(p,m,x,y,z,a,b,c,n){let o=previous(p,m,x,y,z,a,b,c,n);return TX12_NAMES.has(n)&&o?tx12Apply(o,m,n):o;};}
window.__industrialDeck={state:()=>({...TX12}),sample:tx12Tread,offset:tx12Offset,period:TX12_PERIOD};
