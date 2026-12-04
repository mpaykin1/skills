import {emitScopedRenderSource,emitRefreshSource} from './three-bridge-source.mjs';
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
  // Characters use the original animated texture and alpha, with larger rest-space glyphs.
  replace("if (object===hero) return 'skin';","if (object===hero||v===SPRITE_VERT||f.includes('uniform sampler2D tSheet')) return 'skin';");
  replace("{average:['uMap'],densityScale:1.5}","{densityScale:0.9}");
  replace("'vec3(position.xy*uSize,0.0)');\n    if(v.includes('attribute float aLayer", "'vec3(position.xy*uSize,0.0)','vec3(0.0,0.0,1.0)',{densityScale:0.9});\n    if(v.includes('attribute float aLayer");
  // Effects suppression must be scoped to rendering, never persist in the original game state.
  replace('  if(ascii.enabled){FX.uAberr.value=0;FX.uGrain.value=0;FX.uGlitch.value=0;dofH.uniforms.uAmount.value=0;dofV.uniforms.uAmount.value=0;bloom.strength*=.3;}','');
  replace("let nextAsciiScan=0;\nfunction refreshAscii(){\n  ascii.update(G.time);\n  // Preserve existing post-process passes; suppress only the settings that smear/flicker glyphs.\n\n  if(G.time<nextAsciiScan)return;nextAsciiScan=G.time+.1;ascii.scan(scene);\n}",emitRefreshSource({clock:'G.time',rescanOnRewind:false,legacyComment:'Preserve existing post-process passes; suppress only the settings that smear/flicker glyphs.'}));
  replace('// Diagnostic hook: no new game update or rendering pass.',`${emitScopedRenderSource({"name":"raRender","converter":"ascii","composer":"composer","uniforms":["FX.uAberr","FX.uGrain","FX.uGlitch","dofH.uniforms.uAmount","dofV.uniforms.uAmount","FX.uDesat"],"bloom":"bloom","bloomScale":0.3})}
// Diagnostic hook: no new game update or rendering pass.`);
  replace("version:'0.7.2'","version:'0.7.7'");
  // Diagnostic-only semantic samples. No raycast, CPU pixel loop or new pass during gameplay.
  replace("density:3.6};",`density:3.6,captureView(sky=false){
    if(!sky){raRender(0);return;}
    const rotation=camera.quaternion.clone();
    try{
      camera.lookAt(camera.position.x,camera.position.y+4,camera.position.z-1);
      raRender(0);
    }finally{
      camera.quaternion.copy(rotation);
      camera.updateMatrixWorld(true);
    }
  },regions(w,h){
    const ray=new THREE.Raycaster(), ndc=new THREE.Vector2(), p=new THREE.Vector3();
    const terrain=chunks.filter(o=>o&&o.visible), result={water:[],stone:[],hero:[]};
    const heroBounds=new THREE.Box3().setFromObject(hero);
    const heroCenter=heroBounds.getCenter(new THREE.Vector3()).project(camera);
    const heroX=Math.round((heroCenter.x+1)*w*.5),heroY=Math.round((1-heroCenter.y)*h*.5);
    for(let dy=-4;dy<=4;dy+=2)for(let dx=-4;dx<=4;dx+=2){
      const x=heroX+dx,y=heroY+dy;if(x>=0&&y>=0&&x<w&&y<h)result.hero.push([x,y]);
    }
    for(let y=0.16;y<0.86;y+=0.04)for(let x=0.10;x<0.90;x+=0.04){
      ndc.set(x*2-1,1-y*2);ray.setFromCamera(ndc,camera);
      const hit=ray.intersectObjects(terrain,false)[0];
      const t=(SEA-ray.ray.origin.y)/ray.ray.direction.y;
      if(water.visible&&t>0&&(!hit||t<hit.distance-.2)){
        ray.ray.at(t,p);if(SEA-terrainTop(p.x,p.z)>.35)result.water.push([Math.round(x*w),Math.round(y*h)]);
      }else if(hit&&hit.face){
        p.copy(hit.point).addScaledVector(hit.face.normal,-.015);
        const id=BLK[blockAt(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z))]?.id||'';
        if(/stone|rock|slate|basalt|cobble|brick/i.test(id))result.stone.push([Math.round(x*w),Math.round(y*h)]);
      }
    }
    return result;
  }};`);

  return source;
}
