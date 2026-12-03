// Applied to the pinned island bridge at build time. Fail closed on source drift.
export function patchIsleRenderBridge(source) {
  const replace=(before,after)=>{if(!source.includes(before))throw Error('Island render bridge drift: '+before);source=source.replace(before,()=>after);};
  replace('monochrome: true, semanticDensity: true','monochrome: false, semanticDensity: true');
  replace('const raFinalMono = {value:1};','const raFinalMono = {value:0};');
  replace("let monochromeSelected=true;","let monochromeSelected=false;\nmonoButton.setAttribute('aria-pressed','false');");
  replace('finalPass.uniforms.raFinalMono=raFinalMono;', 'finalPass.uniforms.raFinalMono=raFinalMono;finalPass.material.uniforms.raFinalMono=raFinalMono;');
  replace('ascii.setMonochrome(monochromeSelected);','ascii.setMonochrome(ascii.enabled&&monochromeSelected);');
  replace('if(v===WATER_VERT)return surface(\'vWorld = wp.xyz;\',\'gl_FragColor = vec4(col, alpha);\',\'vWorld\',\'vec3(0.0,1.0,0.0)\',{average:[\'uTex\']});', "if(v===WATER_VERT)return surface('vWorld = wp.xyz;','gl_FragColor = vec4(col, alpha);','vWorld','vec3(0.0,1.0,0.0)',{average:['uTex'],densityScale:0.75});");
  // Distinguish the actual halo and shadow shaders instead of misclassifying all PICK_VERT shaders.
  replace('if(v===PICK_VERT)return surface(', "if(v===UV_VERT&&f===SHADOW_FRAG)return surface('vUv = uv;','gl_FragColor = vec4(0.06, 0.03, 0.1, a);','position','vec3(0.0,1.0,0.0)',{glyphOpacity:true});\n    if(v===PICK_VERT&&(f===HALO_FRAG||f===BEAM_FRAG))return surface('vAlive = aAlive;','gl_FragColor = vec4(uColor, a);','vec3(position.xy*s,0.0)','vec3(0.0,0.0,1.0)',{glyphOpacity:true});\n    if(v===PICK_VERT&&f===PICK_FRAG)return surface(");
  // Effects suppression must be scoped to rendering, never persist in the original game state.
  replace('  if(ascii.enabled){FX.uAberr.value=0;FX.uGrain.value=0;FX.uGlitch.value=0;dofH.uniforms.uAmount.value=0;dofV.uniforms.uAmount.value=0;bloom.strength*=.3;}','');
  replace('// Diagnostic hook: no new game update or rendering pass.',`// Existing composer only; always restore all shared original FX values.
function raRender(raw){
  if(!ascii.enabled){composer.render(raw);return;}
  const uniforms=[FX.uAberr,FX.uGrain,FX.uGlitch,dofH.uniforms.uAmount,dofV.uniforms.uAmount];
  const saved=uniforms.map(u=>u.value),strength=bloom.strength;
  try{uniforms.forEach(u=>u.value=0);bloom.strength=strength*.3;composer.render(raw);}
  finally{uniforms.forEach((u,i)=>u.value=saved[i]);bloom.strength=strength;}
}
// Diagnostic hook: no new game update or rendering pass.`);
  replace("version:'0.7.2'","version:'0.7.4'");
  return source;
}
