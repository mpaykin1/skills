/*
AstrobotanyJS MIT b0306fa94cb6e23c854ea4ed17eb0b86e273afb8
src/parts/kin-leaves.js blob509234b7544b87bd1c6bcc66922be38b5edf2ba6:
lamina() rib expression and dry brush.
src/leaf/blade.js blobd73c7efc91f12d8ec1248d8f24e6d06af4845455:
paint veinShow [1,.62,.22], rib weighting 1.4.
This adapts these exact mathematical terms to existing Violet grain coordinates;
no Astro geometry, new leaves, or vertex motion. MIT notices included.
*/
(() => {
  'use strict';
  const V=window.violetForest;
  if(!V||!V.foliage||!V.foliage.material.isShaderMaterial)throw Error('exact SOL05 R2 leaf surface required');
  const owner=V.foliage.material;
  const state={mode:0,quality:-1}; // off, fresh, dry; -1 automatic detail
  const season={value:0}, quality={value:-1};
  const variant=owner.clone();
  variant.uniforms={...owner.uniforms,astroSeason:season,astroQuality:quality};
  const shader=`
    // Source leaf grain: u=[0,1], asymmetric signed width outline w, seed-stable roll.
    float astroWidth(float u,float side) {
      if(side<0.){
        if(u<.18) return mix(0.,.23,u/.18);
        if(u<.36) return mix(.23,.43,(u-.18)/.18);
        if(u<.54) return mix(.43,.37,(u-.36)/.18);
        if(u<.75) return mix(.37,.28,(u-.54)/.21);
        return mix(.28,0.,clamp((u-.75)/.25,0.,1.));
      }
      if(u<.2) return mix(0.,.21,u/.2);
      if(u<.39) return mix(.21,.36,(u-.2)/.19);
      if(u<.59) return mix(.36,.42,(u-.39)/.2);
      if(u<.79) return mix(.42,.2,(u-.59)/.2);
      return mix(.2,0.,clamp((u-.79)/.21,0.,1.));
    }
    vec3 astroPaint(vec3 base,vec3 g,float oldMottle,float dry,float forcedQuality) {
      float u=clamp(g.x,0.,1.), ax=clamp(abs(g.y)/max(.025,astroWidth(u,g.y)),0.,1.);
      float count=5.+floor(clamp(g.z/2.7,0.,.9999)*4.);
      float phase=u*count-ax*.9;
      // MIT lamina brush: original source side vein and midrib.
      float main=1.-smoothstep(0.,.16,ax);
      float side=pow(abs(sin(phase*3.141592653589793)),14.)*(1.-ax*.5);
      float d=fwidth(phase), pixels=1./max(fwidth(u),.00001);
      // Continuous view-space fading between the three upstream tint LOD weights.
      float detail=mix(.22,.62,smoothstep(5.,15.,pixels));
      detail=mix(detail,1.,smoothstep(18.,44.,pixels));
      if(forcedQuality>=0.) detail=forcedQuality<.5?1.:forcedQuality<1.5?.62:.22;
      side*=1.-smoothstep(.14,.6,d);
      float rib=max(main*min(1.,detail*1.4),side*detail);
      float edge=smoothstep(.85,1.,ax);
      float support=smoothstep(0.,.055,u)*(1.-smoothstep(.96,1.,u));
      // Preserve owner's base mood and lighting; introduce muted, seed-dependent vein shading.
      float tint=.88+.12*floor(clamp(g.z/2.7,0.,.9999)*4.)/3.;
      vec3 vivid=base*mix(.92,1.08,tint);
      vivid=mix(vivid,base*vec3(1.35,1.47,1.36),rib*.52*support);
      vivid*=1.-edge*.07*support;
      // MIT dry branch base [0.42,.3,.17] with source color retained (source mix .75, our opt-in bounded .30).
      vec3 dead=mix(vivid,vec3(.42,.3,.17),.75);
      vivid=mix(vivid,dead,dry*.30*(.75+.25*oldMottle)*support);
      return vivid;
    }`;
  const marker='float vein=1.-smoothstep(.009,.038,abs(g.y));';
  const colorLine='color=mix(vec3(.056,.079,.089),vec3(.204,.254,.304),mottling*.68+vein*.26);';
  if(owner.fragmentShader.split(marker).length!==2||owner.fragmentShader.split(colorLine).length!==2)throw Error('source shader mismatch');
  variant.fragmentShader=owner.fragmentShader.replace('uniform float type, mask, audit, auditId;','uniform float type, mask, audit, auditId; uniform float astroSeason,astroQuality;')
    .replace('void main(){',shader+'\nvoid main(){')
    .replace(colorLine,colorLine+'\ncolor=astroPaint(color,g,mottling,astroSeason,astroQuality);');
  if(variant.vertexShader!==owner.vertexShader)throw Error('source vertex shader changed');
  function set(mode,q=-1){
    if(![0,1,2].includes(mode)||![-1,0,1,2].includes(q))throw Error('invalid leaf mode');
    state.mode=mode;state.quality=q;season.value=mode===2?1:0;quality.value=q;
    V.foliage.material=mode===0?owner:variant;
    document.querySelectorAll('[data-astro-mode]').forEach(x=>x.setAttribute('aria-pressed',String(Number(x.dataset.astroMode)===mode)));
    document.querySelectorAll('[data-astro-lod]').forEach(x=>x.setAttribute('aria-pressed',String(Number(x.dataset.astroLod)===q)));
  }
  document.querySelectorAll('[data-astro-mode]').forEach(x=>x.onclick=()=>set(Number(x.dataset.astroMode),state.quality));
  document.querySelectorAll('[data-astro-lod]').forEach(x=>x.onclick=()=>set(state.mode,Number(x.dataset.astroLod)));
  window.__astroLeaf={set,state:()=>({...state}),owner,variant,originalGeometry:V.foliage.geometry};
  set(0,-1);window.__astroLeafReady=true;
})();
