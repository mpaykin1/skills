const uWindowStats={buildings:{}};
function UWindowMaterial(T,n){
 let m;
 if(n==='windowGlass'){
   // Thin solid panes: first-surface Fresnel approximation and alpha transmittance, no scene-wide offscreen transmission buffer.
   m=applyHaze(new T.MeshStandardMaterial({color:0xc1d5ed,vertexColors:true,transparent:true,opacity:.30,depthWrite:false,roughness:.23,metalness:0,side:T.FrontSide}));
   let prior=m.onBeforeCompile;m.onBeforeCompile=s=>{prior(s);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`float f0=0.040;float fr=f0+(1.-f0)*pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),5.);vec3 refl=reflect(-normalize(vViewPosition),normalize(normal));float sky=.38+.62*smoothstep(-.45,.65,refl.y);outgoingLight=mix(outgoingLight,vec3(.25,.31,.53)*sky,clamp(fr*1.6,.05,.82));diffuseColor.a=clamp(.15+fr*.55,.15,.66);\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=> 'U pane Fresnel no offscreen';
 }else if(n==='windowInterior'){m=applyHaze(new T.MeshStandardMaterial({vertexColors:true,roughness:1,emissive:0xffffff,emissiveIntensity:.88,side:T.DoubleSide}));let p=m.onBeforeCompile;m.onBeforeCompile=s=>{p(s);s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance*=vColor.rgb;')};m.customProgramCacheKey=()=> 'U interior color light';}
 else if(n==='windowLamp')m=applyHaze(new T.MeshStandardMaterial({vertexColors:true,roughness:.55,emissive:0xff8d3a,emissiveIntensity:1.65,side:T.DoubleSide}));
 else {m=applyHaze(new T.MeshStandardMaterial({vertexColors:true,roughness:n==='windowCurtain'?.97:.85,emissive:0x4a2412,emissiveIntensity:n==='windowCurtain'?.12:.05,side:T.DoubleSide}));}
 return m;
}
