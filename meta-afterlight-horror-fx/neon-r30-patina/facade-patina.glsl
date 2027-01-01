// Requires host source hbl_adjust_levels (MIT, existing helper). Source atlas bands already sampled.
void fragmentedPatina(float enabled,float receiverWeight, vec3 streak, vec3 rust,vec3 moss,vec4 chip,inout vec3 base,inout float runoffSupport){
 // Fragmented mineral residue and oxide deposits, interrupted by independent
 // existing rust/moss/chip fields. Color only: no additional samples or geometry.
 if(enabled>.5){
   vec4 lv=hbl_adjust_levels(vec4(streak.b,rust.b,moss.b,chip.b),vec4(.12,.08,.09,.08),vec4(.37,.48,.45,.48),vec4(.83,.95,.94,.94),vec4(0.),vec4(1.));
   // Independent two-dimensional source bands cut the vertical flow into islands.
   float islands=smoothstep(.39,.68,.57*lv.y+.25*lv.w+.18*(1.-lv.z));
   float shoulders=smoothstep(.22,.42,lv.x)*(1.-smoothstep(.56,.80,lv.x));
   float mineral=shoulders*islands*(1.-.72*lv.z)*receiverWeight;
   float seamB=smoothstep(.35,.70,.52*lv.z+.32*lv.w+.16*(1.-lv.y));
   float damp=smoothstep(.28,.75,lv.x)*seamB*receiverWeight;
   float ox=smoothstep(.28,.74,lv.y);
   vec3 residue=mix(vec3(.092,.083,.065),vec3(.103,.048,.020),ox);
   runoffSupport=max(mineral,damp);
   if(runoffSupport>0.){
     base=mix(base,base*.64+residue,mineral*.85);
     base*=1.-damp*.42;
   }
 }
}
