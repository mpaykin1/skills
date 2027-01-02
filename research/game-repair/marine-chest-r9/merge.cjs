/* Source-neutral anchored foliage extension: append independent vertices and immutable original triangles. */
function appendAnchoredKelp(originalKelp,fore){
 const validate=d=>{
  if(!d||!['p','c','i','w','s'].every(k=>Array.isArray(d[k]))||d.p.length!==d.c.length||d.p.length!==3*d.w.length||d.w.length!==d.s.length||d.i.length%3||!d.p.every(Number.isSafeInteger)||d.i.some(i=>!Number.isInteger(i)||i<0||i>=d.w.length)||['c','w','s'].some(k=>d[k].some(i=>!Number.isInteger(i)||i<0||i>255)))throw Error('anchor extension data contract');
 };
 validate(originalKelp);validate(fore);
 return {p:originalKelp.p.concat(fore.p),c:originalKelp.c.concat(fore.c),i:originalKelp.i.concat(fore.i.map(i=>i+originalKelp.w.length)),w:originalKelp.w.concat(fore.w),s:originalKelp.s.concat(fore.s)};
}
module.exports={appendAnchoredKelp};
