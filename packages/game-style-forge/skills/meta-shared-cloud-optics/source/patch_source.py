from pathlib import Path
p=Path('src/tideline.original.js');s=p.read_text()
def rep(a,b,n=1):
 global s
 if s.count(a)!=n:raise RuntimeError(f'anchor {a[:90]}: {s.count(a)} vs {n}')
 s=s.replace(a,b)
# import; copy exact source functions from original embedded shader (same field)
rep('import * as THREE from "three";','import * as THREE from "three";\nimport {CloudOptics,shadowGLSL} from "./cloud-optics.mjs";')
# Sky shared world anchoring. OFF retains original local ray.
rep('uniform float uCloudCover;','uniform float uCloudCover;\n  uniform float uMetaCloudEnabled;')
rep('float flatCloud = smoothstep(1.0 - cover * 0.95, 1.32 - cover * 0.95, cloudFbm(mcuv));','''float flatCloud = smoothstep(1.0 - cover * 0.95, 1.32 - cover * 0.95, cloudFbm(mcuv));
      if (uMetaCloudEnabled>.5) {
        vec3 cloudPos=cameraPosition + direction*((1200.-cameraPosition.y)/max(direction.y,.05));
        float m=cloudMass(cloudPos,vec2(1.,.35)*uTime*4.5,1.-cover*.88);
        flatCloud=1.-exp(-m*2.4/max(direction.y,.12));
      }''')
rep('float t0 = CLOUD_BASE / max(direction.y, 0.05);\n      float t1 = CLOUD_TOP / max(direction.y, 0.05);','''float t0 = CLOUD_BASE / max(direction.y, 0.05);
      float t1 = CLOUD_TOP / max(direction.y, 0.05);
      if(uMetaCloudEnabled>.5) {
        t0=max(0.,(CLOUD_BASE-cameraPosition.y)/max(direction.y,.05));
        t1=max(t0,(CLOUD_TOP-cameraPosition.y)/max(direction.y,.05));
      }''')
rep('vec3 pos = direction * t;','vec3 pos = direction * t;\n        if(uMetaCloudEnabled>.5)pos+=cameraPosition;')
# derive chunk exactly from the source, no extra sky weights
sky=s[s.index('const skyFragment'):s.index('const waterVertex')]
a=sky.index('  float hash12(');b=sky.index('  float hash13(',a)
hash12=sky[a:b];a=sky.index('  float vnoise(vec2');b=sky.index('  float fbm(vec2',a)
vnoise=sky[a:b];a=sky.index('  const float CLOUD_BASE');b=sky.index('  float cloudField(',a)
mass=sky[a:b]
p=Path('src/source-cloud-mass.mjs');p.write_text('// Exact selected Tideline MIT cloud helpers (upstream pin documented).\nexport default `'+hash12+vnoise+mass+'`;\n')
rep('import {CloudOptics,shadowGLSL} from "./cloud-optics.mjs";','import {CloudOptics,shadowGLSL} from "./cloud-optics.mjs";\nimport sourceCloudMass from "./source-cloud-mass.mjs";')
rep('uniform float uCloudCover2;', 'uniform float uCloudCover2;\n  ${shadowGLSL}')
rep('vec3 viewDir = normalize(cameraPosition - vWorldPosition);','vec3 viewDir = normalize(cameraPosition - vWorldPosition);\n    float metaWaterTrans=metaCloudT(vWorldPosition);')
rep('body += uScatterColor * (towardLight * crest * 1.4 + crest * 0.08) * (1.0 - fresnel);','body += uScatterColor * (towardLight * crest * 1.4 + crest * 0.08) * (1.0 - fresnel) * metaWaterTrans;')
rep('color += uLightColor * (spec * 1.6 + glitter) * max(uLightDir.y * 3.5 + 0.15, 0.0);','color += uLightColor * (spec * 1.6 + glitter) * max(uLightDir.y * 3.5 + 0.15, 0.0) * metaWaterTrans;')
rep('vec3 foamCol = uFoamColor * (0.55 + 0.45 * max(uLightDir.y, 0.12));','vec3 foamCol = uFoamColor * (0.55 + 0.45 * max(uLightDir.y, 0.12) * metaWaterTrans);')
rep('uniform vec3 uAmbient;\n  uniform vec3 uFogColor2;\n  uniform float uFogDensity2;','uniform vec3 uAmbient;\n  uniform vec3 uFogColor2;\n  uniform float uFogDensity2;\n  ${shadowGLSL}')
rep('uLightColor * (diff * 0.85 + min(cf, 1.5) * 1.15)','uLightColor * (diff * 0.85 + min(cf, 1.5) * 1.15) * metaCloudT(vWorldPos)')
rep('const skyUniforms = {','const cloudOptics = new CloudOptics(sourceCloudMass);\n  const skyUniforms = {\n    uMetaCloudEnabled:{value:1},')
rep('const waterDefines = { NW };','cloudOptics.bind(waterUniforms,"water");\n  const waterDefines = { NW };')
rep('const floorMaterial = new THREE.ShaderMaterial','cloudOptics.bind(floorUniforms,"floor");\n  const floorMaterial = new THREE.ShaderMaterial')
rep('const debugFlags = { freezeSky: false };','''const debugFlags = { freezeSky: false, metaPaused:false,metaFixedTime:null,metaKeepQuality:false,metaDeterministic:false };
  const boundPBR = new Set();
  scene.traverse(o=>{if(o.isMesh){for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(cloudOptics.bindPBR(m))boundPBR.add(m);}});''')
