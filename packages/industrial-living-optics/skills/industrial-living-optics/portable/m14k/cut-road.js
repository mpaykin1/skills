// Original exact 2-D convex polygon split on actual road strip. Interpolate all source attributes.
const m14kCross=(a,b,p)=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]);
const m14kArea=poly=>poly.reduce((s,a,i)=>{let b=poly[(i+1)%poly.length];return s+a[0]*b[2]-b[0]*a[2]},0)*.5;
function m14kClean(poly){let out=[];for(let p of poly){let q=out[out.length-1];if(!q||Math.hypot(p[0]-q[0],p[2]-q[2])>1e-8)out.push(p);}if(out.length>1&&Math.hypot(out[0][0]-out.at(-1)[0],out[0][2]-out.at(-1)[2])<=1e-8)out.pop();return out.length>=3&&Math.abs(m14kArea(out))>1e-10?out:[];}
function m14kSplit(poly,a,b,sign){
 if(!Array.isArray(poly)||poly.length<3||![...a,...b,sign].every(Number.isFinite)||![-1,1].includes(sign))throw Error('invalid split');
 let inside=[],outside=[];for(let i=0;i<poly.length;i++){let u=poly[i],v=poly[(i+1)%poly.length],d=m14kCross(a,b,u)*sign,e=m14kCross(a,b,v)*sign,ui=d>=-1e-10,vi=e>=-1e-10;
 if(ui)inside.push(u);else outside.push(u);
 if(ui!==vi){let f=d/(d-e),w=u.map((n,k)=>n+(v[k]-n)*Math.max(0,Math.min(1,f)));w[w.length-1]=-1;inside.push(w);outside.push(w);}}
 return[m14kClean(inside),m14kClean(outside)];
}
function m14kSubtract(poly,quad){
 let ar=m14kArea(quad),sign=Math.sign(ar),parts=[],p=poly;if(!sign||quad.length!==4)throw Error('invalid road quad');
 for(let j=0;j<4;j++){if(!p.length)break;let [inside,outside]=m14kSplit(p,quad[j],quad[(j+1)%4],sign);if(outside.length)parts.push(outside);p=inside;}
 return{outside:parts,inside:p};
}
function m14kSegmentDistance(a,b,p){let x=b[0]-a[0],z=b[2]-a[2],q=((p[0]-a[0])*x+(p[2]-a[2])*z)/(x*x+z*z||1);if(q<-.000001||q>1.000001)return Infinity;return Math.abs(m14kCross(a,b,p))/Math.hypot(x,z);}
if(typeof module!=='undefined'&&module.exports)module.exports={m14kCross,m14kArea,m14kSplit,m14kSubtract,m14kSegmentDistance};
