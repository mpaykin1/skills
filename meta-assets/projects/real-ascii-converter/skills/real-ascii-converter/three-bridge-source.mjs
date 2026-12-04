// Build-time Three.js composer bridge generator; accepts trusted adapter bindings only.
// It reuses the existing composer, restores shared FX on failure, and emits no extra pass.
export function emitScopedRenderSource({name="renderAsciiFrame",converter="ascii",composer="composer",uniforms=[],bloom=null,bloomScale=0.3,parameters=["raw"],renderArguments=["raw"]}={}) {
  const ident=/^[A-Za-z_$][\w$]*$/, path=/^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*$/;
  if(!Array.isArray(parameters)||!parameters.every(x=>typeof x==="string"&&ident.test(x))||new Set(parameters).size!==parameters.length||!Array.isArray(renderArguments)||!renderArguments.every(x=>typeof x==="string"&&path.test(x)))throw new Error("Invalid trusted adapter render arguments");
  if(!ident.test(name)||!path.test(converter)||!path.test(composer)||!Array.isArray(uniforms)||!uniforms.every(x=>typeof x==="string"&&path.test(x))||new Set(uniforms).size!==uniforms.length||bloom!==null&&!path.test(bloom)||!Number.isFinite(bloomScale)||bloomScale<0)throw new Error("Invalid trusted adapter render bindings");
  return `// Existing composer only; always restore all shared original FX values.
function ${name}(${parameters.join(",")}){
  if(!${converter}.enabled){${composer}.render(${renderArguments.join(",")});return;}
  const uniforms=[${uniforms.join(",")}];
  const saved=uniforms.map(u=>u.value)${bloom?`,strength=${bloom}.strength`:""};
  try{uniforms.forEach(u=>u.value=0);${bloom?`${bloom}.strength=strength*${bloomScale.toString().replace(/^0\./,".")};`:""}${composer}.render(${renderArguments.join(",")});}
  finally{uniforms.forEach((u,i)=>u.value=saved[i]);${bloom?`${bloom}.strength=strength;`:""}}
}`;
}

// Existing game clock and scene only; no second update loop or render pass.
// For games that reset their clock, use rescanOnRewind (default).
export function emitRefreshSource({name="refreshAscii",scanState="nextAsciiScan",converter="ascii",clock="game.time",scene="scene",scanInterval=.1,rescanOnRewind=true,legacyComment=""}={}){
  const ident=/^[A-Za-z_$][\w$]*$/, path=/^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*$/;
  if(!ident.test(name)||!ident.test(scanState)||name===scanState||![converter,clock,scene].every(x=>typeof x==="string"&&path.test(x))||!Number.isFinite(scanInterval)||scanInterval<=0||typeof rescanOnRewind!=="boolean"||typeof legacyComment!=="string"||/[\r\n]/.test(legacyComment))throw new Error("Invalid trusted adapter refresh bindings");
  const interval=String(scanInterval).replace(/^0\./,".");
  const last=scanState+"PreviousTime";
  return `let ${scanState}=0;${rescanOnRewind?`\nlet ${last}=-Infinity;`:""}
function ${name}(){
  ${converter}.update(${clock});${legacyComment?"\n  // "+legacyComment+"\n":""}${rescanOnRewind?`\n  if(${clock}<${last})${scanState}=${clock};\n  ${last}=${clock};`:""}
  if(${clock}<${scanState})return;${scanState}=${clock}+${interval};${converter}.scan(${scene});
}`;
}

// Apply a game-specific integration at exactly two reviewed, nonoverlapping anchors.
// Replacing more than one occurrence or overlapping anchors risks changing gameplay.
export function injectFrameBridge(source,{frameAnchor,renderAnchor,bridge,renderReplacement}={}){
  if(![source,frameAnchor,renderAnchor,bridge,renderReplacement].every(x=>typeof x==="string")||!frameAnchor||!renderAnchor||!bridge||!renderReplacement)throw new Error("Invalid adapter source or anchors");
  const locate=anchor=>{const i=source.indexOf(anchor);if(i<0||source.indexOf(anchor,i+1)>=0)throw new Error("Missing or ambiguous adapter anchor: "+anchor);return i;};
  const frame=locate(frameAnchor),render=locate(renderAnchor);
  if(frame<render+renderAnchor.length&&render<frame+frameAnchor.length)throw new Error("Overlapping adapter anchors");
  const edits=[{at:frame,length:frameAnchor.length,replacement:bridge+"\n"+frameAnchor},{at:render,length:renderAnchor.length,replacement:renderReplacement}].sort((a,b)=>b.at-a.at);
  for(const e of edits)source=source.slice(0,e.at)+e.replacement+source.slice(e.at+e.length);
  return source;
}
