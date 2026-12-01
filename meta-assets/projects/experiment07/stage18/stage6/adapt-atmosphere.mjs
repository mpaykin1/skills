// Stage 6 runs after the protected original-engine adaptation.
function once(s,a,b){const i=s.indexOf(a);if(i<0||s.indexOf(a,i+a.length)!==-1)throw Error('Stage 6 source anchor changed: '+a.slice(0,90));return s.slice(0,i)+b+s.slice(i+a.length);}
export function adaptAtmosphere(source){
 let s=source;
 s=once(s,"import * as THREE from 'three';","import {gradePalette,gradePost} from './atmosphere.mjs';\nimport * as THREE from 'three';");
 s=once(s,"    uLift: { value: new THREE.Color(0.02, 0.0, 0.035) }, uGain: { value: new THREE.Color(1, 1, 1) },","    uLift: { value: new THREE.Color(0.02, 0.0, 0.035) }, uGain: { value: new THREE.Color(1, 1, 1) },\n    uAndroidContrast: { value: 1 }, uAndroidSaturation: { value: 1 },");
 s=once(s,"    uniform vec3 uFlashColor, uDangerColor, uLift, uGain;","    uniform vec3 uFlashColor, uDangerColor, uLift, uGain;\n    uniform float uAndroidContrast, uAndroidSaturation;");
 s=once(s,"      col = col * uGain + uLift * (1.0 - l);","      col = col * uGain + uLift * (1.0 - l);\n      float gluma = dot(col, vec3(0.299, 0.587, 0.114));\n      col = mix(vec3(gluma), col, mix(uAndroidSaturation, 1.0, uDesat));\n      vec3 gc = clamp(col, 0.0, 1.0);\n      col += (uAndroidContrast - 1.0) * 2.0 * gc * (1.0 - gc) * (2.0 * gc - 1.0);");
 s=once(s,"      float v = smoothstep(0.95, 0.28, length(q));","      float v = 1.0 - smoothstep(0.28, 0.95, length(q));");
 s=once(s,"  if (dawn > 0.001) mixInto(pal, pal, PAL.dawn, dawn);","  if (dawn > 0.001) mixInto(pal, pal, PAL.dawn, dawn);\n  gradePalette(pal,{biome:G.biome,treeStage:TREE.Q.planted?TREE.Q.stage:0,cinematic:TREE.on,reduced:REDUCED,quality:perf.scale});");
 s=once(s,"  updatePost(raw);\n  TREE.post(raw);","  updatePost(raw);\n  gradePost({biome:G.biome,cinematic:TREE.on,reduced:REDUCED,quality:perf.scale,state:G.state,fx:FX,bloom,dofH,dofV});\n  TREE.post(raw);");
 // Original ash shaders otherwise retain the density from the earlier ashSync call.
 s=once(s,"  FOGC.update(raw);\n  updateHeroMesh(raw);","  FOGC.update(raw);\n  if (DRY) ASH.GU.uFogD.value = scene.fog.density;\n  updateHeroMesh(raw);");
 return s;
}
