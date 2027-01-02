// Original reusable helper; no owner coordinates or asset data.
export function compactCardIndices(indices, vertexCount) {
  if (!ArrayBuffer.isView(indices) && !Array.isArray(indices)) throw new TypeError('index array required');
  if (!Number.isSafeInteger(vertexCount) || vertexCount<0 || vertexCount>0x100000000) throw new RangeError('vertex domain');
  let max=-1;
  for (const i of indices) {
    if (!Number.isSafeInteger(i)||i<0||i>=vertexCount) throw new RangeError('index out of domain');
    if(i>max)max=i;
  }
  return max<=65535 ? Uint16Array.from(indices) : Uint32Array.from(indices);
}
export function taperCardFraction(u,h,phase,angle) {
  if (![u,h,phase,angle].every(Number.isFinite)||u<0||u>1||h<0||h>1) throw new RangeError('card normalized coordinates');
  const taper=.54+.28*(.5+.5*Math.sin(phase*9.13+angle*5.172));
  if(h===0)return u;
  return .5+(u-.5)*(1-(1-taper)*h);
}
