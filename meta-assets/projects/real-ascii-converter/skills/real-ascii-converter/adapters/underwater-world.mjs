// T4: model-space ASCII adapter for the original Sunken City (Three.js r160).
// Source blob 91cf572254d5350987b0fa836e0315f58a36b3cc; underwater-runtime.js blob 8c594251efcb62563693f185d04dc3a8e59713e1.
// Candidate only: visual/mobile/performance checks and separate publication are required.
// Original geometry, GLBs, physics, animation mixers, input and composer remain untouched.
import { createAsciiConverter } from '../three-ascii.mjs';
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

export function attachUnderwaterAscii({THREE, scene, hero, terrainMat, composer, FX, dofH, dofV, bloom, shaders}) {
  const unknown = new Map();
  const exact = (material) => RULES.find(({v,f}) => material.vertexShader === shaders[v] && material.fragmentShader === shaders[f]);
  const converter = createAsciiConverter(THREE, {
    mode: 'replace', density: 3.6, monochrome: false, semanticDensity: true, lightDrivenGlyphs: true,
    resolve(material, object) {
      if (object === hero) return 'skin';
      if (material === terrainMat) return 'stone';
      return object.userData?.asciiMaterial || exact(material)?.kind || 'default';
    },
    resolveShader(material) { return exact(material)?.rule || null; },
    onUnsupported(material,object,reason) {
      unknown.set(material.uuid+'|'+reason,{reason, type:material.type, name:object.name||object.type, vertex:material.vertexShader?.slice(0,160), fragment:material.fragmentShader?.slice(0,160)});
    }
  });
  let nextScan = -Infinity, monochrome = false;
  const monoUniform = {value:0};
  const grade = composer.passes.find(p=>p.uniforms===FX);
  const gradeAnchor = 'gl_FragColor = vec4(col, 1.0);';
  if (!grade || !grade.material.fragmentShader.includes(gradeAnchor)) throw new Error('Sunken City final grade changed');
  grade.uniforms.raUnderwaterMono = monoUniform;
  grade.material.fragmentShader = 'uniform float raUnderwaterMono;\n'+grade.material.fragmentShader.replace(gradeAnchor,'gl_FragColor = vec4(mix(col,vec3(dot(col,vec3(0.2126,0.7152,0.0722))),raUnderwaterMono),1.0);');
  grade.material.needsUpdate = true;
  const button = document.createElement('button');
  button.type='button'; button.className='icon-btn'; button.id='btnUnderwaterAscii';
  button.title='ASCII / оригинал (X); Ч/Б (V)'; button.setAttribute('aria-label',button.title);
  button.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 17L7 5l5 12M4 12h6M15 7h7M15 12h5M15 17h7"/></svg>';
  const fullscreen = document.getElementById('v5Full');
  if (!fullscreen) throw new Error('Underwater game controls are missing');
  fullscreen.after(button);
  const updateButton=()=>{button.setAttribute('aria-pressed',String(converter.enabled));monoUniform.value=converter.enabled&&monochrome?1:0;};
  function toggle(){converter.setEnabled(!converter.enabled);nextScan=-Infinity;updateButton();}
  function toggleMono(){monochrome=!monochrome;converter.setMonochrome(monochrome);updateButton();}
  button.addEventListener('click',toggle);
  const keyboard=(event)=>{if(event.repeat||event.altKey||event.ctrlKey||event.metaKey||event.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;if(event.code==='KeyX')toggle();else if(event.code==='KeyV'&&converter.enabled)toggleMono();};
  window.addEventListener('keydown',keyboard);
  updateButton();
  const uniforms=[FX.uAberr,FX.uGrain,FX.uGlitch,dofH.uniforms.uAmount,dofV.uniforms.uAmount].filter(Boolean);
  function render(raw, seconds){
    converter.update(seconds);
    if(seconds>=nextScan){nextScan=seconds+.1;converter.scan(scene);}
    if(!converter.enabled){composer.render(raw);return;}
    const values=uniforms.map(u=>u.value), strength=bloom.strength;
    try {uniforms.forEach(u=>u.value=0);bloom.strength=strength*.3;composer.render(raw);}
    finally {uniforms.forEach((u,i)=>u.value=values[i]);bloom.strength=strength;}
  }
  const api={render,toggle,toggleMono,mode:()=>converter.enabled?'replace':'original',unsupported:()=>Array.from(unknown.values()),dispose(){window.removeEventListener('keydown',keyboard);button.remove();converter.dispose();monoUniform.value=0;}};
  window.__realAscii=api;
  return api;
}

function replaceOnce(text,anchor,replacement){
  if(text.split(anchor).length!==2)throw new Error('Missing or ambiguous Sunken City anchor: '+anchor);
  return text.replace(anchor,()=>replacement);
}
// Apply only to a COPY of underwater-world/index.html. Keep its original relative asset paths.
export function patchUnderwaterEntry(html,adapterURL){
  if(typeof adapterURL!=='string'||!adapterURL||/["'\r\n]/.test(adapterURL))throw new Error('Invalid adapter URL');
  const bindings=[...new Set(RULES.flatMap(r=>[r.v,r.f]))].join(',');
  let out=replaceOnce(html,"import * as THREE from 'three';","import * as THREE from 'three';"+'\nimport { attachUnderwaterAscii } from '+JSON.stringify(adapterURL)+';');
  out=replaceOnce(out,"function frame(now) {",'let raUnderwaterAdapter;\n'+"function frame(now) {");
  return replaceOnce(out,"  composer.render(raw);",'  if(!raUnderwaterAdapter) raUnderwaterAdapter=attachUnderwaterAscii({THREE,scene,hero,terrainMat,composer,FX,dofH,dofV,bloom,shaders:{'+bindings+'}});\n  raUnderwaterAdapter.render(raw,performance.now()/1000);');
}
// Tag the existing loaded GLB meshes and seabed, without altering animation clips, transforms or assets.
export function patchUnderwaterRuntime(source){
  const modelAnchor="obj.rotation.y=rotation;parent.add(obj);";
  const tagged="obj.traverse(part=>{if(part.isMesh){part.userData.asciiMaterial=/fish|manta|angler|seahorse|helmet/.test(name)?'skin':/kelp|coral|grass/.test(name)?'foliage':'stone';}});"+modelAnchor;
  const bedAnchor="group.add(new THREE.Mesh(geo,mat));";
  // glTF without normals uses Three.js flat shading. Keep that material flag and
  // prepare geometry once per loaded prototype for the glyph projection.
  const loadAnchor = 'bb.getSize(dims);object.scale.multiplyScalar(2/Math.max(.1,dims.x,dims.y,dims.z));';
  const withNormals = replaceOnce(source, loadAnchor, loadAnchor + `
    object.traverse(part => {
      if (part.isMesh && !part.geometry.getAttribute('normal')) {
        part.geometry.computeVertexNormals();
      }
    });`);
  return replaceOnce(replaceOnce(withNormals,modelAnchor,tagged),bedAnchor,"const seabedMesh=new THREE.Mesh(geo,mat);seabedMesh.userData.asciiMaterial='stone';group.add(seabedMesh);");
}
