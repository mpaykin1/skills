// ЧИТАЕМАЯ ТЬМА (readable-dark) v1.0 — GLSL chunks. Paste RD_SCENE into the scene shader, RD_POST into the post shader.
// All functions are cheap: no loops except the 3 flake layers, nothing per pixel on the CPU.
const RD_SCENE=`
// READABLE DARK · scene: one key lamp aims at the main subject; everything else stays in shadow.
uniform vec3 rdKeyPos,rdKeyDir;uniform vec4 rdKeyCone;uniform float rdSnow;
// spot cone (x=cos outer, y=cos inner), z=power, w=distance^2 to subject (keeps power the same at any distance)
float rdKeySpot(vec3 p){vec3 d=p-rdKeyPos;float r2=max(dot(d,d),.05);float cs=dot(d*inversesqrt(r2),rdKeyDir);return smoothstep(rdKeyCone.x,rdKeyCone.y,cs)*rdKeyCone.z*rdKeyCone.w*1.15/(r2+rdKeyCone.w*.15);}
// add to diffuse lighting: c=albedo*(ambient+lights(P,N)+rdKeyLight(P,N))
vec3 rdKeyLight(vec3 p,vec3 n){vec3 l=normalize(rdKeyPos-p);return vec3(.97,.94,.87)*rdKeySpot(p)*(.18+.82*max(dot(n,l),0.));}
// add after specular: a soft glint so black cars/coats/metal read as shapes, not holes
vec3 rdKeyGloss(vec3 p,vec3 refl,float rough,float metal){vec3 l=normalize(rdKeyPos-p);return vec3(.95,.93,.88)*min(rdKeySpot(p),3.)*pow(max(dot(refl,l),0.),mix(60.,6.,rough))*(.10+metal*.45);}
// inside a fog/volume march: the lamp beam is visible in the haze (g = Henyey-Greenstein anisotropy)
vec3 rdKeyBeam(vec3 p,vec3 ray){float g=.30,c=dot(ray,rdKeyDir);return vec3(.86,.85,.80)*min(rdKeySpot(p),4.)*.13*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*(1.+.6*rdSnow);}
// ground: light "floor" of snow/ash/sand under the lamp (only scenes with rdSnow=1). sm = how much ground is covered (0..1)
vec3 rdGroundPool(vec3 p,vec3 base,float sm,float sparkle){return rdKeySpot(p)*rdSnow*sm*(base*.85+vec3(.55,.57,.60)*.9*sparkle);}
// particles (snow, ash, dust, rain) drawn as Points: multiply their brightness by this in the vertex shader
float rdParticleGain(vec3 p){return 1.+rdSnow*min(rdKeySpot(p),3.)*.9;}
`;
const RD_POST=`
// READABLE DARK · post: exposure from the GPU (1x1 texture), haze behind the silhouette, flakes, black lift.
uniform sampler2D rdExpo;uniform vec4 rdFocus,rdHaze; // focus: xy screen 0..1, z subject distance, w subject radius; haze: x falloff, y strength, z time, w on
float rdDark=0.;float rdU16(vec2 v){return (floor(v.x*255.+.5)+v.y)/255.;}
float rdHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float rdNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rdHash(i),rdHash(i+vec2(1,0)),f.x),mix(rdHash(i+vec2(0,1)),rdHash(i+vec2(1,1)),f.x),f.y);}
// 1) exposure: gain>1 only while the frame is almost black; rdDark=0..1 tells other effects how dark it is
vec3 rdExposure(vec3 c){vec4 e=texture(rdExpo,vec2(.5));rdDark=rdU16(e.ba);return c*rdU16(e.rg)*4.;}
// 2) light haze BEHIND the main subject (only pixels farther than the subject), so the dark shape reads on light
//    d = scene distance at this pixel (use 1e9 for sky). aspect = width/height
vec3 rdBackHaze(vec3 c,vec2 uv,float d,float aspect){vec2 q=(uv-rdFocus.xy)*vec2(aspect,1.);float rad=exp(-dot(q,q)*rdHaze.x);
 float behind=smoothstep(rdFocus.z+rdFocus.w*.35,rdFocus.z+rdFocus.w*1.5,d);float t=rdHaze.z;
 float drift=.70+.30*rdNoise(uv*vec2(5.2,3.1)+vec2(t*.035,-t*.021))+.06*sin(t*.41);
 return c+vec3(.29,.31,.35)*rdHaze.y*rad*behind*drift*(.30+.70*rdDark);}
// 3) flakes lit by the key lamp (needs rdSnow>0). rayDir(uv) = world ray of the pixel, eye = camera position
vec3 rdFlakes(vec2 uv,float d,float aspect,vec3 eye,vec3 rd){vec3 acc=vec3(0.);float t=rdHaze.z;
 for(int k=0;k<3;k++){float fk=float(k);float D=rdFocus.z*(.58+.22*fk);if(d<D)continue;
  float cells=30.+13.*fk;vec2 g=vec2(uv.x*aspect,uv.y)*cells;g.y+=t*(.95-.18*fk);g.x+=.42*sin(t*.37+g.y*.31+fk*2.1)+.18*sin(t*.83+fk);
  vec2 id=floor(g),f=fract(g)-.5;float h=rdHash(id+fk*17.3);if(h<.42)continue;
  vec2 o=vec2(rdHash(id+3.1),rdHash(id+7.7))-.5;float fl=smoothstep(.17,.03,length(f-o*.55))*(.55+.45*h);
  vec3 p=eye+rd*D;acc+=vec3(.90,.92,.96)*fl*min(rdKeySpot(p),3.)*.30;}
 return acc*rdSnow;}
// 4) lift the deepest tones into deep blue-gray (no flat black holes, iPhone OLED especially). Call LAST, after tonemap/grade.
//    floorAmt: 0 if the game already has a black floor (Winter Noir: mono=.065+mono*.935), else about .045
vec3 rdLift(vec3 c,float floorAmt){float w=(.35+.65*rdDark)*rdHaze.w;vec3 f=vec3(.85,.93,1.15)*floorAmt*w;c=f+c*(1.-f);
 float l=dot(c,vec3(.2126,.7152,.0722));return c+vec3(.004,.007,.015)*(1.-smoothstep(0.,.16,l))*w;}
`;
if(typeof module!=='undefined')module.exports={RD_SCENE,RD_POST};
