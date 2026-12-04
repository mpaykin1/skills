// T11 — original Three Worlds (Three.js r160), pinned source 648d2cb57361051a4cc9023dbb099340a894d690.
// Spatial material conversion only. Original game runtime, assets, simulation and composer are preserved.
// Local rules for shared Island-derived shader family; T3 integration remains a separate acceptance gate.
import {createAsciiConverter} from '../three-ascii.mjs';
const RULES = [
  {
    "v": "SKY_VERT",
    "f": "SKY_FRAG",
    "kind": "sky",
    "rule": {
      "vertexAnchor": "vDir = position;",
      "fragmentAnchor": "gl_FragColor = vec4(col, 1.0);",
      "position": "position",
      "normal": "vec3(0.,0.,1.)",
      "sky": true
    }
  },
  {
    "v": "WATER_VERT",
    "f": "WATER_FRAG",
    "kind": "water",
    "rule": {
      "vertexAnchor": "vWorld = wp.xyz;",
      "fragmentAnchor": "gl_FragColor = vec4(col, alpha);",
      "position": "vWorld",
      "normal": "vec3(0.,1.,0.)",
      "average": [
        "uTex"
      ]
    }
  },
  {
    "v": "MIST_VERT",
    "f": "MIST_FRAG",
    "kind": "smoke",
    "rule": {
      "vertexAnchor": "vWorld = wp.xyz;",
      "fragmentAnchor": "gl_FragColor = vec4(uColor, a);",
      "position": "vWorld",
      "normal": "vec3(0.,1.,0.)",
      "glyphOpacity": true
    }
  },
  {
    "v": "PICK_VERT",
    "f": "PICK_FRAG",
    "kind": "default",
    "rule": {
      "vertexAnchor": "vAlive = aAlive;",
      "fragmentAnchor": "gl_FragColor = vec4(c.rgb * (1.0 + uGlow * l * l * 3.0), 1.0);",
      "position": "vec3(position.xy*s,0.)",
      "normal": "vec3(0.,0.,1.)",
      "average": [
        "uMap"
      ],
      "densityScale": 2
    }
  },
  {
    "v": "SHADE_VERT",
    "f": "SHADE_FRAG",
    "kind": "skin",
    "rule": {
      "vertexAnchor": "vUv = uv;",
      "fragmentAnchor": "gl_FragColor = vec4(col, vAlpha);",
      "position": "vec3(position.xy*s,0.)",
      "normal": "vec3(0.,0.,1.)"
    }
  },
  {
    "v": "SHADE_VERT",
    "f": "AURA_FRAG",
    "kind": "smoke",
    "rule": {
      "vertexAnchor": "vUv = uv;",
      "fragmentAnchor": "gl_FragColor = vec4(c, a);",
      "position": "vec3(position.xy*s,0.)",
      "normal": "vec3(0.,0.,1.)",
      "glyphOpacity": true
    }
  },
  {
    "v": "PART_VERT",
    "f": "PART_FRAG",
    "kind": "weather",
    "rule": {
      "fragmentAnchor": "gl_FragColor = vec4(vColor, a);",
      "point": true,
      "glyphOpacity": true
    }
  },
  {
    "v": "FLY_VERT",
    "f": "FLY_FRAG",
    "kind": "weather",
    "rule": {
      "fragmentAnchor": "gl_FragColor = vec4(vColor, a);",
      "point": true,
      "glyphOpacity": true
    }
  },
  {
    "v": "FLAME_VERT",
    "f": "FLAME_FRAG",
    "kind": "fire",
    "rule": {
      "vertexAnchor": "vUv = uv;",
      "fragmentAnchor": "gl_FragColor = vec4(col * (2.0 + 3.0 * uLevel), 1.0);",
      "position": "vec3(position.xy*uSize,0.)",
      "normal": "vec3(0.,0.,1.)"
    }
  },
  {
    "v": "RING_VERT",
    "f": "RING_FRAG",
    "kind": "default",
    "rule": {
      "vertexAnchor": "vLocal = position.xy;",
      "fragmentAnchor": "gl_FragColor = vec4(vec3(1.0, 0.75, 0.3) * 2.2, a);",
      "position": "position",
      "normal": "vec3(0.,0.,1.)",
      "glyphOpacity": true
    }
  },
  {
    "v": "LBEAM_VERT",
    "f": "LBEAM_FRAG",
    "kind": "default",
    "rule": {
      "vertexAnchor": "vT = uv.y;",
      "fragmentAnchor": "gl_FragColor = vec4(uColor, a);",
      "position": "position",
      "normal": "normal",
      "glyphOpacity": true
    }
  },
  {
    "v": "UV_VERT",
    "f": "SHADOW_FRAG",
    "kind": "smoke",
    "rule": {
      "vertexAnchor": "vUv = uv;",
      "fragmentAnchor": "gl_FragColor = vec4(0.06, 0.03, 0.1, a);",
      "position": "position",
      "normal": "vec3(0.,1.,0.)",
      "glyphOpacity": true
    }
  },
  {
    "v": "SPRITE_VERT",
    "f": "SPRITE_FRAG",
    "kind": "default",
    "rule": {
      "vertexAnchor": "vCol = aCol;",
      "fragmentAnchor": "gl_FragColor = vec4(t.rgb * vCol.rgb + t.rgb * vCol.a * (0.4 + l * l * 3.0), 1.0);",
      "position": "vec3(position.xy*aSize,0.)",
      "normal": "vec3(0.,0.,1.)",
      "average": [
        "uMap"
      ],
      "densityScale": 1.5
    }
  },
  {
    "v": "RIB_VERT",
    "f": "RIB_FRAG",
    "kind": "default",
    "rule": {
      "vertexAnchor": "vSide = aSide;",
      "fragmentAnchor": "gl_FragColor = vec4(vColor.rgb * (1.0 + (1.0 - s) * 1.2), a);",
      "position": "position",
      "normal": "vec3(0.,1.,0.)",
      "glyphOpacity": true
    }
  },
  {
    "v": "PICK_VERT",
    "f": "HALO_FRAG",
    "kind": "default",
    "rule": {
      "vertexAnchor": "vAlive = aAlive;",
      "fragmentAnchor": "gl_FragColor = vec4(uColor, a);",
      "position": "vec3(position.xy*s,0.)",
      "normal": "vec3(0.,0.,1.)",
      "glyphOpacity": true
    }
  },
  {
    "v": "PICK_VERT",
    "f": "BEAM_FRAG",
    "kind": "default",
    "rule": {
      "vertexAnchor": "vAlive = aAlive;",
      "fragmentAnchor": "gl_FragColor = vec4(uColor, a);",
      "position": "vec3(position.xy*s,0.)",
      "normal": "vec3(0.,0.,1.)",
      "glyphOpacity": true
    }
  }
];
export function attachThreeWorldsAscii({THREE,scene,hero,terrainMat,composer,FX,dofH,dofV,bloom,finalPass,shaders}){
  const unknown=new Map();
  const heroMap=hero.material.map;
  // Unsupported records must be keyed by object AND material, not shared material alone.
  // Capture the assigned material at compile time too: incompatible chunks may
  // be discovered only by onBeforeCompile after the converter installed its copy.
  const assigned=o=>Array.isArray(o.material)?o.material:[o.material];
  const visible=o=>{for(let node=o;node;node=node.parent){if(!node.visible)return false;if(node===scene)return true;}return false;};
  const active=record=>{const materials=assigned(record.object);return materials.includes(record.original)||record.installed.some(m=>materials.includes(m));};
  const prune=()=>{for(const [id,r] of unknown)if(!active(r)||!belongs(r.object))unknown.delete(id);};
  function belongs(o){for(let node=o;node;node=node.parent)if(node===scene)return true;return false;}
  const exact=m=>RULES.find(r=>m.vertexShader===shaders[r.v]&&m.fragmentShader===shaders[r.f]);
  const extra=[
    {kind:'weather',v:'gl_PointSize=clamp(uSize*uPixels/max(1.0,-view.z),1.3,65.0);',f:'gl_FragColor=vec4(uColor*(1.0+.6*uGlow),a*uAlpha);',rule:{point:true,glyphOpacity:true,glyphIndex:'uShape>0.5&&uShape<1.5?4.0:3.0'}},
    {kind:'weather',v:'gl_PointSize=clamp(22./max(1.,-v.z),1.,4.);',f:'gl_FragColor=vec4(.8,.55,.39,fade*strength);',rule:{point:true,glyphOpacity:true,glyphIndex:'3.0'}},
    {kind:'stone',v:'attribute vec3 aCol; attribute float aEm; attribute float aAo;',f:'gl_FragColor=vec4(applyFog(lit,em,vW),1.);',rule:{vertexAnchor:'vW=wp.xyz;',position:'position',normal:'normal'}},
    {kind:'smoke',v:'varying vec2 vUv; varying float vD; void main(){ vUv = uv;',f:'gl_FragColor = vec4(vec3(0.55, 0.95, 1.0) * a, 1.0);',rule:{vertexAnchor:'vUv = uv;',position:'position',normal:'vec3(0.,0.,1.)',glyphOpacity:true}},
    {kind:'weather',v:'gl_PointSize = clamp(uSize * uScale / d, 1.0, 10.0);',f:'gl_FragColor = vec4(mix(uA, uB, step(0.7, vS)), a);',rule:{point:true,glyphOpacity:true,glyphIndex:'3.0'}},
    {kind:'default',v:'varying vec2 vUv;void main(){vUv=uv;',f:'gl_FragColor=vec4(rgb,alpha);',rule:{vertexAnchor:'vUv=uv;',position:'position',normal:'vec3(0.,0.,1.)',glyphOpacity:true}}
  ];
  const extraRule=m=>extra.find(r=>m.vertexShader?.includes(r.v)&&m.fragmentShader?.includes(r.f));
  // GLTFLoader uses flatShading for source primitives without normals. Keep
  // original geometry untouched and supply normals only in candidate mode.
  const geoCache=new Map(),geoOwners=new Map(),bubbleOwners=new Map();
  const bubbleEnabled={value:1};let bubbleGlyph=null;
  function attachBubble(o,m){
    if(bubbleOwners.has(m))return;
    if(!bubbleGlyph){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='black';g.fillRect(0,0,64,64);g.fillStyle='white';g.font='bold 58px monospace';g.textAlign='center';g.textBaseline='middle';g.fillText('o',32,32);bubbleGlyph=new THREE.CanvasTexture(c);}
    const compile=m.onBeforeCompile,key=m.customProgramCacheKey,skip=m.userData.asciiSkip;
    m.userData.asciiSkip=true;
    m.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      const anchor='#include <alphatest_fragment>';
      if(!shader.fragmentShader.includes(anchor))throw Error('T11 bubble shader changed');
      shader.uniforms.raBubbleGlyph={value:bubbleGlyph};shader.uniforms.raBubbleEnabled=bubbleEnabled;
      shader.fragmentShader='uniform sampler2D raBubbleGlyph;uniform float raBubbleEnabled;\n'+shader.fragmentShader.replace(anchor,'diffuseColor.a*=mix(1.0,texture2D(raBubbleGlyph,vec2(gl_PointCoord.x,1.0-gl_PointCoord.y)).r,raBubbleEnabled);\n'+anchor);
    };
    m.customProgramCacheKey=()=>key.call(m)+'|ra-t11-bubble';m.needsUpdate=true;
    bubbleOwners.set(m,{compile,key,skip});
  }
  function prepareGeometry(enabled){
    if(!enabled){for(const [o,r] of geoOwners)if(o.geometry===r.copy)o.geometry=r.original;return;}
    const seen=new Set();
    scene.traverse(o=>{
      const m=o.material;
      if(o.isPoints&&o.userData?.raT11Bubble&&m?.isPointsMaterial)attachBubble(o,m);
      if(!o.isMesh||!o.geometry?.attributes?.position)return;
      const existing=geoOwners.get(o);
      if(existing&&(o.geometry===existing.original||o.geometry===existing.copy)){o.geometry=existing.copy;seen.add(o);return;}
      if(existing)geoOwners.delete(o);
      const mats=assigned(o),g=o.geometry;
      if(g.attributes.normal||!mats.length||!mats.every(x=>x?.isMeshStandardMaterial&&x.flatShading&&!x.wireframe))return;
      let copy=geoCache.get(g);
      if(!copy){copy=g.clone();copy.computeVertexNormals();geoCache.set(g,copy);}
      o.geometry=copy;geoOwners.set(o,{original:g,copy});seen.add(o);
    });
    for(const [o,r] of geoOwners)if(!seen.has(o)){if(o.geometry===r.copy)o.geometry=r.original;geoOwners.delete(o);}
    const used=new Set([...geoOwners.values()].map(r=>r.original));
    for(const [original,copy] of geoCache)if(!used.has(original)){copy.dispose();geoCache.delete(original);}
  }
  function disposeLocal(){
    prepareGeometry(false);geoOwners.clear();for(const copy of geoCache.values())copy.dispose();geoCache.clear();
    for(const [m,r] of bubbleOwners){m.onBeforeCompile=r.compile;m.customProgramCacheKey=r.key;if(r.skip===undefined)delete m.userData.asciiSkip;else m.userData.asciiSkip=r.skip;m.needsUpdate=true;}bubbleOwners.clear();bubbleGlyph?.dispose();bubbleGlyph=null;
  }
  const ascii=createAsciiConverter(THREE,{mode:'replace',density:3.6,monochrome:false,semanticDensity:true,lightDrivenGlyphs:true,
    resolve(m,o){return o===hero||(heroMap&&m.map&&(m.map===heroMap||m.map.source===heroMap.source))?'skin':m===terrainMat?'stone':o.userData?.asciiMaterial||exact(m)?.kind||extraRule(m)?.kind||'default';},
    resolveShader(m){const rule=exact(m)?.rule;if(rule)return rule;const x=extraRule(m);return x?{...x.rule,fragmentAnchor:x.f}:null;},
    onUnsupported(m,o,reason){
      const key=o.uuid+'|'+m.uuid+'|'+reason;
      const installed=reason==='incompatible shader chunks'?assigned(o).filter(x=>x&&x!==m&&x.type===m.type):[];
      unknown.set(key,{object:o,original:m,installed,diagnostic:{object:o.name||o.type,objectId:o.uuid,material:m.type,materialId:m.uuid,reason,normal:!!o.geometry?.attributes?.normal,flatShading:m.flatShading,wireframe:m.wireframe,vertex:m.vertexShader?.slice(0,240),fragment:m.fragmentShader?.slice(0,240)}});
    }
  });
  const anchor='gl_FragColor = vec4(col, 1.0);';
  if(finalPass.material.fragmentShader.split(anchor).length!==2)throw Error('Three Worlds final grade changed');
  const mono={value:0};finalPass.uniforms.raThreeWorldsMono=mono;
  finalPass.material.fragmentShader='uniform float raThreeWorldsMono;\n'+finalPass.material.fragmentShader.replace(anchor,'gl_FragColor = vec4(mix(col,vec3(dot(col,vec3(0.2126,0.7152,0.0722))),raThreeWorldsMono),1.0);');
  finalPass.material.needsUpdate=true;
  const button=document.createElement('button');button.type='button';button.className='icon-btn';button.id='btnThreeWorldsAscii';
  button.title='ASCII / оригинал (X); Ч/Б (V)';button.setAttribute('aria-label',button.title);
  button.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 17L7 5l5 12M4 12h6M15 7h7M15 12h7M15 17h7"/></svg>';
  const host=document.getElementById('btnFull');if(!host)throw Error('Original HUD anchor missing');host.before(button);
  let nextScan=-Infinity,gray=false;
  function refresh(){mono.value=ascii.enabled&&gray?1:0;button.setAttribute('aria-pressed',String(ascii.enabled));}
  function setEnabled(value){if(value)prepareGeometry(true);ascii.setEnabled(value);bubbleEnabled.value=value?1:0;if(!value)prepareGeometry(false);nextScan=-Infinity;refresh();}
  function toggleMono(){gray=!gray;ascii.setMonochrome(gray);refresh();}
  const key=e=>{if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;if(e.code==='KeyX')setEnabled(!ascii.enabled);else if(e.code==='KeyV'&&ascii.enabled)toggleMono();};
  button.onclick=()=>setEnabled(!ascii.enabled);window.addEventListener('keydown',key);refresh();
  const fx=[FX.uAberr,FX.uGrain,FX.uGlitch,dofH.uniforms.uAmount,dofV.uniforms.uAmount].filter(Boolean);
  function render(raw,seconds){
    // Never cache unsupported no-normal meshes spawned while original mode is active.
    // Re-enable prepares every new geometry before the converter's next scan.
    if(!ascii.enabled){composer.render(raw);return;}
    ascii.update(seconds);if(seconds>=nextScan){nextScan=seconds+.1;prepareGeometry(true);ascii.scan(scene);prune();}
    const saved=fx.map(x=>x.value),strength=bloom.strength;
    try{fx.forEach(x=>x.value=0);bloom.strength=strength*.3;composer.render(raw);}
    finally{fx.forEach((x,i)=>x.value=saved[i]);bloom.strength=strength;}
  }
  const api={render,setEnabled,toggleMono,mode:()=>ascii.enabled?'replace':'original',unsupported:()=>{prune();return [...unknown.values()].map(r=>r.diagnostic);},visibleUnsupported:()=>{prune();return [...unknown.values()].filter(r=>visible(r.object)).map(r=>r.diagnostic);},dispose(){window.removeEventListener('keydown',key);button.remove();ascii.dispose();disposeLocal();unknown.clear();mono.value=0;}};
  window.__realAscii=api;return api;
}
function once(text,anchor,replacement){if(text.split(anchor).length!==2)throw Error('Missing/ambiguous Three Worlds anchor: '+anchor);return text.replace(anchor,()=>replacement);}
export function patchThreeWorldsEntry(html){
  let out=once(html,"import * as THREE from 'three';","import * as THREE from 'three';\nimport {attachThreeWorldsAscii} from './ra-t11/adapters/three-worlds-game.mjs';");
  out=once(out,'function frame(now) {','let raThreeWorlds;\nfunction frame(now) {');
  return once(out,'  composer.render(raw);','  if(!raThreeWorlds)raThreeWorlds=attachThreeWorldsAscii({THREE,scene,hero,terrainMat,composer,FX,dofH,dofV,bloom,finalPass,shaders:{SKY_VERT,SKY_FRAG,WATER_VERT,WATER_FRAG,MIST_VERT,MIST_FRAG,PICK_VERT,PICK_FRAG,SHADE_VERT,SHADE_FRAG,AURA_FRAG,PART_VERT,PART_FRAG,FLY_VERT,FLY_FRAG,FLAME_VERT,FLAME_FRAG,RING_VERT,RING_FRAG,LBEAM_VERT,LBEAM_FRAG,UV_VERT,SHADOW_FRAG,SPRITE_VERT,SPRITE_FRAG,RIB_VERT,RIB_FRAG,HALO_FRAG,BEAM_FRAG}});\n  raThreeWorlds.render(raw,G.time);');
}

export function patchThreeWorldsUnderwater(source){return once(source,'const bubblePoints=new THREE.Points(bubbleGeometry,bubbleMaterial);','const bubblePoints=new THREE.Points(bubbleGeometry,bubbleMaterial);bubblePoints.userData.raT11Bubble=true;');}
