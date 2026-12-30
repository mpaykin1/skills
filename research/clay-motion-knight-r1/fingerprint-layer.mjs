export const printsControl={value:1};
const materials=[];
const fingerprintGLSL=`
float mpHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float mpField(vec2 uv,float seed){
 vec2 s=uv*2.30+vec2(seed*.773,seed*.319);vec2 cell=floor(s);vec2 q=fract(s)-.5;
 float ang=mpHash(cell+seed)*6.28318;mat2 R=mat2(cos(ang),-sin(ang),sin(ang),cos(ang));q=R*(q+vec2(mpHash(cell+9.1)-.5,mpHash(cell+17.3)-.5)*.18);
 q.x*=.69+.40*mpHash(cell+4.3);q.y*=1.15+.26*mpHash(cell+8.3);q+=.033*vec2(clayNoise(vec3(s*5.,seed+7.)),clayNoise(vec3(s*6.,seed+17.)));
 float rad=length(q+vec2(.06*sin(q.y*10.),.045*sin(q.x*8.)));float th=atan(q.y,q.x);
 float phase=rad*(67.+20.*mpHash(cell+7.))+ .9*sin(th)*sin(rad*8.)+ .65*clayNoise(vec3(s*3.,seed));float finePhase=phase*1.75+.4*clayNoise(vec3(s*7.,seed+2.));
 float fade=1.-smoothstep(.65,2.65,fwidth(phase));float fineFade=1.-smoothstep(.55,2.45,fwidth(finePhase));
 float edge=1.-smoothstep(.34,.53,rad);
 float patchWeight=.52+.48*smoothstep(.15,.75,mpHash(cell+44.5));
 float ridge=.5+.5*sin(phase);float worn=.68+.32*smoothstep(-.55,.55,clayNoise(vec3(s*10.,seed+33.)));return ((ridge-.45)*fade*.82+.18*(.5+.5*sin(finePhase)-.45)*fineFade)*edge*patchWeight*worn;
}
float mpPrint(vec3 p,float seed){vec3 dn=cross(dFdx(p),dFdy(p));vec3 w=pow(abs(normalize(dn+vec3(.0000001))),vec3(5.));w/=max(.0001,w.x+w.y+w.z);
return mpField(p.yz,seed)*w.x+mpField(p.xz,seed+17.1)*w.y+mpField(p.xy,seed+39.4)*w.z;}
`;
export function addFingerprint(mat, seed, strength=1){
 const prev=mat.onBeforeCompile;mat.onBeforeCompile=function(s,r){prev.call(this,s,r);s.uniforms.uMPPrint=printsControl;s.uniforms.uMPOffset={value:seed*.619};s.uniforms.uMPStrength={value:strength};
 s.fragmentShader=s.fragmentShader.replace('uniform float uClayDetail;', 'uniform float uClayDetail;uniform float uMPPrint,uMPOffset,uMPStrength;')
 .replace('float clayH;', fingerprintGLSL+'\nfloat clayH;') // this occurrence lies inside main in upstream; relocate helper before main below
 // GLSL helper functions cannot be nested in main: remove exact block from the inserted location and put after common/noise definitions.
 .replace(fingerprintGLSL+'\nfloat clayH;','float clayH;')
 .replace('void main() {',fingerprintGLSL+'\nvoid main() {')
 .replace('if (uClayGrip > 0.0) {','float mp=mpPrint(vClayPos,uMPOffset)*uMPPrint*uMPStrength;clayH += mp*.0040;diffuseColor.rgb*=clamp(1.+mp*.44,.76,1.20);\nif (uClayGrip > 0.0) {');
 if(!s.fragmentShader.includes('float mpField('))throw Error('fingerprint GLSL insertion missing');
 };
 const old=mat.customProgramCacheKey.bind(mat);mat.customProgramCacheKey=()=>old()+'-META-pressed-finger-v1';materials.push(mat);return mat;
}
