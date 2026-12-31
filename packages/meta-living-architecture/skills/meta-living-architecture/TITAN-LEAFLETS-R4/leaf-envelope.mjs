// Conservative axis-aligned envelope for actual shader: root+(v-root)*growth+wind*flex*gust*growth.
// For each coordinate the formula is bilinear in growth and gust, and extrema occur at box corners.
export function envelope(positions,root,flex,wind,minGrow=.6,maxGrow=1){
 if(!positions.length||positions.length%3||flex.length*3!==positions.length||root.length!==3||wind.length!==3)throw Error('shape mismatch');
 if(![...positions,...root,...flex,...wind,minGrow,maxGrow].every(Number.isFinite)||minGrow<0||maxGrow<minGrow)throw Error('invalid leaf data');
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<flex.length;i++)for(const g of [minGrow,maxGrow])for(const w of [-1,1])for(let k=0;k<3;k++){
  const x=root[k]+(positions[i*3+k]-root[k])*g+flex[i]*wind[k]*w*g;
  lo[k]=Math.min(lo[k],x);hi[k]=Math.max(hi[k],x);
 }
 return {lo,hi};
}
export function worldEnvelope(b,M){
 // Column-major affine matrix; eight corners preserve enclosing volume under any affine bone transform.
 if(M.length!==16||!M.every(Number.isFinite)||M[3]!==0||M[7]!==0||M[11]!==0||M[15]!==1)throw Error('invalid affine map');
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const x of [b.lo[0],b.hi[0]])for(const y of [b.lo[1],b.hi[1]])for(const z of [b.lo[2],b.hi[2]])for(let k=0;k<3;k++){let q=M[k]*x+M[4+k]*y+M[8+k]*z+M[12+k];lo[k]=Math.min(lo[k],q);hi[k]=Math.max(hi[k],q)}
 return {lo,hi};
}
export const separated=(a,b)=>[0,1,2].some(i=>a.hi[i]<b.lo[i]||b.hi[i]<a.lo[i]);
