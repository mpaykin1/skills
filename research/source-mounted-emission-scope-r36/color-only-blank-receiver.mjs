// Core WebGL2 two-target scope. Apply only on an empirically verified non-emissive
// already-opaque receiver; do not bypass emission occlusion for arbitrary geometry.
export function colorOnlyBlankReceiver(gl, verifiedBlankReceiver, draw){
 if(verifiedBlankReceiver!==true||typeof draw!=='function')throw Error("blank-receiver proof required");
 const first=gl.getParameter(gl.DRAW_BUFFER0),second=gl.getParameter(gl.DRAW_BUFFER1);
 if(first!==gl.COLOR_ATTACHMENT0||second!==gl.COLOR_ATTACHMENT1)throw Error("expected two-target FBO");
 for(let i=2;i<gl.getParameter(gl.MAX_DRAW_BUFFERS);i++)if(gl.getParameter(gl.DRAW_BUFFER0+i)!==gl.NONE)throw Error("additional attachment active")
 gl.drawBuffers([first,gl.NONE]);
 try{return draw()}finally{gl.drawBuffers([first,second])}
}
