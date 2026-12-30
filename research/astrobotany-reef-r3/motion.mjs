// Same continuous current and polyp pulse formula in CPU audit and GLSL.
// Source head pivot/phase remains bound to the original exact source limb tip.
export const TAU=2*Math.PI;
export function deform(p,pivot,flag,phase,t,seed){
 let [x,y,z]=p;
 if(flag){let u=Math.sin(t*3.1+phase*TAU),sx=1+.042*u,sy=1-.024*u;x=pivot[0]+(x-pivot[0])*sx;y=pivot[1]+(y-pivot[1])*sy;z=pivot[2]+(z-pivot[2])*sx;}
 const h=Math.max(0,y),a=seed*.061;
 x+=.058*h*h*Math.sin(t*1.65-h*3.4+a);z+=.034*h*h*Math.sin(t*1.24-h*2.1+a*.7);
 return [x,y,z];
}
export function pose(mesh,t,seed,start=0,end=mesh.position.length/3){let p=new Float32Array((end-start)*3);for(let i=start;i<end;i++){let k=i*3,g=i*5;let q=deform(mesh.position.subarray(k,k+3),mesh.motion.subarray(g,g+3),mesh.motion[g+3],mesh.motion[g+4],t,seed);p.set(q,(i-start)*3)}return p}
export const GLSL=`
uniform float uReefTime;uniform float uReefSeed;
attribute vec4 anchor;attribute float phase;attribute vec4 ownGlow;
varying vec4 vReefGlow;
vec3 reefPulse(vec3 p){if(anchor.w>.5){float u=sin(uReefTime*3.1+phase*6.28318530718);p=anchor.xyz+(p-anchor.xyz)*vec3(1.+.042*u,1.-.024*u,1.+.042*u);}return p;}
vec3 reefBend(vec3 p){float h=max(0.,p.y),a=uReefSeed*.061;p.x+=.058*h*h*sin(uReefTime*1.65-h*3.4+a);p.z+=.034*h*h*sin(uReefTime*1.24-h*2.1+a*.7);return p;}
vec3 reefNormal(vec3 n,vec3 p){if(anchor.w>.5){float u=sin(uReefTime*3.1+phase*6.28318530718);n/=vec3(1.+.042*u,1.-.024*u,1.+.042*u);}p=reefPulse(p);float h=max(0.,p.y),a=uReefSeed*.061,q=uReefTime*1.65-h*3.4+a,r=uReefTime*1.24-h*2.1+a*.7;float dx=.058*(2.*h*sin(q)-3.4*h*h*cos(q)),dz=.034*(2.*h*sin(r)-2.1*h*h*cos(r));n.y-=dx*n.x+dz*n.z;return normalize(n);}
`;
