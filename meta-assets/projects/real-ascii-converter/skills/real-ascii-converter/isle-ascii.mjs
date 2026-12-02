// Inserted into the untouched pinned game, before the original frame loop.
hero.userData.asciiMaterial = 'skin';
const raUnsupported = new Map();
const ascii = createAsciiConverter(THREE, {
  mode: 'replace', density: 3.6, monochrome: true, semanticDensity: true,
  lightDrivenGlyphs: true, paper: 0.015, ink: 1.5,
  resolve(material, object) {
    const v=material.vertexShader||'', f=material.fragmentShader||'';
    if (object===hero) return 'skin';
    if (v===SKY_VERT||v.includes('varying vec3 vD; void main(){ vD=position;')) return 'sky';
    if (v===WATER_VERT||f.includes('streak * edge * uA')) return 'water';
    if (v===PRECIP_VERT) return 'weather';
    if (v===FLAME_VERT) return 'fire';
    if (v===MIST_VERT||f.includes('uFogAmt*smoothstep')||v===SHADE_VERT||f.includes('gl_FragColor=vec4(s.rgb*uBright,vA*uAlpha);')) return 'smoke';
    if (v.includes('attribute vec2 aScl; uniform float uH,uTime')) return 'foliage';
    if (material===terrainMat||v===AG_GROUND_V||v.includes('attribute vec3 aCol; attribute float aEm; attribute float aAo;')) return 'stone';
    return object.userData?.asciiMaterial||'default';
  },
  onUnsupported(m,o,reason){const k=m.uuid+'|'+reason;if(!raUnsupported.has(k))raUnsupported.set(k,{material:m.type,object:o.name||o.type,reason,vertex:m.vertexShader?.slice(0,120),visible:o.visible});},
  resolveShader(material) {
    const v=material.vertexShader, f=material.fragmentShader;
    const surface=(vertexAnchor,fragmentAnchor,position='position',normal='vec3(0.0,0.0,1.0)',opts={})=>({vertexAnchor,fragmentAnchor,position,normal,...opts});
    const point=(fragmentAnchor,glyphIndex='min(3.0,raCount-1.0)')=>({point:true,glyphOpacity:true,fragmentAnchor,glyphIndex});
    if(v===SKY_VERT)return surface('vDir = position;','gl_FragColor = vec4(col, 1.0);','position','vec3(0.0,0.0,1.0)',{sky:true});
    if(v.includes('varying vec3 vD; void main(){ vD=position;'))return surface('vD=position;','gl_FragColor=vec4(col,1.);','position','vec3(0.0,0.0,1.0)',{sky:true});
    if(v===AG_GROUND_V)return surface('vW=p+aPos;','gl_FragColor=vec4(o,1.);','vW','vec3(0.0,1.0,0.0)',{average:['tAtlas','tAnim','tAuto']});
    if(v===PART_VERT||v===FLY_VERT)return point('gl_FragColor = vec4(vColor, a);');
    if(v===PRECIP_VERT)return point('gl_FragColor = vec4(uColor, a);','uShape > 0.5 && uShape < 1.5 ? 4.0 : 3.0');
    if(v===FLAME_VERT)return surface('vUv = uv;','gl_FragColor = vec4(col * (2.0 + 3.0 * uLevel), 1.0);','vec3(position.xy*uSize,0.0)');
    if(f.includes('streak * edge * uA'))return surface('vUv = uv;','gl_FragColor = vec4(vec3(0.55, 0.8, 1.0) * streak * edge * uA, 1.0);');
    if(f.includes('gl_FragColor=vec4(s.rgb*uBright,vA*uAlpha);'))return {...point('gl_FragColor=vec4(s.rgb*uBright,vA*uAlpha);'),copyAsShaderMaterial:true};
    if(v===MIST_VERT)return surface('vWorld = wp.xyz;','gl_FragColor = vec4(uColor, a);','vWorld','vec3(0.0,1.0,0.0)',{glyphOpacity:true});
    if(v===WATER_VERT)return surface('vWorld = wp.xyz;','gl_FragColor = vec4(col, alpha);','vWorld','vec3(0.0,1.0,0.0)',{average:['uTex']});
    if(v===SHADE_VERT)return surface('vUv = uv;',f.includes('gl_FragColor = vec4(col, a);')?'gl_FragColor = vec4(col, a);':'gl_FragColor = vec4(c, a);','vec3(position.xy*s,0.0)','vec3(0.0,0.0,1.0)',{glyphOpacity:true,densityScale:2.1});
    if(v===PICK_VERT)return surface('vAlive = aAlive;','gl_FragColor = vec4(c.rgb * (1.0 + uGlow * l * l * 3.0), 1.0);','vec3(position.xy*s,0.0)','vec3(0.0,0.0,1.0)',{average:['uMap'],densityScale:2.0});
    if(v===SPRITE_VERT)return surface('vCol = aCol;','gl_FragColor = vec4(t.rgb * vCol.rgb + t.rgb * vCol.a * (0.4 + l * l * 3.0), 1.0);','vec3(position.xy*aSize,0.0)','vec3(0.0,0.0,1.0)',{average:['uMap'],densityScale:1.5});
    if(v.includes('attribute vec3 aCol; attribute float aEm; attribute float aAo;'))return surface('vW=wp.xyz;','gl_FragColor=vec4(oc+em*(1.-fg*.62),1.);','position','normal');
    if(v.includes('vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);')&&f.includes('uniform sampler2D tSheet'))return surface('vW=w;','gl_FragColor=vec4(applyFog(lit,em,vW),1.);','vec3(position.xy*uSize,0.0)');
    if(v.includes('attribute float aLayer; attribute vec3 aOff;')&&f.includes('uniform sampler2D tStack'))return surface('vW=w.xyz;','gl_FragColor=vec4(applyFog(lit,em,vW),1.);','position+aOff','vec3(0.0,1.0,0.0)',{average:['tStack']});
    if(v.includes('vW=w.xyz;')&&f.includes('gl_FragColor=vec4(uFogCol*1.1+vec3(.02),a);'))return surface('vW=w.xyz;','gl_FragColor=vec4(uFogCol*1.1+vec3(.02),a);','vW','vec3(0.0,1.0,0.0)',{glyphOpacity:true});
    if(v.includes('vW=w.xyz;')&&f.includes('gl_FragColor=vec4(uFogCol*1.5+vec3(.05),a);'))return surface('vW=w.xyz;','gl_FragColor=vec4(uFogCol*1.5+vec3(.05),a);','vW','vec3(0.0,1.0,0.0)',{glyphOpacity:true});
    if(v.includes('attribute vec2 aScl; uniform float uH,uTime')&&f.includes('gl_FragColor=vec4(applyFog(c,em*(uType>1.5?1.:0.),vW),1.);'))return surface('vW=wp;','gl_FragColor=vec4(applyFog(c,em*(uType>1.5?1.:0.),vW),1.);','vec3(position.xy*aScl.x*uH,0.0)');
    if(v.includes('vW=w.xyz;')&&f.includes('gl_FragColor=vec4(col,1.);')&&f.includes('uSeed,uDark,uScale'))return surface('vW=w.xyz;','gl_FragColor=vec4(col,1.);','position','normal');
    if(v.includes('vW=w.xyz;')&&f.includes('gl_FragColor=vec4(applyFog(lit,vec3(0.),vW),uOp);'))return surface('vW=w.xyz;','gl_FragColor=vec4(applyFog(lit,vec3(0.),vW),uOp);','position','vec3(0.0,1.0,0.0)',{average:['tDecal'],glyphOpacity:true});
    if(f.includes('gl_FragColor=vec4(uCol,a);')&&v.includes('gl_PointSize'))return point('gl_FragColor=vec4(uCol,a);');
    if(f.includes('gl_FragColor=vec4(.55,.68,.85,vA);')&&v.includes('gl_PointSize'))return point('gl_FragColor=vec4(.55,.68,.85,vA);');
    if(f.includes('gl_FragColor=vec4(vC*2.,vA);')&&v.includes('gl_PointSize'))return point('gl_FragColor=vec4(vC*2.,vA);');
    return null;
  },
});
// Reuse the original final grade; no extra pass or framebuffer.
const raFinalMono = {value:1};
finalPass.uniforms.raFinalMono=raFinalMono;
finalPass.material.fragmentShader='uniform float raFinalMono;\n'+finalPass.material.fragmentShader.replace('gl_FragColor = vec4(col, 1.0);','gl_FragColor = vec4(mix(col,vec3(dot(col,vec3(0.2126,0.7152,0.0722))),raFinalMono),1.0);');
finalPass.material.needsUpdate=true;
const raAsciiOnly = __RA_ASCII_ONLY__;
const asciiControls=document.createElement('div');
Object.assign(asciiControls.style,{position:'fixed',zIndex:101,bottom:'max(8px, env(safe-area-inset-bottom))',left:'50%',transform:'translateX(-50%)',display:'flex',gap:'6px'});
function graphicsButton(label,shortcut,text,active){const b=document.createElement('button');b.type='button';b.title=`${label} (${shortcut})`;b.textContent=text;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(active));Object.assign(b.style,{minHeight:'44px',padding:'0 10px',background:'#15161ff2',color:'#f7e4bd',border:'1px solid #aa9871',borderRadius:'4px',touchAction:'manipulation'});asciiControls.append(b);return b;}
const asciiButton=raAsciiOnly?null:graphicsButton('Графика ASCII','X','ASCII',true);
const monoButton=graphicsButton('Чёрно-белая графика','G','Ч/Б',true);
let monochromeSelected=true;
function refreshGraphicsMode(){ascii.setMonochrome(monochromeSelected);raFinalMono.value=ascii.enabled&&monochromeSelected?1:0;monoButton.hidden=!ascii.enabled;monoButton.setAttribute('aria-pressed',String(monochromeSelected));if(asciiButton){asciiButton.setAttribute('aria-pressed',String(ascii.enabled));asciiButton.textContent=ascii.enabled?'ASCII':'Оригинал';}}
if(asciiButton)asciiButton.addEventListener('click',()=>{ascii.setEnabled(!ascii.enabled);refreshGraphicsMode();});
monoButton.addEventListener('click',()=>{monochromeSelected=!monochromeSelected;refreshGraphicsMode();});
addEventListener('keydown',event=>{if(event.repeat||event.altKey||event.ctrlKey||event.metaKey)return;if(event.code==='KeyX'&&asciiButton)asciiButton.click();if(event.code==='KeyG'&&ascii.enabled)monoButton.click();});
document.body.append(asciiControls);
let nextAsciiScan=0;
function refreshAscii(){
  ascii.update(G.time);
  // Preserve existing post-process passes; suppress only the settings that smear/flicker glyphs.
  if(ascii.enabled){FX.uAberr.value=0;FX.uGrain.value=0;FX.uGlitch.value=0;dofH.uniforms.uAmount.value=0;dofV.uniforms.uAmount.value=0;bloom.strength*=.3;}
  if(G.time<nextAsciiScan)return;nextAsciiScan=G.time+.1;ascii.scan(scene);
}
// Diagnostic hook: no new game update or rendering pass.
window.__realAscii={version:'0.7.2',mode:()=>ascii.enabled?'replace':'original',unsupported:()=>[...raUnsupported.values()],density:3.6};
