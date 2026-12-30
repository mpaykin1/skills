// Actual R15 compiled material branch; integrate only with compatible local variables and role material identity.
 if(M==281){
 base=vec3(.503,.292,.065)*(.73+.27*grain);rough=32.;metal=.78;
 if(patinaMode==2){col=vec4(251./255.,3./255.,247./255.,1.);return;}
 if(patinaMode==1){
 // Exact family base colors and metalness from owner Tower / Abyss materials.
 bool abyss=matPhase>=3.14159265359;
 vec3 original=abyss?vec3(.30947,.16827,.06301):vec3(.50289,.29177,.06480);
 // Local object space only; no world/time-dependent noise or new texture.
 // Runoff is elongated along the vertical source coordinate. Up-facing
 // broad surfaces retain deposits; exposed ridges have a finer polish.
 vec2 st=vec2(U.x+U.z*.71,U.y);
 vec2 seed=vec2(matPhase*11.31,matPhase*7.71);
 float runoff=fb(vec2(st.x*57.,st.y*11.)+seed);
 float spots=fb(st*49.+seed*1.9);
 float wet=clamp(.18+.42*max(0.,n.y)+.25*runoff+.18*spots,0.,1.);
 float deposit=smoothstep(.42,.79,wet);
 float polish=(1.-deposit)*smoothstep(.29,.66,fb(st*26.+seed*2.7));
 vec3 oxidized=original*vec3(.43,.68,.78);
 base=mix(original*(.74+.26*grain),oxidized,deposit*.74);
 base=mix(base,original*(1.02+.08*fine),polish*.30);
 // Existing renderer uses a specular exponent, not a physical GGX roughness:
 // map source roughness-relative variation into its original exponent scale.
 float r=mix(abyss?.41:.42,.65,deposit*.83)-.075*polish;
 rough=clamp(32.*pow((abyss?.41:.42)/r,2.),11.,53.);
 metal=mix(abyss?.75:.78,.48,deposit*.64);
 }}

