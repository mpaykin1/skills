/* Install immediately AFTER the official pinned webgl-lint preload in the SAME script.
 * Observe only contexts the game itself requests. Never call canvas.getContext from a probe.
 * QA development tool only; never ship it in the game. */
(() => {
  const rec = new Map(); const limit = 100000;
  let requests=0, unsupported=0;
  const proto=HTMLCanvasElement.prototype, prior=proto.getContext;
  proto.getContext=function (type, ...args) {
    const gl=prior.call(this,type,...args);
    if (gl && ['webgl','webgl2','experimental-webgl'].includes(type)) {
      requests++;
      if (!rec.has(gl)) {
        const initial=gl.drawArrays, helper=gl.getExtension('GMAN_debug_helper');
        const s={initial,handled:false};
        rec.set(gl,s);
        if (helper && typeof helper.setConfiguration==='function') {
          helper.setConfiguration({maxDrawCalls:limit});
          s.handled=true;
        } else unsupported++;
      }
    }
    return gl;
  };
  Object.defineProperty(window,'__metaWebglLintLifetime',{value:()=>({
    requests, contexts:rec.size, unsupported, limit,
    active:rec.size>0 && unsupported===0 && Array.from(rec).every(([gl,s])=>
      s.handled && !gl.isContextLost() && gl.drawArrays===s.initial),
    removedOrReplaced:Array.from(rec).filter(([gl,s])=>gl.drawArrays!==s.initial).length,
    lost:Array.from(rec.keys()).filter(gl=>gl.isContextLost()).length
  }), configurable:false, writable:false});
})();