rep('else requestAnimationFrame(animate);\n    tick();','else requestAnimationFrame(animate);\n    if(!debugFlags.metaPaused)tick();')
rep('const elapsed = (performance.now() - startedAt) / 1000;','const elapsed = debugFlags.metaFixedTime ?? (performance.now() - startedAt) / 1000;',2)
rep('buoy.rotation.z = THREE.MathUtils.lerp(buoy.rotation.z, -buoyS.dx * 1.6, 0.1);','buoy.rotation.z = THREE.MathUtils.lerp(buoy.rotation.z, -buoyS.dx * 1.6, debugFlags.metaDeterministic?1:.1);')
rep('buoy.rotation.x = THREE.MathUtils.lerp(buoy.rotation.x, buoyS.dz * 1.6, 0.1);','buoy.rotation.x = THREE.MathUtils.lerp(buoy.rotation.x, buoyS.dz * 1.6, debugFlags.metaDeterministic?1:.1);')
rep('galleon.rotation.z = THREE.MathUtils.lerp(galleon.rotation.z, -shipS.dx * 0.12, 0.03);','galleon.rotation.z = THREE.MathUtils.lerp(galleon.rotation.z, -shipS.dx * 0.12, debugFlags.metaDeterministic?1:.03);')
rep('galleon.rotation.x = THREE.MathUtils.lerp(galleon.rotation.x, shipS.dz * 0.09, 0.03);','galleon.rotation.x = THREE.MathUtils.lerp(galleon.rotation.x, shipS.dz * 0.09, debugFlags.metaDeterministic?1:.03);')
rep('renderer.toneMappingExposure = THREE.MathUtils.lerp(renderer.toneMappingExposure, state.exposure, 0.05);','renderer.toneMappingExposure = THREE.MathUtils.lerp(renderer.toneMappingExposure, state.exposure, debugFlags.metaDeterministic?1:.05);')
rep('directional.intensity *= 1 - smooth.rain * 0.45;','directional.intensity *= 1 - smooth.rain * 0.45;\n    cloudOptics.update(renderer,elapsed,smooth.clouds,skyUniforms.uCloudScale.value,sun);')
rep('controls.update();\n    if (!submerged)', 'if(!debugFlags.metaDeterministic)controls.update();\n    if (!submerged)')
rep('camera.position.set(x, y, z);\n      if (tx !== undefined) controls.target.set(tx, ty, tz);\n      controls.update();','camera.position.set(x, y, z);\n      if (tx !== undefined) controls.target.set(tx, ty, tz);\n      if(debugFlags.metaDeterministic){controls.enableDamping=false;camera.lookAt(controls.target);camera.updateMatrixWorld(true);}else controls.update();')
rep('if (!document.hidden && lastFps < 38 && degraded < 3 && now - startedAt > 4000)','if (!debugFlags.metaKeepQuality && !document.hidden && lastFps < 38 && degraded < 3 && now - startedAt > 4000)')
rep('state,\n    sky: skyUniforms,','''state,
    metaCloud: cloudOptics,
    metaMode(shadow,skyAnchor=true){cloudOptics.enabled=shadow;skyUniforms.uMetaCloudEnabled.value=skyAnchor?1:0;},
    metaScope(water,floor,pbr){cloudOptics.setScope(water,floor,pbr);},
    metaState(){return {boundPBR:boundPBR.size,atlasUpdates:cloudOptics.updates,resolution:cloudOptics.resolution,clock:debugFlags.metaFixedTime,
      renderTarget:renderer.getRenderTarget()===null,gl:renderer.getContext().getError(),world:scene.children.length,triangles:renderer.info.render.triangles,
      camera:[...camera.position.toArray()],waterTime:waterUniforms.uTime.value,cloudTime:skyUniforms.uTime.value,cloudCover:skyUniforms.uCloudCover.value};},
    metaAtlas(){return Array.from(cloudOptics.read(renderer));},
    metaPNG(){return renderer.domElement.toDataURL("image/png");},
    sky: skyUniforms,''')
Path('src/tideline.js').write_text(s)
