// Diagnostic-only branch to apply immediately before the old zoneDebug>0.5 block.
// Existing old marker mode2 discarded original nonemissive sign depth.
// Mode3 labels emissive sign geometry while rendering original nonemissive sign normally.
// It does NOT measure actual emitted radiance and must never be enabled in production.
if(zoneDebug>2.5){
    if(vKind.x>.5){
        outColor=vec4(17./255.,(vKind.y-218.+20.)/255.,241./255.,1.);
        emission=vec4(0);
        return;
    }
} else /* original mode2 / mode1 code unchanged */
