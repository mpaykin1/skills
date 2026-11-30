// The native OCIO worker generates the palette; browser consumes values, not a simulated OCIO engine.
const HEX=Object.freeze({gold:'FFD081',rose:'DB699B',violet:'7954C0',amber:'FF9B42',peach:'FFA28F',black:'000000'});
const checked=new WeakSet();
const decode=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export async function loadDawnColor(bytes,expectedSha256){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength>16384||!/^[0-9a-f]{64}$/.test(expectedSha256))throw Error('color profile bytes/hash');
 const copy=bytes.slice(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',copy)),v=>v.toString(16).padStart(2,'0')).join('');
 if(hash!==expectedSha256)throw Error('color profile hash mismatch');
 const p=JSON.parse(new TextDecoder().decode(copy));
 if(p.schema!=='dawn-ocio-palette-v1'||p.ocio_version!=='2.4.2'||p.config!=='cg-config-v2.2.0_aces-v1.3_ocio-v2.4'||p.source!=='sRGB - Texture'||p.working!=='Linear Rec.709 (sRGB)'||p.display_encoding!=='srgb'||!p.cache_id)throw Error('color profile contract');
 const colors={};for(const [k,h] of Object.entries(HEX)){const v=p.linear_rgb?.[k];if(p.srgb_hex?.[k]!==h||!Array.isArray(v)||v.length!==3||v.some((x,i)=>!Number.isFinite(x)||x<0||x>1||Math.abs(x-decode(parseInt(h.slice(i*2,i*2+2),16)/255))>.0002)||k==='black'&&v.some(x=>x!==0))throw Error('invalid '+k);colors[k]=Object.freeze([...v]);}
 const result=Object.freeze({sha256:hash,colors:Object.freeze(colors)});checked.add(result);return result;
}
export function requireDawnColor(p,expected){if(!checked.has(p)||expected!==undefined&&p.sha256!==expected)throw Error('verified matching Dawn palette required');return p;}
export function dawnColor(THREE,p,key){if(!p)return new THREE.Color('#'+HEX[key]);const rgb=requireDawnColor(p).colors[key];if(!rgb)throw Error('unknown palette color');return new THREE.Color().setRGB(...rgb,THREE.LinearSRGBColorSpace);}
export function dawnArcColor(THREE,p,arc){const c=dawnColor(THREE,p,'gold');return c.lerp(dawnColor(THREE,p,'rose'),smooth(0,.64,arc)).lerp(dawnColor(THREE,p,'violet'),smooth(.55,1,arc));}
