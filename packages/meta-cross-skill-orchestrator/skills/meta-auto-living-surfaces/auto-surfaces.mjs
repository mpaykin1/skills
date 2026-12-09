import {livingSurfacesGLSL,createLivingSurfaceTexture} from './surfaces.mjs';
// Scene semantic detection, no image recognition or assumptions from color alone.
const defs=[
 ['water', /\b(water|sea|ocean|rivers?|lakes?|ponds?|puddles?|pool)\b|вода|воды|река|реки|море|озер|луж|бассейн/u, [0.055,0.095],.40,.20,'xz',0],
 ['waterfall', /\b(waterfalls?|cascades?|fountains?|streamfall)\b|водопад|каскад|фонтан/u,[0,-.65],.48,.20,'xy',0],
 ['lava', /\b(lava|magma|molten|smelt)\b|лава|лавы|магма|расплав/u,[.02,-.10],.28,.40,'xz',1],
 ['portal', /\b(portals?|barriers?|forcefield|energy field)\b|портал|магический барьер|силовое поле/u,[.09,-.12],.43,.32,'xy',1],
 ['rune', /\b(runes?|magic glyph|sigils?|magic seal)\b|руна|руны|магический знак/u,[.03,.04],.65,.22,'local',1],
 ['ice', /\b(ice|frozen|glacier|icicle)\b|лёд|лед|льдин|сосуль|ледник/u,[.012,.018],.30,.12,'local',0],
 ['crystal', /\b(crystals?|gems?|bioluminescen\w*|glowing vein)\b|кристалл|самоцвет|биолюмин|светящиес/u,[.025,.035],.40,.18,'local',1],
 ['wet', /\b(wet|damp|wet stone|wet rock|wet glass)\b|мокр|влажн/u,[.02,.035],.42,.10,'local',0],
 ['reflection', /\b(underwater light|caustic|pool reflection)\b|каустик|подводный свет/u,[.04,.09],.40,.15,'local',0],
 ['metal', /\b(metal|steel|copper|silver|gold|armor|armour|chrome)\b|металл|сталь|медь|броня/u,[.015,.02],.45,.045,'local',0],
 ['atmosphere', /\b(fog|mist|smoke|cloud|dust|sandstorm|steam)\b|туман|дым|облак|пыль|пар\b/u,[.045,.02],.20,.15,'volume',0],
 ['fire', /\b(fire|flame|torch|ember)\b|огонь|пламя|факел|уголёк/u,[0,-.7],.55,.30,'volume',1],
 ['sand', /\b(sand drift|drifting sand|quicksand|sand dune)\b|зыбучий песок|бархан|песчаная волна/u,[.12,.02],.27,.07,'xz',0],
 ['snow', /\b(blowing snow|snow drift|spindrift)\b|позёмка|метель/u,[.16,.03],.30,.08,'volume',0]
];
const byPriority=['waterfall','lava','portal','rune','reflection','crystal','ice','wet','water','metal','atmosphere','fire','sand','snow'];
export const profiles=Object.freeze(Object.fromEntries(defs.map(([id,_,flow,scale,strength,space,emissive],i)=>[id,Object.freeze({id,index:i+1,flow:Object.freeze(flow),scale,strength,space,emissive:!!emissive})])));
const patterns=new Map(defs.map(([id,rx])=>[id,rx]));
const clean=s=>String(s??'').replace(/([a-z])([A-Z])/g,'$1 $2').normalize('NFKC').toLowerCase().replace(/[_./:\\-]+/g,' ').trim();
const tokens=(o)=>[o?.name,o?.role,o?.semantic,o?.materialType,o?.userData?.role,o?.userData?.semantic,o?.userData?.materialType].map(clean).filter(Boolean);
const locked=/\b(ui|hud|collider|collision|navmesh|hitbox|character|hero|npc|player|skeleton|sprite|proxy|helper|weapon|hands)\b|персонаж|коллайдер|интерфейс|герой|игрок/u;
const dry=/\b(dry|matte|unlit|static|water bottle|water tank|water wheel|water pipe|water pump|water tap|water valve)\b|сухой|сухая|матовый|водяное колесо/u;
function protectedObject(o){for(let p=o;p;p=p.parent){const d=p.userData??{};if(p.isSkinnedMesh||d.noDeformation||d.protected||d.livingSurfaces===false||d.isCharacter||d.collider||locked.test(tokens(p).join(' ')))return true;}return false;}
export function classifySurface(object,material={}){
 const od=object?.userData??{},md=material?.userData??{};if(!object||protectedObject(object)||md.livingSurfaces===false||md.protected)return {status:'excluded',reason:'protected'};
 const explicit=md.livingSurfaceProfile??od.livingSurfaceProfile;
 if(explicit==='none')return {status:'excluded',reason:'explicit-none'};
 if(explicit!=null)return profiles[explicit]?{status:'eligible',profile:profiles[explicit],source:'explicit'}:{status:'unknown',reason:'unknown-profile'};
 const mt=tokens(material).join(' '),ot=tokens(object).join(' ');if(locked.test(mt)||dry.test(mt)||dry.test(ot))return {status:'excluded',reason:'static-or-protected'};
 // Specific material role takes precedence; generic material names fall back to object role.
 for(const [str,source] of [[mt,'material'],[ot,'object']]){if(!str)continue;const matches=byPriority.filter(id=>patterns.get(id).test(str));if(matches.length){return {status:'eligible',profile:profiles[matches[0]],source};}}
 return {status:'unknown',reason:'no-semantic-evidence'};
}
export function scanScene(root){const entries=[];const seen=new Set();function visit(o){if(!o||seen.has(o))return;seen.add(o);if(o.isMesh||o.isPoints||o.isSprite||o.material){const materials=Array.isArray(o.material)?o.material:[o.material];materials.forEach((m,slot)=>entries.push({object:o,material:m,slot,...classifySurface(o,m)}));}}if(typeof root?.traverse==='function')root.traverse(visit);else{const stack=Array.isArray(root)?[...root]:[root];while(stack.length){const o=stack.pop();if(!o||seen.has(o))continue;visit(o);if(o.children)stack.push(...o.children);}}return entries;}
// One native shader adapter: no second renderer, no framebuffer/postfilter.
// Coordinates and masks are local for solid objects; world coordinates for horizontal fluids.
export function createAutoLivingSurfaces(THREE, {clock,customBind}={}){
 if(!THREE||typeof THREE.DataTexture!=='function')throw Error('Three.js module required');
 const atlas=createLivingSurfaceTexture(THREE),time={value:0},owned=new Map(),materialCache=new Map();let disposed=false;
 const vertexDecl='varying vec3 vAutoLSLocal; varying vec3 vAutoLSWorld;';
 const chunk=`vAutoLSLocal=transformed; vec4 alsPos=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nalsPos=instanceMatrix*alsPos;\n#endif\nvAutoLSWorld=(modelMatrix*alsPos).xyz;`;
 const fragmentDecl=`${vertexDecl}\nuniform float uAutoLSTime;\nuniform vec2 uAutoLSFlow;\nuniform float uAutoLSScale,uAutoLSStrength,uAutoLSSpace,uAutoLSEmission;\n${livingSurfacesGLSL}`;
 const shading=`vec3 alsP=uAutoLSSpace==0.0?vAutoLSWorld:vAutoLSLocal; vec2 alsQ=uAutoLSSpace==0.0?alsP.xz:alsP.xy; if(uAutoLSSpace==2.0){vec3 alsN=normalize(cross(dFdx(alsP),dFdy(alsP)));alsQ=abs(alsN.y)>0.6?alsP.xz:(abs(alsN.x)>abs(alsN.z)?alsP.zy:alsP.xy);} float alsC=lsCaustic(alsQ,uAutoLSTime,uAutoLSFlow,uAutoLSScale);float alsG=lsGlint(alsQ,uAutoLSTime,uAutoLSFlow,uAutoLSScale);float alsEffect=mix(alsG,alsC,uAutoLSEmission);`;
 function attach(o,m,p){if(p.space==='volume'||p.id==='reflection'||o.isPoints||o.isSprite||o.isBatchedMesh)return null;
 // Existing custom hooks and native water shaders require the renderer-specific adapter, never replace them.
 if(!(m?.isMeshStandardMaterial||m?.isMeshPhysicalMaterial)||m.isShaderMaterial||m.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile||m.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey)return null;
 const cached=materialCache.get(m)?.get(p.id);if(cached)return cached;const clone=m.clone();const previous=clone.onBeforeCompile;clone.onBeforeCompile=function(shader,renderer){previous.call(this,shader,renderer);if(!shader.vertexShader.includes('#include <project_vertex>')||!shader.fragmentShader.includes('#include <emissivemap_fragment>'))throw Error('Auto Living Surfaces: unsupported shader chunks');Object.assign(shader.uniforms,{uCausticAtlas:{value:atlas},uAutoLSTime:time,uAutoLSFlow:{value:new THREE.Vector2(...p.flow)},uAutoLSScale:{value:p.scale},uAutoLSStrength:{value:p.strength},uAutoLSSpace:{value:p.space==='xz'?0:p.space==='xy'?1:2},uAutoLSEmission:{value:p.emissive?1:0}});shader.vertexShader=vertexDecl+'\n'+shader.vertexShader.replace('#include <project_vertex>',chunk+'\n#include <project_vertex>');shader.fragmentShader=fragmentDecl+'\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+shading+'\n totalEmissiveRadiance += diffuseColor.rgb * alsEffect * uAutoLSStrength * uAutoLSEmission; diffuseColor.rgb *= 1.0+alsEffect*uAutoLSStrength*(1.0-uAutoLSEmission);');};clone.customProgramCacheKey=()=>`auto-ls-v1:${p.id}`;clone.needsUpdate=true;if(!materialCache.has(m))materialCache.set(m,new Map());materialCache.get(m).set(p.id,clone);return clone;}
 function update(seconds=clock?.getElapsedTime?.()){if(disposed)return;if(Number.isFinite(seconds))time.value=seconds;}
 function apply(root){if(disposed)throw Error('disposed');const entries=scanScene(root);const results=[];for(const e of entries){const {object:o,material:m,slot,profile}=e;const existing=owned.get(o)?.get(slot);if(existing){results.push({...e,status:'applied',profile:existing.profile});continue;}if(e.status!=='eligible'){results.push(e);continue;}const clone=attach(o,m,profile);if(clone){const arr=Array.isArray(o.material)?o.material.slice():null;if(arr){arr[slot]=clone;o.material=arr;}else o.material=clone;if(!owned.has(o))owned.set(o,new Map());owned.get(o).set(slot,{original:m,clone,profile});results.push({...e,status:'applied'});}else if(typeof customBind==='function'){const binding=customBind(e,{atlas,time,glsl:livingSurfacesGLSL});if(binding&&typeof binding.dispose==='function'){if(!owned.has(o))owned.set(o,new Map());owned.get(o).set(slot,{original:m,profile,binding});results.push({...e,status:'applied'});}else results.push({...e,status:'adapter-required'});}else results.push({...e,status:'adapter-required'});}
 const count=status=>new Set(results.filter(e=>e.status===status).map(e=>e.object)).size;return {objects:new Set(entries.map(e=>e.object)).size,eligible:new Set(results.filter(e=>['applied','adapter-required','eligible'].includes(e.status)).map(e=>e.object)).size,applied:count('applied'),pending:count('adapter-required'),unknown:count('unknown'),excluded:count('excluded'),materialSlots:entries.length,results};}
 function dispose(){if(disposed)return;for(const [o,slots] of owned){for(const [slot,b] of slots){if(b.binding)b.binding.dispose();else{if(Array.isArray(o.material)){if(o.material[slot]===b.clone){const a=o.material.slice();a[slot]=b.original;o.material=a;}}else if(o.material===b.clone)o.material=b.original;}}}for(const map of materialCache.values())for(const clone of map.values())clone.dispose();materialCache.clear();owned.clear();atlas.dispose();disposed=true;}
 return {apply,update,dispose,atlas,time};
}
// Native WebGL2: build deterministic semantic material dispatch once at scene compilation.
export function compileMaterialRoutes(materials){const ids=new Set();for(const m of materials){if(!Number.isSafeInteger(m.id)||m.id<0||ids.has(m.id))throw Error('invalid or duplicate material id');ids.add(m.id);}const results=materials.map(m=>({id:m.id,...classifySurface({name:m.name,userData:m.userData??{}},m)}));const lines=results.filter(e=>e.status==='eligible').map(e=>{if(!Number.isSafeInteger(e.id)||e.id<0)throw Error('invalid material id');return `if(m==${e.id})return ${e.profile.index};`;});return {results,glsl:`int autoSurfaceProfile(int m){${lines.join('')}return 0;}`};}
