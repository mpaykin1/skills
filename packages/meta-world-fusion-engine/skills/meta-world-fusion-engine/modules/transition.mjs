// Standalone transition math; not yet integrated with any game.
export function transitionWeight(distance, start, end) {
  if (!(end > start)) throw new RangeError('Invalid transition interval');
  const t = Math.max(0, Math.min(1, (distance-start)/(end-start)));
  return t*t*(3-2*t);
}
export const blend = (a,b,t) => a+(b-a)*t;
export function blendEnvironment(a,b,t) {
  return Object.fromEntries(Object.keys(a).filter(k=>Number.isFinite(a[k])&&Number.isFinite(b[k])).map(k=>[k,blend(a[k],b[k],t)]));
}
