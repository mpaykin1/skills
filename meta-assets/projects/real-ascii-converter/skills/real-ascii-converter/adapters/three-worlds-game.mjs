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
  const weather=m=>m.vertexShader?.includes('gl_PointSize=clamp(uSize*uPixels/max(1.0,-view.z),1.3,65.0);')&&m.fragmentShader?.includes('gl_FragColor=vec4(uColor*(1.0+.6*uGlow),a*uAlpha);');
  const ascii=createAsciiConverter(THREE,{mode:'replace',density:3.6,monochrome:false,semanticDensity:true,lightDrivenGlyphs:true,
    resolve(m,o){return o===hero||(heroMap&&m.map===heroMap)?'skin':m===terrainMat?'stone':o.userData?.asciiMaterial||exact(m)?.kind||(weather(m)?'weather':'default');},
    resolveShader(m){return exact(m)?.rule||(weather(m)?{point:true,glyphOpacity:true,fragmentAnchor:'gl_FragColor=vec4(uColor*(1.0+.6*uGlow),a*uAlpha);'}:null);},
    onUnsupported(m,o,reason){
      const key=o.uuid+'|'+m.uuid+'|'+reason;
      const installed=reason==='incompatible shader chunks'?assigned(o).filter(x=>x&&x!==m&&x.type===m.type):[];
      unknown.set(key,{object:o,original:m,installed,diagnostic:{object:o.name||o.type,objectId:o.uuid,material:m.type,materialId:m.uuid,reason,vertex:m.vertexShader?.slice(0,240),fragment:m.fragmentShader?.slice(0,240)}});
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
  function setEnabled(value){ascii.setEnabled(value);nextScan=-Infinity;refresh();}
  function toggleMono(){gray=!gray;ascii.setMonochrome(gray);refresh();}
  const key=e=>{if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;if(e.code==='KeyX')setEnabled(!ascii.enabled);else if(e.code==='KeyV'&&ascii.enabled)toggleMono();};
  button.onclick=()=>setEnabled(!ascii.enabled);window.addEventListener('keydown',key);refresh();
  const fx=[FX.uAberr,FX.uGrain,FX.uGlitch,dofH.uniforms.uAmount,dofV.uniforms.uAmount].filter(Boolean);
  function render(raw,seconds){
    ascii.update(seconds);if(seconds>=nextScan){nextScan=seconds+.1;ascii.scan(scene);prune();}
    if(!ascii.enabled){composer.render(raw);return;}
    const saved=fx.map(x=>x.value),strength=bloom.strength;
    try{fx.forEach(x=>x.value=0);bloom.strength=strength*.3;composer.render(raw);}
    finally{fx.forEach((x,i)=>x.value=saved[i]);bloom.strength=strength;}
  }
  const api={render,setEnabled,toggleMono,mode:()=>ascii.enabled?'replace':'original',unsupported:()=>{prune();return [...unknown.values()].map(r=>r.diagnostic);},visibleUnsupported:()=>{prune();return [...unknown.values()].filter(r=>visible(r.object)).map(r=>r.diagnostic);},dispose(){window.removeEventListener('keydown',key);button.remove();ascii.dispose();unknown.clear();mono.value=0;}};
  window.__realAscii=api;return api;
}
function once(text,anchor,replacement){if(text.split(anchor).length!==2)throw Error('Missing/ambiguous Three Worlds anchor: '+anchor);return text.replace(anchor,()=>replacement);}
export function patchThreeWorldsEntry(html){
  let out=once(html,"import * as THREE from 'three';","import * as THREE from 'three';\nimport {attachThreeWorldsAscii} from './ra-t11/adapters/three-worlds-game.mjs';");
  out=once(out,'function frame(now) {','let raThreeWorlds;\nfunction frame(now) {');
  return once(out,'  composer.render(raw);','  if(!raThreeWorlds)raThreeWorlds=attachThreeWorldsAscii({THREE,scene,hero,terrainMat,composer,FX,dofH,dofV,bloom,finalPass,shaders:{SKY_VERT,SKY_FRAG,WATER_VERT,WATER_FRAG,MIST_VERT,MIST_FRAG,PICK_VERT,PICK_FRAG,SHADE_VERT,SHADE_FRAG,AURA_FRAG,PART_VERT,PART_FRAG,FLY_VERT,FLY_FRAG,FLAME_VERT,FLAME_FRAG,RING_VERT,RING_FRAG,LBEAM_VERT,LBEAM_FRAG,UV_VERT,SHADOW_FRAG,SPRITE_VERT,SPRITE_FRAG,RIB_VERT,RIB_FRAG,HALO_FRAG,BEAM_FRAG}});\n  raThreeWorlds.render(raw,G.time);');
}
