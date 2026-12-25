const assert=require('assert'),{m14kCross,m14kArea,m14kSplit,m14kSubtract,m14kSegmentDistance}=require('./cut-road.js');
let seed=0x1234abcd,rand=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};
let n=0,maxAreaError=0,intersections=0,untouched=0,minArea=Infinity,maxAttr=0;
function v(x,z,id=-1){return[x,.03+.011*x-.004*z,z,.1,.9,.2,1+.02*x,2+.017*z,.3+.001*x,id];}
function test(poly,q){let r=m14kSubtract(poly,q),all=[...r.outside,...(r.inside.length?[r.inside]:[])],area=Math.abs(m14kArea(poly)),sum=all.reduce((s,p)=>s+Math.abs(m14kArea(p)),0),error=Math.abs(sum-area);assert(error<1e-7);maxAreaError=Math.max(maxAreaError,error);if(r.inside.length)intersections++;else untouched++;let sign=Math.sign(m14kArea(q));
 for(let p of all){assert(p.length>=3);minArea=Math.min(minArea,Math.abs(m14kArea(p)));for(let a of p){let b=v(a[0],a[2]);for(let k=1;k<=8;k++){let e=Math.abs(a[k]-b[k]);maxAttr=Math.max(maxAttr,e);assert(e<1e-9);}n+=8;}}
 for(let p of r.outside){let m=p.reduce((a,b)=>a.map((x,i)=>x+b[i]/p.length),Array(p[0].length).fill(0));assert(q.some((a,i)=>m14kCross(a,q[(i+1)%4],m)*sign<1e-8));n++}
 if(r.inside.length)for(let a of r.inside){assert(q.every((b,i)=>m14kCross(b,q[(i+1)%4],a)*sign>=-1e-8));n+=4}
}
for(let i=0;i<18000;i++){let ox=-18+36*rand(),oz=-148+100*rand(),ang=rand()*6.28,rad=.2+2*rand(),p=[v(ox-2*rand(),oz-2*rand(),0),v(ox+2*rand(),oz-.1*rand(),1),v(ox+.3*rand(),oz+2*rand(),2)];let f=(a,b)=>v(ox+a*Math.cos(ang)-b*Math.sin(ang),oz+a*Math.sin(ang)+b*Math.cos(ang));let q=[f(-rad,-.6),f(rad,-.6),f(rad,.6),f(-rad,.6)];if(i%2)q.reverse();test(p,q)}
let negatives=0;for(let f of [()=>m14kSubtract([v(0,0),v(1,0),v(0,1)],[v(0,0),v(0,0),v(0,0),v(0,0)]),()=>m14kSplit([],v(0,0),v(1,0),1),()=>m14kSplit([v(0,0),v(1,0),v(0,1)],v(0,0),v(1,0),0),()=>m14kSplit([v(0,0),v(1,0),v(0,1)],v(NaN,0),v(1,0),1)]){assert.throws(f);negatives++}
assert(m14kSegmentDistance(v(0,0),v(2,0),v(1,0))<1e-10);assert(!Number.isFinite(m14kSegmentDistance(v(0,0),v(2,0),v(3,0))));
console.log(JSON.stringify({variants:18000,checks:n,negatives,intersections,untouched,maxAreaError,maxAttributeInterpolationError:maxAttr,minArea}));
