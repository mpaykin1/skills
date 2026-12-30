// Regional, static neon cache sampling. MIT-derived directional cache from VCTRenderer; no scene data here.
// Three cosine-weighted directional fetches in a padded RGB8 3D atlas; no extra passes or material tint.
export const NEON_GI_CONTRACT=Object.freeze({N:24,tile:26,dims:[78,52,208],regions:8,regionSize:6.4,textureUnit:14,originBias:.16,edgeFade:.075,gain:.44,linearCap:.12,normalMin:.15});
export const GI_GLSL=`
uniform highp sampler3D neonGIAtlas;
uniform float neonGIEnabled,neonGIDebug;
uniform int neonGIRegion;
uniform vec3 neonGILo,neonGIWallNormal;
vec3 neonGILobe(int k,vec3 q){
 vec3 cell=vec3(float(k%3),float(k/3),float(neonGIRegion))*26.;
 vec3 uv=(cell+1.+q*24.)/vec3(78.,52.,208.);
 return texture(neonGIAtlas,uv).rgb;
}
vec3 neonGIReceiver(vec3 p,vec3 normal){
 if(neonGIEnabled<.5||neonGIRegion<0||neonGIRegion>=8)return vec3(0.);
 vec3 n=normalize(normal);
 float side=smoothstep(.15,.55,dot(n,neonGIWallNormal));if(side<=0.)return vec3(0.);
 vec3 q=(p+n*.16-neonGILo)/6.4;
 vec3 edge=min(q,1.-q);float d=min(edge.x,min(edge.y,edge.z));if(d<=0.)return vec3(0.);
 float fade=smoothstep(0.,.075,d)*side;
 vec3 radiance=neonGILobe(n.x<0.?0:1,q)*n.x*n.x+neonGILobe(n.y<0.?2:3,q)*n.y*n.y+neonGILobe(n.z<0.?4:5,q)*n.z*n.z;
 return min(radiance*.44,vec3(.12))*fade;
}
`;
export function createNeonGITexture(gl,bytes){
 const c=NEON_GI_CONTRACT,[w,h,d]=c.dims;
 if(!(bytes instanceof Uint8Array)||bytes.length!==w*h*d*3||gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)<d||gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)<=c.textureUnit)throw Error('neon GI cache dimensions/capability');
 const old=gl.getParameter(gl.UNPACK_ALIGNMENT),active=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0+c.textureUnit);const previous=gl.getParameter(gl.TEXTURE_BINDING_3D);
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,tex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 gl.texImage3D(gl.TEXTURE_3D,0,gl.RGB8,w,h,d,0,gl.RGB,gl.UNSIGNED_BYTE,bytes);
 gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,k,gl.CLAMP_TO_EDGE);
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,old);gl.bindTexture(gl.TEXTURE_3D,previous);gl.activeTexture(active);if(gl.getError()!==gl.NO_ERROR){gl.deleteTexture(tex);throw Error('neon GI RGB8 atlas upload');}return tex;
}
export function regionCoordinates(k,r,q){
 if(!Number.isInteger(k)||k<0||k>=6||!Number.isInteger(r)||r<0||r>=8||q.length!==3||q.some(x=>!Number.isFinite(x)||x<0||x>1))throw Error('invalid cache sample');
 return [(k%3*26+1+q[0]*24)/78,(Math.floor(k/3)*26+1+q[1]*24)/52,(r*26+1+q[2]*24)/208];
}
