// One-time periodic Voronoi atlas, two independent fields packed in RG.
function makeCausticAtlas(size=128, cells=7, seed=31971){
  if(!Number.isInteger(size)||size<8||size>512||!Number.isInteger(cells)||cells<2||cells>32)throw new RangeError('atlas size/cells');
  let s=seed>>>0;const rand=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
  const fields=Array.from({length:2},()=>Array.from({length:cells*cells},()=>[.12+.76*rand(),.12+.76*rand()]));
  const data=new Uint8Array(size*size*4);const wrap=x=>((x%cells)+cells)%cells;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)*cells/size,v=(y+.5)*cells/size,ix=Math.floor(u),iy=Math.floor(v),k=4*(y*size+x);
    for(let f=0;f<2;f++){let a=1e9,b=1e9;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
      const p=fields[f][wrap(iy+j)*cells+wrap(ix+i)],dx=ix+i+p[0]-u,dy=iy+j+p[1]-v,d=dx*dx+dy*dy;
      if(d<a){b=a;a=d}else if(d<b)b=d;
    }const edge=Math.sqrt(b)-Math.sqrt(a),z=Math.min(1,edge/.19);data[k+f]=Math.round(255*(1-z*z*(3-2*z)));}
    data[k+2]=0;data[k+3]=255;
  }return {data,size};
}
// GLSL ES 3.00; world-space sample, same simulation clock as existing renderer.
const livingSurfacesGLSL=`
uniform sampler2D uCausticAtlas;
float lsCaustic(vec2 p,float t,vec2 flow,float scale){
  vec2 q=p*scale;
  vec2 wob=.035*vec2(sin(q.y*6.2+t*.8),cos(q.x*5.7-t*.65));
  float a=texture(uCausticAtlas,q+wob-t*(flow*scale+vec2(.022,.014))).r;
  float b=texture(uCausticAtlas,mat2(.8,.6,-.6,.8)*(q*1.12-wob-t*flow*scale)+t*vec2(.017,-.024)).g;
  return min(a,b)*.76+max(a,b)*.24;
}
float lsBottomLight(vec2 p,float t,vec2 flow,float scale,float depth,float visibility){
  return lsCaustic(p,t,flow,scale)*exp(-max(0.,depth)*.65)*clamp(visibility,0.,1.);
}
float lsQuantize(float v,float levels){return floor(clamp(v,0.,1.)*max(1.,levels)+.5)/max(1.,levels);}
float lsShoreFoam(float shoreDistance,vec2 p,float t,vec2 flow,float scale){
  float d=shoreDistance-.11*sin(t*1.7+p.y*.6);
  float band=exp(-abs(d)*5.5)*smoothstep(-.25,.02,shoreDistance);
  return band*(.22+.78*smoothstep(.12,.55,lsCaustic(p,t,flow,scale)));
}
float lsRipple(vec2 p,vec2 center,float age,float speed,float strength){
  if(age<0.||age>6.)return 0.;float r=length(p-center),d=r-age*speed;
  return strength*exp(-age*.65)*exp(-d*d*18.)*cos(d*19.);
}
float lsEmission(vec2 p,float t,vec2 flow,float scale){return pow(lsCaustic(p,t,flow,scale),2.);}
float lsGlint(vec2 p,float t,vec2 flow,float scale){return smoothstep(.48,.72,lsCaustic(p,t,flow,scale))*(.75+.25*sin(t*2.+p.x*2.));}
`;
// Optional Three.js adapter: one shared texture, no extra render pass/clock.
function createLivingSurfaceTexture(THREE, options={}){
 const {data,size}=makeCausticAtlas(options.size??128,options.cells??7,options.seed??31971);
 const tex=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType);
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}

export {makeCausticAtlas,livingSurfacesGLSL,createLivingSurfaceTexture};
