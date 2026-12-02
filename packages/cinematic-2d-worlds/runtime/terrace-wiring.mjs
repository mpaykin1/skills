import { readFile } from 'node:fs/promises';
import { terraceAnchors } from './terrace-placement.mjs';
export function wireTerracePreview(source) {
  const replacements = [
    ['import { makeStreetArt } from "./street-art.mjs";', 'import { makeStreetArt } from "./street-art.mjs";\nimport { installTerraceAsset } from "./terrace-asset.mjs";'],
    ['  const street = addMesh(signPlane,', '  const terrace = CINEMATIC_TERRACE.anchors.length ? await installTerraceAsset(scene, CINEMATIC_TERRACE) : null;\n  const street = addMesh(signPlane,'],
    ['    if (tier > 0) for (const effect of mist) effect.update(now / 1000);','    if (tier > 0) for (const effect of mist) effect.update(now / 1000);\n    terrace?.update(now / 1000);'],
  ];
  if(source.includes('CINEMATIC_TERRACE')) throw Error('Terrace integration already present; review new runtime rather than double-wiring.');
  for (const [anchor, replacement] of replacements) {
    if(source.split(anchor).length!==2) throw Error('Terrace integration anchor missing or duplicated: '+anchor);
    source=source.replace(anchor,replacement);
  }
  return source;
}
export async function loadTerracePayload(scene, root=new URL('../skills/terrace-architecture/',import.meta.url)) {
  const read = name => readFile(new URL(name,root));
  const [glb, atlas, meta]=await Promise.all([read('assets/balcony.glb'),read('assets/balcony-foliage.png'),read('assets/balcony-geometry.json')]);
  const data=JSON.parse(meta.toString('utf8'));
  if(glb.toString('ascii',0,4)!=='glTF') throw Error('Missing valid balcony GLB');
  const F=data.foliage;
  if (!F||!Number.isInteger(F.layers)||F.layers<2||!Number.isInteger(F.columns)||F.columns<1||![F.width,F.depth,F.pitch].every(v=>Number.isFinite(v)&&v>0)) throw Error('Invalid foliage atlas metadata');
  if(atlas.readUInt32BE(16)!==F.width*F.columns||atlas.readUInt32BE(20)!==F.depth*Math.ceil(F.layers/F.columns)) throw Error('Atlas dimensions do not match slice metadata');
  return {glbBase64:glb.toString('base64'),atlasURL:'data:image/png;base64,'+atlas.toString('base64'),foliage:F,anchors:terraceAnchors(scene.chunks[0],data.dimensions_m)};
}
