// Render-only monochrome palettes. Depth, alpha and simulation remain untouched.
const definitions = {
  graphite: [' .,:;irsXA253hMHGS#9B&@', 8, 238, 1.05],
  nocturne: [' .`:-=+*#%@', 0, 224, 1.45],
  etching: [' .,:/|xX#%@', 12, 250, .85],
  terminal: [' .:-=+*#%@', 0, 255, 1],
};
export const names = Object.freeze(Object.keys(definitions));
export function createStyle(name='graphite') {
  if (!Object.hasOwn(definitions,name)) throw new RangeError('unknown ASCII style');
  const [ramp, black, white, gamma] = definitions[name];
  const glyphs = Array.from(ramp);
  const table = Object.freeze(Array.from({length:256},(_,i)=>{
    const t = Math.pow(i/255,gamma);
    const gray = Math.round(black+(white-black)*t);
    return Object.freeze({glyph:glyphs[Math.round(t*(glyphs.length-1))],gray,css:`rgb(${gray},${gray},${gray})`});
  }));
  return Object.freeze({name,table,sample(luminance){if(!Number.isFinite(luminance))throw new RangeError('luminance');return table[Math.round(Math.max(0,Math.min(1,luminance))*255)];}});
}
