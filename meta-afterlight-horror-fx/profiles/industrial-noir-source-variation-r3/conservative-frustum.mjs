// Straight pure CPU AABB-vs-view-projection guard. No geometry reduction or visibility proxy.
export function intersectsFrustum(lo,hi,m){
 if(lo.length!==3||hi.length!==3||m.length!==16||![...lo,...hi,...m].every(Number.isFinite)||lo.some((v,i)=>v>hi[i]))throw Error('invalid actual world bounds/matrix');
 const q=[];for(let a=0;a<8;a++){const x=(a&1)?hi[0]:lo[0],y=(a&2)?hi[1]:lo[1],z=(a&4)?hi[2]:lo[2];q.push([m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14],m[3]*x+m[7]*y+m[11]*z+m[15]]);}
 for(let k=0;k<3;k++)if(q.every(v=>v[k]<-v[3])||q.every(v=>v[k]>v[3]))return false;
 return true;
}
