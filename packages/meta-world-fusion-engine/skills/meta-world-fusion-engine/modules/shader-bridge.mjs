// Linear HDR composition of aligned, opaque world layers. No material mutation.
export const bridgeGLSL = `
uniform sampler2D uSource;
uniform sampler2D uTarget;
uniform float uProgress;
uniform float uDither;
varying vec2 vUv;
float bridgeNoise(vec2 p){return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715))));}
void main(){
 float t=clamp(uProgress,0.0,1.0);
 t=t*t*t*(10.0+t*(-15.0+6.0*t));
 vec3 a=texture2D(uSource,vUv).rgb;
 vec3 b=texture2D(uTarget,vUv).rgb;
 float mask=step(bridgeNoise(floor(gl_FragCoord.xy)),t);
 float w=mix(t,mask,clamp(uDither,0.0,1.0));
 if(t<=0.0)w=0.0;
 if(t>=1.0)w=1.0;
 gl_FragColor=vec4(mix(a,b,w),1.0);
}`;
export const bridgeVertexGLSL=`varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`;
export function createShaderBridge(host,{dither=0}={}){
 if(!Number.isFinite(dither)||dither<0||dither>1)throw Error('Invalid dither');
 for(const key of ['renderLayer','compose','releaseLayer'])if(typeof host[key]!=='function')throw Error('Missing '+key);
 return {async render(source,target,camera,progress){
 if(!Number.isFinite(progress))throw Error('Invalid progress');
 const t=Math.max(0,Math.min(1,progress));
 let a,b;
 try{
 if(t<1)a=await host.renderLayer(source,camera,{linear:true,opaque:true});
 if(t>0)b=await host.renderLayer(target,camera,{linear:true,opaque:true});
 if((t<1&&!a)||(t>0&&!b))throw Error('Missing layer');
 return await host.compose({source:a??b,target:b??a,progress:t,dither,vertexShader:bridgeVertexGLSL,fragmentShader:bridgeGLSL});
 }finally{try{if(b&&b!==a)await host.releaseLayer(b);}finally{if(a)await host.releaseLayer(a);}}
 }};
}
