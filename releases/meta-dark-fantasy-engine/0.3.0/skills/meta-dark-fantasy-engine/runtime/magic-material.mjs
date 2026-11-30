// Original META shader adapter. Requires actual CSM vanilla and the game's single THREE instance.
export const magicGLSL = `
float metaHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float metaNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(metaHash(i),metaHash(i+vec2(1,0)),f.x),mix(metaHash(i+vec2(0,1)),metaHash(i+vec2(1,1)),f.x),f.y);}
float metaVein(vec2 p,float t){float n=metaNoise(p*2.4);float z=sin(p.x*5.0+p.y*3.0+5.2*n+0.32*sin(t));float z2=sin(p.y*8.0-p.x*2.0+6.0*metaNoise(p*3.1));return pow(1.0-abs(z),12.0)*(.35+.65*metaNoise(p*8.0))+0.27*pow(1.0-abs(z2),18.0);}
vec3 metaGlow(vec2 p,float t,float hit){float vein=metaVein(p,t);float phase=.38+.30*sin(t*1.3+metaNoise(p)*6.0);return vein*(vec3(.09,.035,.34)*(phase+.5)+vec3(.025,.70,.51)*(.14+hit*1.9));}
`;
export function createMagicMaterials({THREE,CSM,clock,maxMaterials=64}) {
  if(typeof CSM!=="function"||!THREE?.Vector3||!clock)throw new Error("Provide CSM vanilla, THREE and the existing simulation clock");
  const entries=new Map(), seen=new Map(), v=new THREE.Vector3(); let last=Number(clock.now)||0;
  const vertexShader=`varying vec2 vMetaMagicUV; void main(){vMetaMagicUV=uv;}`;
  const fragmentShader=`varying vec2 vMetaMagicUV; uniform float uMetaTime; uniform float uMetaImpact; uniform float uMetaStrength; ${magicGLSL}
    void main(){ csm_Emissive += metaGlow(vMetaMagicUV*4.0,uMetaTime,uMetaImpact)*uMetaStrength; }`;
  return {
    attach(mesh,{strength=1,radius=5}={}){
      if(entries.has(mesh))return entries.get(mesh).material;
      if(entries.size>=maxMaterials||!mesh?.geometry?.attributes?.uv||Array.isArray(mesh.material)||!mesh.material?.isMeshStandardMaterial||!Number.isFinite(strength)||strength<0||!Number.isFinite(radius)||radius<=0)return null;
      const original=mesh.material, base=original.clone();
      const uniforms={uMetaTime:{value:last},uMetaImpact:{value:0},uMetaStrength:{value:Math.min(strength,4)}};
      let material;try{material=new CSM({baseMaterial:base,vertexShader,fragmentShader,uniforms});}catch(e){base.dispose();throw e;}
      mesh.material=material;entries.set(mesh,{original,base,material,uniforms,radius,impact:0});return material;
    },
    onCombat(e){ // Visual-only subscriber; same authoritative impact event as Effekseer.
      if(typeof e?.id!=="string"||!e.id||seen.has(e.id)||seen.size>=2048||e.kind!=="impact"||!Array.isArray(e.position)||e.position.length!==3||!e.position.every(Number.isFinite))return false;
      seen.set(e.id,last+30);
      for(const [mesh,m] of entries){mesh.getWorldPosition(v);const d=Math.hypot(v.x-e.position[0],v.y-e.position[1],v.z-e.position[2]);m.impact=Math.max(m.impact,Math.max(0,1-d/m.radius));}return true;
    },
    tick(){const now=Number(clock.now);if(!Number.isFinite(now)||now<last)return;const dt=now-last;last=now;for(const [id,until] of seen)if(now>=until)seen.delete(id);
      for(const m of entries.values()){m.uniforms.uMetaTime.value=now;m.uniforms.uMetaImpact.value=m.impact;m.impact*=Math.exp(-3.8*dt);}},
    detach(mesh){const m=entries.get(mesh);if(!m)return;if(mesh.material===m.material)mesh.material=m.original;m.material.dispose();if(m.base!==m.material)m.base.dispose();entries.delete(mesh);},
    dispose(){for(const mesh of [...entries.keys()])this.detach(mesh);seen.clear();}
  };
}
