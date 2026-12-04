// T12 — native WebGL2 material adapter; no framebuffer postprocessing.
import {createHash} from 'node:crypto';
export const sourceRef='648d2cb57361051a4cc9023dbb099340a894d690';
export const sourceBlob='99243a7d78b4249a13683e881db5000b8e6452a5';
export const sourceURL='https://raw.githubusercontent.com/mpaykin1/meta6/'+sourceRef+'/meta-games-worlds/veil-terraces/index.html';
export function assertSource(bytes){
  const data=Buffer.from(bytes);
  const actual=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
  if(actual!==sourceBlob) throw Error('Veil Terraces source drift: '+actual);
  return data.toString('utf8');
}
function once(source,from,to){
  if(source.split(from).length!==2) throw Error('Veil Terraces anchor missing or ambiguous: '+from.slice(0,100));
  return source.replace(from,()=>to);
}
const glyphs=['101111101101101','010101111101101','111010010010010','111100110100111','111101101101111','111010010010111','101101010101101'].map(s=>parseInt(s.split('').reverse().join(''),2)+'u').join(',');
const glsl=String.raw`
float raLetter(vec2 uv,int letter){
  const uint bits[7]=uint[7](${glyphs});
  vec2 p=uv*vec2(5.,7.)-vec2(1.,1.);
  if(any(lessThan(p,vec2(0.)))||any(greaterThanEqual(p,vec2(3.,5.))))return 0.;
  ivec2 q=ivec2(floor(p));
  uint bit=uint((4-q.y)*3+q.x);
  return float((bits[letter]>>bit)&1u);
}
uniform sampler2D raAtlas;
float raCell(vec2 p,float lum){
  // A 7x7 repeat tile contains the same 3x5 letters, each with a uniform margin.
  float phase=clamp(floor(lum*7.),0.,6.);
  return texture(raAtlas,(p+vec2(phase*5.,0.))/7.).r;
}
float raSurface(vec2 pos,float cell,float lum){
  vec2 p=pos/cell;
  vec2 dx=dFdx(p),dy=dFdy(p);
  float foot2=max(dot(dx,dx),dot(dy,dy));
  // Same 1x/2x/4x spatial LOD, with a single glyph evaluation outside transitions.
  float ink;
  if(foot2<=.0625)ink=raCell(p,lum);
  else if(foot2>=1.)ink=raCell(p*.25,lum);
  else if(foot2<.25)ink=mix(raCell(p,lum),raCell(p*.5,lum),smoothstep(.0625,.25,foot2));
  else ink=mix(raCell(p*.5,lum),raCell(p*.25,lum),smoothstep(.25,1.,foot2));
  return mix(.74,1.28,ink);
}
`;
export function convert(source){
  let s=source;
  s=once(s,'out vec3 vN,vC,vP;void main(){vec4 w=m*vec4(p,1.);','out vec3 vN,vC,vP,raLocal,raNormal;void main(){raLocal=p;raNormal=n;vec4 w=m*vec4(p,1.);');
  s=once(s,'in vec3 vN,vC,vP;out vec4 o;uniform float time,light;uniform vec3 eye;void main(){','in vec3 vN,vC,vP,raLocal,raNormal;out vec4 o;uniform float time,light;uniform vec3 eye;uniform float raCellSize;'+glsl+'void main(){');
  s=once(s,'float dist=length(eye-vP);float fog=', 'vec3 an=abs(raNormal);vec2 raUV=an.y>=max(an.x,an.z)?raLocal.xz:(an.x>an.z?raLocal.zy:raLocal.xy);float raLum=dot(vC,vec3(.2126,.7152,.0722));color*=raSurface(raUV,raCellSize,raLum);float dist=length(eye-vP);float fog=');
  s=once(s,'in float bright;out vec4 o;void main(){float d=length(gl_PointCoord-.5);','in float bright;out vec4 o;'+glsl+'void main(){float d=length(gl_PointCoord-.5);');
  s=once(s,'o=vec4(vec3(.17,.95,.83)*bright,a*.72);','o=vec4(vec3(.17,.95,.83)*bright*mix(.74,1.28,raLetter(gl_PointCoord,3)),a*.72);');
  // Generate a reusable glyph atlas once, not per fragment. No new render pass.
  const tile=new Uint8Array(35*49),masks=['101111101101101','010101111101101','111010010010010','111100110100111','111101101101111','111010010010111','101101010101101'];
  for(let cy=0;cy<7;cy++)for(let cx=0;cx<7;cx++)for(let y=0;y<5;y++)for(let x=0;x<3;x++)tile[(cy*7+y+1)*35+cx*5+x+1]=masks[(cx*3+cy*5)%7][(4-y)*3+x]==='1'?255:0;
  const atlasCode='const raAtlasTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,raAtlasTexture);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,35,49,0,gl.RED,gl.UNSIGNED_BYTE,new Uint8Array('+JSON.stringify([...tile])+'));gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.useProgram(meshP);gl.uniform1i(gl.getUniformLocation(meshP,\'raAtlas\'),0);';
  s=once(s,'const particlesP=program(',atlasCode+'const particlesP=program(');
  // Terrain and small animated objects use distinct spatial cell sizes.
  s=once(s,"light:gl.getUniformLocation(meshP,'light')","light:gl.getUniformLocation(meshP,'light'),asciiCell:gl.getUniformLocation(meshP,'raCellSize')");
  s=once(s,'for(const chunk of chunks.values())draw(chunk,identity);','gl.uniform1f(u.asciiCell,.075);for(const chunk of chunks.values())draw(chunk,identity);gl.uniform1f(u.asciiCell,.12);');
  s=once(s,'draw(playerMesh,model(p.x','gl.uniform1f(u.asciiCell,.16);draw(playerMesh,model(p.x');
  // Original sky gradient is protected. Anchor joystick housing, not its moving nub.
  s=once(s,'#stick{display:none;position:fixed;', '#stick{display:none;left:24px;bottom:max(40px,env(safe-area-inset-bottom));position:fixed;');
  s=once(s,'@media(pointer:coarse){#jump{display:grid;place-items:center}}','@media(pointer:coarse){#jump{display:grid;place-items:center}#stick{display:block}}');
  s=once(s,"stick.style.display='block';stick.style.left=(e.clientX-50)+'px';stick.style.top=(e.clientY-50)+'px';","stick.style.display='block';");
  s=once(s,"stick.style.display='none';nub.style.transform='rotate(45deg)'","stick.style.display='';nub.style.transform='rotate(45deg)'");
  s=once(s,"canvas.addEventListener('pointercancel',endTouch);","canvas.addEventListener('pointercancel',endTouch);canvas.addEventListener('lostpointercapture',endTouch);");
  // A backgrounded page, rotation or lost pointer capture must not leave movement latched.
  s=once(s,"addEventListener('blur',()=>keys.clear());","function cancelControls(){keys.clear();jumpQueued=false;for(const id of [touch.move,touch.orbit])if(id!==null){endTouch({pointerId:id});if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)}}addEventListener('blur',cancelControls);addEventListener('pagehide',cancelControls);addEventListener('orientationchange',cancelControls);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelControls()});");
  return s;
}
