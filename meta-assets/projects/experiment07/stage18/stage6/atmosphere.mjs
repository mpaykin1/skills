// Visual-only stage 6. All original geometry, textures, actions and physics remain authoritative.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const PROFILES=Object.freeze({
 ashen:{fog:1.08,key:1.04,fill:0.91,exposure:1.015,gain:[1.015,0.995,1.045],lift:[0.004,0.006,0.012],bloom:1.24,vignette:0.80,grain:0.54,focus:0.67,contrast:1.07,saturation:0.94},
 frost:{fog:0.98,key:1.04,fill:0.96,exposure:1.0,gain:[0.985,1.015,1.045],lift:[0.002,0.004,0.007],bloom:1.16,vignette:0.78,grain:0.58,focus:0.66,contrast:1.045,saturation:0.98},
 dusk:{fog:0.95,key:1.03,fill:0.98,exposure:1.005,gain:[1.035,1.015,0.99],lift:[0.006,0.003,0.002],bloom:1.18,vignette:0.82,grain:0.60,focus:0.69,contrast:1.045,saturation:1.04}
});
export function atmosphereProfile(biome){return PROFILES[biome]??PROFILES.dusk;}
// Called after original weather palette/day-night blend, before lights and shader uniforms.
// The original palette is rebuilt each frame, so multipliers cannot accumulate.
export function gradePalette(pal,{biome,treeStage=0,cinematic=false,reduced=false,quality=1}){
 if(cinematic)return;
 const p=atmosphereProfile(biome),growth=clamp(Number.isFinite(treeStage)?treeStage/30:0,0,1);
 const warm=growth*growth*(3-2*growth);
 pal.fogD=clamp(pal.fogD*mix(p.fog,0.93,warm),0.001,0.15);
 pal.keyI*=mix(p.key,1.06,warm);pal.hemiI*=mix(p.fill,1.03,warm);
 pal.exposure*=p.exposure;
 pal.bloom*=mix(p.bloom,1.12,warm);
 pal.grain*=p.grain*(reduced?0.55:quality<0.65?0.8:1);
 pal.vig*=p.vignette;
 for(let i=0;i<3;i++){
  pal.gain[i]*=mix(p.gain[i],[1.035,1.018,0.985][i],warm*0.75);
  pal.lift[i]=clamp(pal.lift[i]+p.lift[i],0,0.09);
 }
}
// Existing post pass, no extra textures, meshes, render targets or simulation.
// Keep explicit game flashes and the original tree cinematic intact.
export function gradePost({biome,cinematic=false,reduced=false,quality=1,state,danger=0,fx,bloom,dofH,dofV}){
 const p=atmosphereProfile(biome);
 fx.uAndroidContrast.value=cinematic?1:p.contrast;
 fx.uAndroidSaturation.value=cinematic?1:p.saturation;
 if(cinematic)return;
 const play=state==='play'||state==='paused'||state==='dead';
 if(play){const amount=dofH.uniforms.uAmount.value*p.focus;dofH.uniforms.uAmount.value=dofV.uniforms.uAmount.value=amount;}
 bloom.strength=clamp(bloom.strength,0,0.32);
 if(reduced){fx.uAberr.value*=0.35;fx.uGlitch.value*=0.25;fx.uGrain.value*=0.5;}
 else if(play){fx.uAberr.value*=0.7;fx.uGlitch.value*=0.75;}
 if(quality<0.65){fx.uGrain.value*=0.75;}
}
