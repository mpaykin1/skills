import * as THREE from 'three';
import VolumeRenderer from './vendor/VolumeRenderer_wake.js';
import {createCloudNoise} from './vendor/cloud_noise.js';

// Host must supply opaque-scene perspective depth for this frame, matching viewport and camera.
// Use one bounded fog volume; render it after opaque geometry, before screen effects.
export function createGiantMist({origin, size, steps=32, density=.055, color=0x929da6, sunDirection=new THREE.Vector3(-.4,.8,-.5), sunColor=0xa5b8e2, lightStrength=.65}={}) {
  if (!origin?.isVector3 || !size?.isVector3 || ![...origin.toArray(),...size.toArray(),density].every(Number.isFinite) || Math.min(size.x,size.y,size.z)<=0 || density<=0) throw new Error('Invalid mist bounds or density');
  if (![16,24,32,48,64].includes(steps)) throw new Error('Unsupported ray step budget');
  if (!sunDirection?.isVector3 || !sunDirection.toArray().every(Number.isFinite) || sunDirection.lengthSq()<1e-8 || !Number.isFinite(lightStrength) || lightStrength<0) throw new Error('Invalid mist light');
  const mist = new VolumeRenderer();
  mist.uniforms.mistSunDirection.value.copy(sunDirection).normalize();
  mist.uniforms.mistSunColor.value.set(sunColor);
  mist.frustumCulled=false;
  mist.visible=false;
  const paletteColor=new THREE.Color(color);
  const data=new Float32Array([paletteColor.r,paletteColor.g,paletteColor.b,1,paletteColor.r,paletteColor.g,paletteColor.b,1]);
  // RGBA8 palette avoids float filtering extensions on mobile.
  const rgba=new Uint8Array(Array.from(data,v=>Math.round(255*THREE.MathUtils.clamp(v,0,1))));
  const palette=new THREE.DataTexture(rgba,2,1,THREE.RGBAFormat);
  palette.minFilter=palette.magFilter=THREE.LinearFilter;
  palette.needsUpdate=true;
  mist.uniforms.palette.value=palette;
  mist.uniforms.volumeOrigin.value.copy(origin);
  mist.uniforms.volumeSize.value.copy(size);
  mist.uniforms.minCutoffValue.value=.001;
  mist.uniforms.maxCutoffValue.value=1;
  mist.uniforms.extinctionMultiplier.value=density;
  const noise=createCloudNoise(214,48);
  mist.uniforms.mistNoise.value=noise;
  const field=`
    vec3 p=vec3(x,y,z)*0.035;
    p.x-=t*.045; p.z+=t*.025;
    float a=sin(p.x+sin(p.z*.79))*sin(p.z+p.y*.73);
    float b=sin(p.x*2.17-p.z*1.37+p.y)*sin(p.z*1.89+p.x);
    float h=exp(-max(y,0.)*.018);
    vec3 uv=vec3(x,y,z)/volumeSize;
    float wake=0.;
    if(wakeEnabled>.5){
      vec3 world=vec3(x,y,z)+volumeOrigin;
      for(int i=0;i<5;i++){
        vec3 q=world-wakeCenters[i];
        float d2=dot(q,q);float w=exp(-d2*.16);
        float angle=atan(q.z,q.x+1e-5)+t*.55;
        wake+=w*(.18+.30*sin(angle*3.+sqrt(d2)*1.8-t*.9));
        uv.xz+=w*.022*vec2(-q.z,q.x);
      }
    }
    vec3 drift=vec3(.13*sin(t*.09),.04*sin(t*.07),.12*cos(t*.08));
    float clouds=texture(mistNoise,clamp(.12+.76*uv+drift,0.,1.)).r;
    float edge=smoothstep(0.,.10,uv.x)*smoothstep(0.,.10,1.-uv.x)*smoothstep(0.,.10,uv.z)*smoothstep(0.,.10,1.-uv.z)*smoothstep(0.,.14,1.-uv.y);
    return clamp((.28+.13*a+.05*b+.50*smoothstep(.30,.72,clouds))*h*edge+wake*edge,0.,.98);
  `;
  function setSteps(n) {
    if (![16,24,32,48,64].includes(n)) throw new Error('Unsupported ray step budget');
    mist.uniforms.mistLightStrength.value=lightStrength;
    mist.updateMaterial({customFunction:field,raySteps:n,useVolumetricDepthTest:true,useValueAsExtinctionCoefficient:true,useRandomStart:true,useMistScattering:n>=24&&lightStrength>0});
  }
  setSteps(steps);
  let disposed=false;
  return {mesh:mist,setSteps,update(time,depthTexture,camera){
    if(disposed) throw new Error('Mist disposed');
    if(!Number.isFinite(time)||!depthTexture?.isDepthTexture||!camera?.isPerspectiveCamera||camera.reversedDepth===true) {mist.visible=false;return false;}
    mist.uniforms.time.value=time;
    mist.uniforms.random.value=.371; // stable jitter, no frame-to-frame noise
    mist.uniforms.depthTexture.value=depthTexture;
    mist.visible=true;
    return true;
  },dispose(){if(disposed)return;disposed=true;mist.removeFromParent();mist.geometry.dispose();mist.material.dispose();palette.dispose();noise.dispose();}};
}
