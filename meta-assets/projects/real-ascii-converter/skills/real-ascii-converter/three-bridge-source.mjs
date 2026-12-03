// Build-time Three.js composer bridge generator; accepts trusted adapter bindings only.
// It reuses the existing composer, restores shared FX on failure, and emits no extra pass.
export function emitScopedRenderSource({name="renderAsciiFrame",converter="ascii",composer="composer",uniforms=[],bloom=null,bloomScale=0.3}={}) {
  const ident=/^[A-Za-z_$][\w$]*$/, path=/^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*$/;
  if(!ident.test(name)||!path.test(converter)||!path.test(composer)||!Array.isArray(uniforms)||!uniforms.every(x=>typeof x==="string"&&path.test(x))||new Set(uniforms).size!==uniforms.length||bloom!==null&&!path.test(bloom)||!Number.isFinite(bloomScale)||bloomScale<0)throw new Error("Invalid trusted adapter render bindings");
  return `// Existing composer only; always restore all shared original FX values.
function ${name}(raw){
  if(!${converter}.enabled){${composer}.render(raw);return;}
  const uniforms=[${uniforms.join(",")}];
  const saved=uniforms.map(u=>u.value)${bloom?`,strength=${bloom}.strength`:""};
  try{uniforms.forEach(u=>u.value=0);${bloom?`${bloom}.strength=strength*${bloomScale.toString().replace(/^0\./,".")};`:""}${composer}.render(raw);}
  finally{uniforms.forEach((u,i)=>u.value=saved[i]);${bloom?`${bloom}.strength=strength;`:""}}
}`;
}
