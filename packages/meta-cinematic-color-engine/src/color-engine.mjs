// META original grading GLSL, input scene-linear RGB; no display transform.
export const profiles = Object.freeze({
 horror:[[-.2,.18,.14],[-.1,.12,.07],[.30,.06,-.28],[.02,1.22,1.19,.30]],
 elven:[[-.25,.18,.12],[-.1,.26,.13],[.31,.19,-.18],[.14,1.35,1.08,.23]],
 cyberpunk:[[.12,-.2,.43],[.28,-.17,.32],[.20,.14,.36],[.05,1.7,1.23,.25]],
 egypt:[[.22,-.08,-.25],[.28,.08,-.28],[.4,.24,-.15],[.16,1.42,1.12,.25]],
 steampunk:[[.08,-.04,-.12],[.28,.06,-.19],[.38,.14,-.14],[-.04,1.32,1.23,.35]],
 winter:[[-.28,.02,.38],[-.16,.13,.28],[.10,.13,.27],[.24,1.12,1.05,.2]],
 fantasy:[[.13,-.2,.21],[.13,-.02,.25],[.29,.02,-.1],[-.06,1.42,1.18,.3]]
});
export const colorGLSL = `
float metaLum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 metaGrade(vec3 c,vec3 shadows,vec3 mids,vec3 highs,vec4 settings){
 c=max(c,vec3(0.))*exp2(settings.x);float y=metaLum(c);
 float s=1.-smoothstep(.025,.36,y),h=smoothstep(.3,1.1,y),m=max(0.,1.-s-h);
 c*=exp2(shadows*s+mids*m+highs*h);y=metaLum(c);
 c=max(mix(vec3(y),c,settings.y),vec3(0.));
 return pow(c,vec3(settings.z))*pow(.18,1.-settings.z);
}`;
// Dependency injection uses the host's pinned, real Three.js and pmndrs/postprocessing.
// Add effect in the existing HDR chain BEFORE its single tone mapping/output stage.
export function createColorEffect(THREE, POST, initial='horror'){
 const {Effect,BlendFunction}=POST;
 const {Uniform,Vector3,Vector4}=THREE;
 const u=new Map([['metaSh',new Uniform(new Vector3())],['metaMi',new Uniform(new Vector3())],['metaHi',new Uniform(new Vector3())],['metaCfg',new Uniform(new Vector4())],['metaStrength',new Uniform(1)]]);
 const fx=new Effect('MetaCinematicColor',colorGLSL+`
 uniform vec3 metaSh,metaMi,metaHi;uniform vec4 metaCfg;uniform float metaStrength;
 void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){
 outputColor=vec4(mix(inputColor.rgb,metaGrade(inputColor.rgb,metaSh,metaMi,metaHi,metaCfg),metaStrength),inputColor.a);
 }`,{blendFunction:BlendFunction.NORMAL,uniforms:u});
 let current=profiles[initial]??profiles.horror,target=current;
 function apply(a){['metaSh','metaMi','metaHi','metaCfg'].forEach((n,i)=>u.get(n).value.fromArray(a[i]));}
 apply(current);
 return {effect:fx,setProfile(name){if(!Object.hasOwn(profiles,name))throw Error('Unknown profile');target=profiles[name];},
 setStrength(v){if(!Number.isFinite(v))throw Error('Invalid strength');u.get('metaStrength').value=Math.max(0,Math.min(1,v));},
 update(dt){const k=1-Math.exp(-Math.max(0,Math.min(.1,dt))*4);current=current.map((a,i)=>a.map((v,j)=>v+(target[i][j]-v)*k));apply(current);},dispose(){fx.dispose();}};
}
