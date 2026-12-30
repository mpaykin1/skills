export function createNeonGIDynamicTexture(gl,bytes){
 const w=78,h=52,d=26,unit=15;
 if(!(bytes instanceof Uint8Array)||bytes.length!==w*h*d*3)throw Error('dynamic neon GI cache length');
 if(gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)<78||gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)<=unit)return null;
 const old=gl.getParameter(gl.UNPACK_ALIGNMENT),active=gl.getParameter(gl.ACTIVE_TEXTURE);
 gl.activeTexture(gl.TEXTURE0+unit);const previous=gl.getParameter(gl.TEXTURE_BINDING_3D);
 const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,tx);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 gl.texImage3D(gl.TEXTURE_3D,0,gl.RGB8,w,h,d,0,gl.RGB,gl.UNSIGNED_BYTE,bytes);
 gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,k,gl.CLAMP_TO_EDGE);
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,old);gl.bindTexture(gl.TEXTURE_3D,previous);gl.activeTexture(active);if(gl.getError()!==gl.NO_ERROR){gl.deleteTexture(tx);return null;}return tx;
}
