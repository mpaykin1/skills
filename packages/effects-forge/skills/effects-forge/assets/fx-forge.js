// FX FORGE — движок эффектов для Three.js (WebGL2). Метры, секунды, Y вверх.
// Частица записывается в видеопамять ОДИН раз при рождении; полёт, отскок, рост,
// растворение и цвет считает вершинный шейдер. Процессор каждый кадр не трогает частицы.
// Отрисовок: 1 воздух + 1 земля + по одной на каждый вид обломков в кадре (не больше 7).

const TAU = Math.PI * 2;
// Клетки атласа 4x4. Атлас рисует видеокарта один раз при запуске, файлов-картинок нет.
export const SPRITES = { puff: 0, puff2: 1, puff3: 2, flame: 3, spark: 4, wave: 5, glow: 6, drop: 7, line: 8, leaf: 9, scorch: 10, crack: 11, flash: 12, track: 13, ripple: 14, splat: 15 };
const MODES = { face: 0, streak: 1, ground: 2, beam: 3, disc: 4 };
const STRIDE = 32;

const BAKE = `precision highp float;varying vec2 vUv;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float puff(vec2 p,float s){float m=0.;for(int i=0;i<9;i++){float k=float(i);vec2 c=vec2(h(vec2(k,s)),h(vec2(s,k+3.)))-.5;c*=.95;float r=.26+.24*h(vec2(k+s,k));
 float d=1.-length(p-c+(fbm(p*3.+s+k)-.5)*.3)/r;m=max(m,d)+.12*max(0.,d);}
 return clamp(m*1.1+(fbm(p*5.+s*7.)-.5)*.5,0.,1.)*(1.-smoothstep(.62,.95,length(p)));}
float edge(vec2 p){vec2 q=abs(p);return 1.-smoothstep(.86,.97,max(q.x,q.y));}
void main(){vec2 g=vUv*4.;vec2 id=floor(g);float c=id.x+id.y*4.;vec2 p=fract(g)*2.-1.;
 float r=length(p),a=atan(p.y,p.x),d=0.,l=.6,b=fbm(p*3.2+c*9.),k=0.;
 if(c<2.5){d=puff(p,c+1.);float e=.05;float dx=puff(p+vec2(e,0),c+1.)-puff(p-vec2(e,0),c+1.),dy=puff(p+vec2(0,e),c+1.)-puff(p-vec2(0,e),c+1.);
  vec3 nn=normalize(vec3(-dx,-dy,.32));l=clamp(.42+.62*dot(nn,normalize(vec3(-.45,.8,.45))),0.,1.);k=d*d;d=smoothstep(.02,.55,d);}
 else if(c<3.5){float y=p.y*.5+.5;vec2 q=p;q.x+=(fbm(vec2(p.x*1.5,p.y*2.2-3.))-.5)*1.1*y;float w=mix(.62,.05,pow(y,.75))*smoothstep(-.02,.22,y);
  float v=1.-abs(q.x)/max(w,.001);v=clamp(v+(fbm(p*vec2(4.,2.4)+7.)-.5)*.9,0.,1.);d=smoothstep(0.,.55,v)*edge(p);k=pow(clamp(v,0.,1.),2.)*(1.-y*.75);l=.7;}
 else if(c<4.5){float w=.34*(1.-smoothstep(-.9,.95,p.x)*.0)*(p.x*.5+.55);float v=1.-abs(p.y)/max(w,.01);d=clamp(v,0.,1.);d=d*d*smoothstep(-1.,.6,p.x)*(1.-smoothstep(.74,.95,p.x));k=pow(clamp(1.-abs(p.y)/max(w*.42,.01),0.,1.),1.)*smoothstep(-.5,.7,p.x);}
 else if(c<5.5){float rr=r+(fbm(vec2(a*2.,1.)*1.6+p*2.)-.5)*.1;float o=1.-smoothstep(.0,.06,rr-.86);d=o*pow(smoothstep(.25,.88,rr),3.)*(.62+.6*b)*(1.-smoothstep(.9,.97,r));k=smoothstep(.78,.86,rr)*o;}
 else if(c<6.5){d=pow(clamp(1.-r,0.,1.),2.2);k=pow(clamp(1.-r*1.6,0.,1.),2.);b=.5;}
 else if(c<7.5){float x=p.x*.5+.5;float w=.46*pow(x,.7)*sqrt(max(0.,1.-pow(max(0.,(x-.62)/.36),2.)));w*=1.+.12*sin(x*19.);float v=abs(p.y)/max(w,.012);d=(1.-smoothstep(.8,1.,v))*step(.03,x);l=.3+.7*(1.-v)*smoothstep(1.2,-.6,p.y);k=1.-smoothstep(.05,.13,length((p-vec2(.3,.13))*vec2(.8,1.)));}
 else if(c<8.5){float v=abs(p.y);d=(1.-smoothstep(.35,.95,v))*(1.-smoothstep(.9,.99,abs(p.x)));k=(1.-smoothstep(.1,.5,v));}
 else if(c<9.5){vec2 q=p;q.y+=q.x*q.x*.22-.08;float w=.44*(1.-q.x*q.x)*(1.-.25*q.x)+.03*sin(q.x*46.);d=1.-smoothstep(-.02,.02,abs(q.y)-max(w,.0)*step(abs(q.x),.9));d=max(d,(1.-smoothstep(.015,.03,abs(q.y)))*step(abs(q.x),.95));
  float v=smoothstep(.0,.03,abs(q.y));float u=abs(fract((abs(q.y)*1.1-q.x)*5.)-.5);l=.45+.3*step(0.,q.y)+.18*smoothstep(.02,.12,u)*v;}
 else if(c<10.5){float rr=r+(fbm(p*2.6+4.)-.5)*.55+(n(vec2(a*7.,2.))-.5)*.16;d=1.-smoothstep(.3,.86,rr);d*=.72+.5*b;d=clamp(d,0.,1.)*(1.-smoothstep(.85,.97,r));l=.3+.5*fbm(p*7.);k=(1.-smoothstep(.04,.42,rr))*.8;}
 else if(c<11.5){float m=0.;for(int i=0;i<7;i++){float q=float(i);float aa=q*.8976+h(vec2(q,1.))*.6;vec2 u=vec2(cos(aa),sin(aa));float t=dot(p,u),s=dot(p,vec2(-u.y,u.x));float len=.5+.42*h(vec2(q,5.));
   float w=(n(vec2(t*7.,q*9.))-.5)*.3*t+(n(vec2(t*23.,q))-.5)*.07;float th=.05*(1.-t/len);m=max(m,(1.-smoothstep(th*.55,th,abs(s-w)))*step(0.,t)*step(t,len));
   float s2=s-w-(t-.35)*(h(vec2(q,3.))>.5?.8:-.8);m=max(m,(1.-smoothstep(.01,.022,abs(s2)))*step(.35,t)*step(t,.35+.3*h(vec2(q,8.))));}
  d=m*edge(p);l=.25;}
 else if(c<12.5){float s=0.;for(int i=0;i<7;i++){float q=float(i);float aa=q*.9+h(vec2(q,4.))*.7;float df=abs(atan(sin(a-aa),cos(a-aa)));float len=.5+.45*h(vec2(q,6.));s=max(s,(1.-smoothstep(0.,.2*(1.-r/len)+.01,df))*(1.-smoothstep(len*.5,len,r)));}
  d=max(s,pow(clamp(1.-r*1.5,0.,1.),1.3));k=max(1.-smoothstep(.05,.3,r),s*(1.-r)*.8);}
 else if(c<13.5){float u=abs(p.y);float e=1.-smoothstep(.66,.8,u);float gr=smoothstep(.1,.24,abs(fract(p.x*4.+u*1.4)-.5));gr*=smoothstep(.02,.07,abs(u-.3));d=e*mix(.55,1.,gr)*(.7+.5*b)*(1.-smoothstep(.8,1.,abs(p.x)));l=.3;}
 else if(c<14.5){float rr=r+(b-.5)*.05;float w=0.;w+=exp(-pow((rr-.84)*24.,2.));w+=.6*exp(-pow((rr-.6)*24.,2.));w+=.35*exp(-pow((rr-.38)*24.,2.));d=clamp(w,0.,1.)*(1.-smoothstep(.9,.97,r));l=.5+.5*sin(a+2.2);k=w*l;}
 else{float m=.9-r*1.5-(fbm(p*2.2+2.)-.5)*.7;for(int i=0;i<9;i++){float q=float(i);float aa=q*.7+h(vec2(q,2.));float o=.6+.22*h(vec2(q,7.));vec2 z=p-vec2(cos(aa),sin(aa))*o;m=max(m,1.-length(z)/(.05+.09*h(vec2(q,3.))));}
  d=smoothstep(0.,.1,m)*(1.-smoothstep(.88,.96,r));l=.4+.35*smoothstep(.3,.04,m);k=smoothstep(.66,.8,fbm(p*4.+1.))*smoothstep(.1,.3,m);}
 gl_FragColor=vec4(d,l,b,clamp(k,0.,1.));}`;

const VERT = `precision highp float;
attribute vec4 aA,aB,aC,aD,aE,aF,aG,aH;
uniform float uT;uniform vec3 uWind,uFlashP,uFlashC;
varying vec2 vUv;varying vec4 vC0,vC1,vS;varying vec3 vL;varying vec3 vH;
#include <fog_pars_vertex>
void main(){
 float t=uT-aA.w,f=t/aB.w;
 if(t<0.||f>=1.){gl_Position=vec4(0.,0.,2.,1.);vUv=vec2(0.);vC0=vC1=vS=vec4(0.);vL=vec3(0.);vH=vec3(0.);return;}
 float mode=aF.y,k=max(aC.z,.0001),e=exp(-k*t),q=(1.-e)/k;
 vec3 P=aA.xyz,V=aB.xyz;
 if(mode<2.5||mode>3.5){P+=V*q;V*=e;P.y-=aC.w*(k<.01?.5*t*t:(t-q)/k);V.y-=aC.w*q;}
 vec3 tb=vec3(sin(t*2.3+aG.y*6.)+.5*sin(t*5.1+aG.y*17.),.35*cos(t*2.9+aG.y*11.),cos(t*1.9+aG.y*23.)+.5*cos(t*4.3+aG.y*5.));
 P+=tb*aH.x*(1.-e)+uWind*aH.y*t;
 float fl=aG.z,land=0.;
 if(aC.w>0.&&mode<1.5&&P.y<fl){land=1.;P.y=fl+.01;V*=.05;}
 float gr=1.-pow(1.-f,aH.z);float S=mix(aC.x,aC.y,gr);
 float rot=aF.z+aF.w*(1.-exp(-1.2*t))/1.2;
 vec2 c=position.xy;vec3 W;vec4 mv;float asp=max(aG.w,.0001);
 if(mode>1.5&&mode<2.5){float cs=cos(rot),sn=sin(rot);vec2 o=vec2(c.x*asp,c.y)*S;W=vec3(P.x+o.x*cs-o.y*sn,fl+.03,P.z+o.x*sn+o.y*cs);mv=viewMatrix*vec4(W,1.);}
 else if(mode>3.5){vec3 d=normalize(V+vec3(1e-4,0.,0.));vec3 u=normalize(cross(d,abs(d.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),v=cross(d,u);float cs=cos(rot),sn=sin(rot);vec2 o=mat2(cs,sn,-sn,cs)*c*S;W=P+u*o.x+v*o.y;mv=viewMatrix*vec4(W,1.);}
 else if(mode>2.5){vec3 A=(viewMatrix*vec4(P,1.)).xyz,B=(viewMatrix*vec4(P+aB.xyz,1.)).xyz;vec2 dd=B.xy-A.xy;vec2 s=normalize(vec2(-dd.y,dd.x)+1e-5);vec3 m=mix(A,B,c.x*.5+.5);m.xy+=s*c.y*S;mv=vec4(m,1.);W=mix(P,P+aB.xyz,c.x*.5+.5);}
 else{mv=viewMatrix*vec4(P,1.);vec2 o;
  if(mode>.5){vec3 vv=mat3(viewMatrix)*V;float L=length(vv.xy);vec2 dr=L>.001?vv.xy/L:vec2(1.,0.);float len=S+L*aG.w;o=dr*c.x*len+vec2(-dr.y,dr.x)*c.y*S;}
  else{float cs=cos(rot),sn=sin(rot);o=mat2(cs,sn,-sn,cs)*(c*vec2(asp,1.))*S;}
  mv.xy+=o;W=P+vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*o.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*o.y;}
 float cell=aF.x;vec2 uv=c*.5*.97+.5;
 vUv=(vec2(mod(cell,4.),floor(cell*.25))+uv)*.25;
 vC0=aD;vC1=aE;vS=vec4(f,aG.x,land,mode);
 vec3 fd=W-uFlashP;vL=uFlashC*exp(-dot(fd,fd)*.09);
 vH=vec3(W.y-fl,mode<.5?S*.45:0.,aH.w);
 gl_Position=projectionMatrix*mv;
 vec4 mvPosition=mv;
 #include <fog_vertex>
}`;

const FRAG = `precision highp float;
uniform sampler2D uTex;uniform vec3 uAmb;varying vec2 vUv;varying vec4 vC0,vC1,vS;varying vec3 vL;varying vec3 vH;
#include <fog_pars_fragment>
void main(){
 vec4 s=texture2D(uTex,vUv);float f=vS.x;
 float er=vS.y*f;float a=s.r;
 a*=smoothstep(er-.02,er+.28,mix(s.b*1.25,s.r,.45)+.02);
 float inn=smoothstep(0.,.06,f+.02),out_=1.-smoothstep(.55,1.,f);
 a*=vC0.a*inn*out_*(1.-vS.z*.55);
 if(vH.y>0.)a*=smoothstep(0.,vH.y,vH.x+vH.y*.25);
 if(a<.004)discard;
 float g=vC1.a;
 float heat=clamp(s.a*1.25*(1.-f*.9)+.25*(1.-f),0.,1.);
 vec3 hot=mix(vC1.rgb,vC0.rgb,smoothstep(.05,.6,heat));hot*=.18+1.08*s.g;hot+=vC0.rgb*pow(s.a,2.)*(1.-f)*.5;
 vec3 lit=mix(vC0.rgb,vC1.rgb,f)*(uAmb*(.3+1.15*s.g)+vL*(1.25-.7*s.g))+uAmb*s.a*vH.z;
 vec3 col=mix(lit,hot,step(.02,g));
 #ifdef USE_FOG
  #ifdef FOG_EXP2
   float ff=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
  #else
   float ff=smoothstep(fogNear,fogFar,vFogDepth);
  #endif
  col=mix(col,g>.02?vec3(0.):fogColor,ff*(g>.02?.75:1.));
 #endif
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-g));
}`;

// Обломки: настоящие объёмные тела с отскоком. Та же формула есть в JS (path) — для дымных хвостов.
const SVERT = `precision highp float;attribute vec4 iA,iB,iC,iD;uniform float uT;uniform vec3 uFlashP,uFlashC;varying vec3 vN,vCol,vL;varying float vHot;
#include <fog_pars_vertex>
mat3 rotM(vec3 a,float g){float c=cos(g),s=sin(g),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
void main(){float t=uT-iA.w,f=t/iB.w;if(t<0.||f>=1.){gl_Position=vec4(0.,0.,2.,1.);vN=vCol=vL=vec3(0.);vHot=0.;return;}
 float G=9.81,fl=iC.z+iC.x*.45,y=max(iA.y,fl),vy=iB.y,left=t,h=1.,run=0.;
 for(int i=0;i<5;i++){float T=(vy+sqrt(max(0.,vy*vy+2.*G*(y-fl))))/G;if(left<T){run+=left*h;y+=vy*left-.5*G*left*left;left=0.;break;}
  run+=T*h;left-=T;vy=abs(vy-G*T)*.36;y=fl;h*=.62;if(vy<.35){run+=(1.-exp(-3.*left))/3.*h;break;}}
 vec3 P=vec3(iA.x+iB.x*run,y,iA.z+iB.z*run);float s=iC.y;
 vec3 ax=normalize(vec3(sin(s*7.),cos(s*13.),sin(s*3.+1.)));mat3 R=rotM(ax,s*6.+run*(5.+9.*fract(s*5.)));
 vec3 sc=vec3(1.+.45*sin(s*31.),1.+.35*sin(s*17.),1.+.4*cos(s*23.));if(iC.w>.5)sc=vec3(1.);
 vec3 p=R*(position*sc)*iC.x*(1.-smoothstep(.86,1.,f));vN=normalize(R*(normal/sc));
 vCol=iD.rgb;vHot=iD.w*exp(-t*1.1);vec3 W=P+p;vec3 fd=W-uFlashP;vL=uFlashC*exp(-dot(fd,fd)*.05)*(.35+.65*max(0.,dot(vN,normalize(uFlashP-W+1e-4))));
 vec4 mvPosition=viewMatrix*vec4(W,1.);gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;
const SFRAG = `precision highp float;uniform vec3 uAmb,uSun;varying vec3 vN,vCol,vL;varying float vHot;
#include <fog_pars_fragment>
void main(){vec3 n=normalize(vN);float d=max(0.,dot(n,uSun));vec3 c=vCol*(uAmb*(.4+.35*n.y+.95*d)+vL)+pow(d,14.)*uAmb*.35;
 c+=vHot*(.35+.4*d+.35*abs(n.y))*mix(vec3(1.,.13,.01),vec3(1.5,.75,.25),vHot*.7);
 gl_FragColor=vec4(c,1.);
 #include <fog_fragment>
 #include <colorspace_fragment>
}`;

function flat(T, tris) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(tris, 3)); g.computeVertexNormals(); return g;
}
function shapes(T) {
  const jag = (geo, k, s) => { // общие вершины сдвигаются одинаково, щелей нет
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = 1 + k * (Math.sin(x * 9.1 + y * 5.7 + s) * .6 + Math.sin(z * 11.3 - x * 4.1 + s * 2) * .4);
      p.setXYZ(i, x * n, y * n, z * n);
    }
    g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
  };
  const slab = (pts, th, bend) => { // рваная выгнутая пластина с толщиной
    const v = [], n = pts.length, up = (p, s) => [p[0], bend * p[0] * p[0] + s * th, p[1]];
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], c = [0, 0];
      v.push(...up(c, 1), ...up(b, 1), ...up(a, 1), ...up(c, -1), ...up(a, -1), ...up(b, -1));
      v.push(...up(a, 1), ...up(b, 1), ...up(b, -1), ...up(a, 1), ...up(b, -1), ...up(a, -1));
    }
    return flat(T, v);
  };
  const lathe = (pr, seg) => { const g = new T.LatheGeometry(pr.map(p => new T.Vector2(...p)), seg).toNonIndexed(); g.deleteAttribute('uv'); return g; };
  return {
    rock: () => jag(new T.IcosahedronGeometry(.5, 1), .26, 1.7),
    plate: () => slab([[-.62, -.3], [-.2, -.5], [.12, -.33], [.55, -.42], [.68, .05], [.38, .2], [.42, .48], [-.1, .36], [-.5, .5], [-.44, .08]], .035, .35),
    glass: () => slab([[-.45, -.32], [.5, -.12], [.05, .5]], .02, 0),
    plank: () => slab([[-1.1, -.17], [-.4, -.2], [.7, -.18], [1.15, -.09], [.93, -.02], [1.2, .08], [.8, .19], [-.6, .2], [-1.02, .15], [-.9, .03]], .06, .04),
    shell: () => lathe([[0, -.5], [.15, -.5], [.15, -.45], [.12, -.43], [.13, -.4], [.13, .5], [.1, .5], [.1, -.35], [0, -.35]], 10),
    wheel: () => lathe([[.16, -.12], [.3, -.14], [.34, -.2], [.47, -.19], [.52, -.11], [.52, .11], [.47, .19], [.34, .2], [.3, .1], [.16, .12], [.0, .1]], 18),
  };
}
// Колесо, гильза и доска не растягиваются случайно
const RIGID = { shell: 1, wheel: 1 };

export function createFX(T, scene, { renderer, recipes = {}, air = 1600, ground = 220, solids = 72, atlas = 1024, ambient = 0x9aa4b4, gain = 1, sun = [-.45, .75, .48], random = Math.random } = {}) {
  if (!renderer) throw new Error('FX FORGE: нужен renderer');
  const rnd = random, rr = (r) => Array.isArray(r) ? r[0] + (r[1] - r[0]) * rnd() : (r || 0);
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
  const col = new T.Color(), cc = new Map();
  const color = (c) => { let v = cc.get(c); if (!v) { col.set(c); v = [col.r, col.g, col.b]; cc.set(c, v); } return v; };

  // --- атлас ---
  const target = new T.WebGLRenderTarget(atlas, atlas, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
  target.texture.anisotropy = 2;
  function bake() {
    const s = new T.Scene(), c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), g = new T.PlaneGeometry(2, 2);
    const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, blending: T.NoBlending, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: BAKE });
    s.add(new T.Mesh(g, m)); const old = renderer.getRenderTarget(), ac = renderer.autoClear;
    renderer.setRenderTarget(target); renderer.autoClear = true; renderer.render(s, c); renderer.setRenderTarget(old); renderer.autoClear = ac; g.dispose(); m.dispose();
  }
  bake();
  const canvas = renderer.domElement; canvas.addEventListener('webglcontextrestored', bake);

  const U = { uT: { value: 0 }, uTex: { value: target.texture }, uWind: { value: V() }, uAmb: { value: new T.Color(ambient) }, uSun: { value: V(...sun).normalize() }, uFlashP: { value: V() }, uFlashC: { value: V() } };
  const withFog = () => Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog), U);
  const root = new T.Group(); root.name = 'FX FORGE'; scene.add(root);
  let bytes = 0;

  function layer(cap, order, offset) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const data = new Float32Array(cap * STRIDE), buf = new T.InstancedInterleavedBuffer(data, STRIDE).setUsage(T.DynamicDrawUsage);
    'aA aB aC aD aE aF aG aH'.split(' ').forEach((n, i) => g.setAttribute(n, new T.InterleavedBufferAttribute(buf, 4, i * 4)));
    const m = new T.ShaderMaterial({ uniforms: withFog(), vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: true, side: T.DoubleSide,
      blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, premultipliedAlpha: true, polygonOffset: !!offset, polygonOffsetFactor: offset || 0, polygonOffsetUnits: offset || 0 });
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = order; mesh.visible = false; g.instanceCount = 0; root.add(mesh);
    return { cap, data, buf, mesh, g, m, head: 0, high: 0, dead: 0, from: -1, to: -1 };
  }
  const L = { air: layer(air, 20), ground: layer(ground, 10, -4) };
  const geos = shapes(T), S = {};
  function solidLayer(name) {
    if (S[name]) return S[name];
    const src = geos[name]; if (!src) throw new Error('FX FORGE: нет обломка «' + name + '»');
    const b = src(), g = new T.InstancedBufferGeometry(); g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal);
    const data = new Float32Array(solids * 16), buf = new T.InstancedInterleavedBuffer(data, 16).setUsage(T.DynamicDrawUsage);
    'iA iB iC iD'.split(' ').forEach((n, i) => g.setAttribute(n, new T.InterleavedBufferAttribute(buf, 4, i * 4)));
    const m = S.__m || (S.__m = new T.ShaderMaterial({ uniforms: withFog(), vertexShader: SVERT, fragmentShader: SFRAG, fog: true, side: T.DoubleSide }));
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; g.instanceCount = 0; root.add(mesh);
    return S[name] = { cap: solids, data, buf, mesh, g, m, head: 0, high: 0, dead: 0, from: -1, to: -1 };
  }
  const all = () => [L.air, L.ground, ...Object.keys(S).filter(k => k !== '__m').map(k => S[k])];
  function slot(l, death) {
    const i = l.head; l.head = (i + 1) % l.cap; l.high = Math.max(l.high, i + 1); l.dead = Math.max(l.dead, death);
    if (l.from < 0) l.from = l.to = i; else if (i === l.to + 1) l.to = i; else { l.from = Math.min(l.from, i); l.to = Math.max(l.to, i); }
    return i;
  }

  let now = 0, disposed = false; const streams = new Set(), timers = [], heat = [];
  const light = { position: V(), color: new T.Color(), intensity: 0 }; let lk = 0, lpow = 0;
  let trauma = 0, slow = 1, slowLeft = 0;
  const api = { root, recipes: { ...recipes }, quality: 1, groundHeight: () => 0, onEvent: null, sound: null, light, heat, wind: U.uWind.value, ambient: U.uAmb.value, texture: target.texture };

  // --- одна частица ---
  function put(o) {
    const l = o.mode === 'ground' ? L.ground : L.air, i = slot(l, now + (o.delay || 0) + o.life) * STRIDE, d = l.data, a = color(o.c0), b = color(o.c1);
    const br = (o.bright || 1) * (o.glow ? gain : 1);
    d.set([o.x, o.y, o.z, now + (o.delay || 0), o.vx || 0, o.vy || 0, o.vz || 0, o.life, o.s0, o.s1, o.drag || 0, o.gravity || 0,
      a[0] * br, a[1] * br, a[2] * br, o.alpha ?? 1, b[0] * br, b[1] * br, b[2] * br, o.glow || 0, SPRITES[o.sprite] ?? 0, MODES[o.mode] ?? 0, o.rot || 0, o.spin || 0,
      o.erode ?? 0, rnd(), o.floor || 0, o.stretch ?? 1, o.turb || 0, o.wind || 0, o.ease ?? 2, o.wet || 0], i);
  }
  // Положение обломка во времени: та же формула, что в SVERT
  function path(o, t, out) {
    const G = 9.81, fl = o.floor + o.size * .45; let y = Math.max(o.y, fl), vy = o.vy, left = t, h = 1, run = 0;
    for (let i = 0; i < 5; i++) {
      const T0 = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * G * (y - fl)))) / G;
      if (left < T0) { run += left * h; y += vy * left - .5 * G * left * left; break; }
      run += T0 * h; left -= T0; vy = Math.abs(vy - G * T0) * .36; y = fl; h *= .62;
      if (vy < .35) { run += (1 - Math.exp(-3 * left)) / 3 * h; break; }
    }
    return out.set(o.x + o.vx * run, y, o.z + o.vz * run);
  }
  const t1 = V(), t2 = V(), t3 = V(), aimV = V();
  function aim(layer, o) {
    const w = layer.aim || 'up';
    if (w === 'dir') aimV.copy(o.dir || o.normal || UP); else if (w === 'back') aimV.copy(o.dir || UP).negate(); else if (w === 'normal') aimV.copy(o.normal || UP); else if (w === 'side') aimV.crossVectors(o.dir || t1.set(0, 0, 1), UP); else aimV.copy(UP);
    if (aimV.lengthSq() < 1e-8) aimV.copy(UP); return aimV.normalize();
  }
  function cone(axis, spread, out) { // равномерно по конусу; spread=PI — во все стороны
    const c = 1 - rnd() * (1 - Math.cos(spread)), s = Math.sqrt(Math.max(0, 1 - c * c)), a = rnd() * TAU;
    t1.crossVectors(axis, Math.abs(axis.y) > .9 ? t3.set(1, 0, 0) : UP).normalize(); t2.crossVectors(axis, t1);
    return out.copy(axis).multiplyScalar(c).addScaledVector(t1, Math.cos(a) * s).addScaledVector(t2, Math.sin(a) * s);
  }
  const pick = (v) => Array.isArray(v) ? v[(rnd() * v.length) | 0] : v;

  function emitLayer(y, p, o, k = 1) {
    const sc = o.scale || 1, pw = o.power || 1, base = y.n ?? 1, floor = api.groundHeight(p.x, p.z), v = V();
    let n = base * (base > 3 ? api.quality * Math.min(1.6, Math.sqrt(pw)) : 1) * k; n = Math.floor(n) + (rnd() < n % 1 ? 1 : 0);
    const ax = aim(y, o).clone(), from = V();
    for (let i = 0; i < n; i++) {
      cone(ax, y.spread ?? Math.PI, v);
      if (y.ring) { const a = (i + rnd() * .7) / n * TAU; v.set(Math.cos(a), rr(y.lift), Math.sin(a)); }
      if (y.hemi && v.dot(UP) < 0) v.y *= -1;
      const sp = rr(y.speed) * sc * Math.sqrt(pw), R = (y.r || 0) * sc; from.copy(p);
      if (R) { const a = rnd() * TAU, q = Math.sqrt(rnd()) * R; from.x += Math.cos(a) * q; from.z += Math.sin(a) * q; from.y += rnd() * R * (y.tall ?? .4); }
      if (y.ringR) from.addScaledVector(v, y.ringR * sc);
      from.y += (y.dy || 0) * sc;
      const s0 = rr(y.size) * sc, life = rr(y.life), delay = rr(y.delay) + (y.step || 0) * i;
      if (y.solid) {
        const heard = y.land !== 0 && api.sound && api.sound.impact && (n <= 6 || i % Math.ceil(n / 6) === 0);
        const shape = pick(y.solid), l = solidLayer(shape), L2 = life, q = { x: from.x, y: from.y, z: from.z, vx: v.x * sp + rr(y.addX), vy: v.y * sp + rr(y.up) * Math.sqrt(sc), vz: v.z * sp, size: s0, floor };
        const j = slot(l, now + delay + L2) * 16, c = color(o.tint && y.tint ? o.tint : pick(y.color));
        l.data.set([q.x, q.y, q.z, now + delay, q.vx, q.vy, q.vz, L2, s0, rnd() * 9, floor, RIGID[shape] ? 1 : 0, c[0], c[1], c[2], y.hot || 0], j);
        if (heard) { const h0 = Math.max(0, q.y - floor - s0 * .45), up = Math.sqrt(q.vy * q.vy + 2 * 9.81 * h0), hit = (q.vy + up) / 9.81; if (hit > .12 && hit < L2) { api.sound.impact(shape, s0, path(q, hit, V()), delay + hit, up); if (s0 > .1) api.sound.impact(shape, s0, path(q, hit + .06, V()), delay + hit + 2 * up * .36 / 9.81, up * .36); } }
        if (y.trail) { const tr = y.trail, m = Math.ceil((tr.n || 10) * api.quality), at = V(), T0 = Math.min(L2, tr.time || .9); for (let u = 1; u <= m; u++) { const tt = T0 * u / m; path(q, tt, at); emitLayer({ ...tr, n: 1, trail: 0, delay: delay + tt, shrink: 1 - .6 * u / m }, at, o); } }
        continue;
      }
      const cs = o.tint && y.tint ? [o.tint, y.color?.[1] ?? o.tint] : (y.color || ['#fff', '#fff']), grow = y.grow ?? 1, sh = y.shrink || 1, md = y.mode || 'face';
      let rot = y.align ? Math.atan2((o.dir || UP).z, (o.dir || UP).x) : y.keep ? 0 : rnd() * TAU; if (y.sway) rot = (rnd() - .5) * y.sway;
      put({ sprite: pick(y.sprite), mode: md, x: from.x, y: from.y, z: from.z, vx: v.x * sp, vy: v.y * sp + rr(y.up) * sc, vz: v.z * sp, life, delay, s0: s0 * sh, s1: s0 * grow * sh, drag: y.drag, gravity: (y.gravity || 0), c0: cs[0], c1: cs[1], alpha: rr(y.alpha ?? 1), glow: y.glow, rot, spin: (rnd() - .5) * 2 * (y.spin || 0), erode: y.erode, floor, stretch: y.stretch ?? 1, turb: (y.turb || 0) * sc, wind: y.wind, ease: y.ease, bright: y.bright, wet: y.wet });
    }
  }
  // Особые построения: луч, пуля, молния, спиральный след
  const build = {
    beam(y, p, o) { const e = o.to || t1.copy(p).addScaledVector(o.dir || UP, 6); put({ sprite: y.sprite || 'spark', mode: 'beam', x: p.x, y: p.y, z: p.z, vx: e.x - p.x, vy: e.y - p.y, vz: e.z - p.z, life: rr(y.life), delay: rr(y.delay), s0: rr(y.size), s1: rr(y.size) * (y.grow ?? 1), c0: y.color[0], c1: y.color[1], glow: y.glow, alpha: y.alpha, erode: y.erode, bright: y.bright }); },
    bullet(y, p, o) { const e = (o.to || t1.copy(p).addScaledVector(o.dir || UP, 12)).clone(), d = e.sub(p), len = d.length(), sp = y.speed || 70; d.divideScalar(len || 1); put({ sprite: 'spark', mode: 'streak', x: p.x, y: p.y, z: p.z, vx: d.x * sp, vy: d.y * sp, vz: d.z * sp, life: Math.max(.05, len / sp), s0: rr(y.size), s1: rr(y.size), c0: y.color[0], c1: y.color[1], glow: 1, stretch: y.stretch ?? .018, floor: -99, ease: 1, bright: y.bright }); },
    bolt(y, p, o) {
      const e = o.to || t1.copy(p).addScaledVector(o.dir || UP, 4), d = V().subVectors(e, p), len = d.length(), u = V().crossVectors(d, Math.abs(d.y) > len * .9 ? V(1, 0, 0) : UP).normalize(), w = V().crossVectors(d, u).normalize(), N = Math.max(4, Math.min(14, Math.round(len * 1.6)));
      for (let c = 0; c < (y.n || 2); c++) {
        const dl = c * (y.step || .06), a = V().copy(p), b = V(), am = len * .07;
        const seg = (A, B, s, al) => { for (const [ss, cl, aa] of [[s * 5, y.color[1], .35], [s, y.color[0], 1]]) put({ sprite: 'line', mode: 'beam', x: A.x, y: A.y, z: A.z, vx: (B.x - A.x) * 1.04, vy: (B.y - A.y) * 1.04, vz: (B.z - A.z) * 1.04, life: rr(y.life), delay: dl, s0: ss, s1: ss * .4, c0: cl, c1: y.color[1], glow: 1, alpha: aa * al, ease: 1, bright: y.bright }); };
        for (let i = 1; i <= N; i++) {
          b.copy(p).addScaledVector(d, i / N); if (i < N) b.addScaledVector(u, (rnd() - .5) * 2 * am).addScaledVector(w, (rnd() - .5) * 2 * am); seg(a, b, y.size, 1);
          if (rnd() < .3 && i < N) { const q = b.clone().addScaledVector(u, (rnd() - .5) * am * 6).addScaledVector(w, (rnd() - .5) * am * 6).addScaledVector(d, .1); seg(b, q, y.size * .5, .7); }
          a.copy(b);
        }
      }
    },
    spiral(y, p, o) {
      const e = o.to || t1.copy(p).addScaledVector(o.dir || UP, 8), d = V().subVectors(e, p), len = d.length(), u = V().crossVectors(d, UP).normalize(), w = V().crossVectors(d, u).normalize(), N = Math.round(len * (y.dense || 7) * api.quality), at = V(), ph = rnd() * TAU, sp = y.speed || 22;
      if (u.lengthSq() < .5) { u.set(1, 0, 0); w.set(0, 0, 1); }
      for (let i = 0; i < N; i++) { const f = i / N; for (let s = 0; s < (y.arms || 2); s++) { const a = ph + f * len * 2.1 + s * TAU / (y.arms || 2), r = y.radius || .16; at.copy(p).addScaledVector(d, f).addScaledVector(u, Math.cos(a) * r).addScaledVector(w, Math.sin(a) * r); emitLayer({ ...y.puff, delay: f * len / sp, n: 1 }, at, o); } }
      if (y.head) { const g = { ...y.head, speed: sp }; build.bullet(g, p, o); }
    },
  };

  function run(rec, p, o) {
    if (rec.wild && !o.to) { const a = rnd() * TAU, l = rec.wild * (o.scale || 1) * (.5 + rnd() * .5); o = { ...o, to: V(p.x + Math.cos(a) * l, p.y + (rnd() - .25) * l * .7, p.z + Math.sin(a) * l) }; }
    for (const y of rec.layers || []) y.build ? build[y.build](y, p, o) : emitLayer(y, p, o);
    if (rec.light) flash(p, rec.light, o.power || 1);
    if (rec.shake) trauma = Math.min(1, trauma + rec.shake * (o.power || 1));
    if (rec.slow) { slow = rec.slow[0]; slowLeft = rec.slow[1]; }
    if (rec.heat && heat.length < 4) heat.push({ position: V().copy(p).setY(p.y + (rec.heat.dy || 0)), radius: rec.heat.radius * (o.scale || 1), strength: rec.heat.strength, life: rec.heat.life, t: 0 });
    for (const a of rec.after || []) { const n = pick2(a.n ?? 1); for (let i = 0; i < n; i++) { const q = p.clone(), g = rnd() * TAU, r = rr(a.r); q.x += Math.cos(g) * r; q.z += Math.sin(g) * r; if (o.ends) q.copy(o.ends[i % o.ends.length]); else if (a.end && o.to) q.copy(o.to); timers.push({ at: now + rr(a.at) + i * (a.step || 0), name: a.play, p: q, o: { ...o, scale: (o.scale || 1) * (a.scale || 1), ends: null, to: null } }); } }
    if (rec.event && api.onEvent) api.onEvent(rec.event, p, o);
  }
  const pick2 = (n) => Array.isArray(n) ? Math.round(rr(n)) : n;
  function flash(p, l, pw) { const c = color(l.color); lpow = l.power * pw; lk = 1 / l.life; light.position.copy(p); light.position.y += .5; light.color.setRGB(c[0], c[1], c[2]); light.intensity = lpow; }

  // не Object.assign: он вычислил бы геттеры один раз и заморозил их
  Object.defineProperties(api, Object.getOwnPropertyDescriptors({
    add(name, rec) { api.recipes[name] = rec; return api; },
    // Разовый эффект. o: dir, normal, to, scale, power, tint, ends[]
    play(name, p, o = {}) {
      const rec = api.recipes[name]; if (!rec) throw new Error('FX FORGE: нет эффекта «' + name + '»'); if (disposed) return;
      if (rec.stream) { const h = api.start(name, p.clone(), o); timers.push({ at: now + (o.time || 1.6), stop: h }); return h; }
      if (api.sound) api.sound.play(name, p, o, rec); run(rec, p, o);
    },
    // Непрерывный эффект. where: Vector3 (живой, можно двигать) или функция(o) → Vector3
    start(name, where, o = {}) {
      const rec = api.recipes[name]; if (!rec) throw new Error('FX FORGE: нет эффекта «' + name + '»');
      const h = { rec, where, o, last: null, acc: 0, rate: 1, stop() { streams.delete(h); if (h.snd) h.snd.stop(); } }; if (api.sound) h.snd = api.sound.loop(name, rec, o); streams.add(h); return h;
    },
    update(dt, camera) {
      if (disposed || !(dt > 0)) return; dt = Math.min(dt, .1);
      now += dt; U.uT.value = now;
      for (let i = timers.length - 1; i >= 0; i--) if (now >= timers[i].at) { const t = timers.splice(i, 1)[0]; t.stop ? t.stop.stop() : api.play(t.name, t.p, t.o); }
      for (const h of streams) {
        const p = typeof h.where === 'function' ? h.where(h.o) : h.where; if (!p) { if (h.snd) h.snd.p = null; continue; }
        if (!h.last) h.last = p.clone(); const gap = h.last.distanceTo(p); if (h.snd) { h.snd.p = p; h.snd.speed = gap / dt; }
        if (h.rec.every) { h.acc += gap; while (h.acc >= h.rec.every) { h.acc -= h.rec.every; const f = gap ? 1 - h.acc / gap : 1; for (const y of h.rec.layers) emitLayer(y, h.last.clone().lerp(p, f), h.o); } }
        else for (const y of h.rec.layers) emitLayer({ ...y, delay: (y.delay ? rr(y.delay) : 0) }, h.last.clone().lerp(p, rnd()), h.o, dt * h.rate);
        h.last.copy(p);
      }
      if (light.intensity > 0) { const q = Math.max(0, light.intensity / lpow - dt * lk * (.35 + light.intensity / lpow)); light.intensity = lpow * q; if (q < .004) light.intensity = 0; }
      U.uFlashP.value.copy(light.position); U.uFlashC.value.set(light.color.r, light.color.g, light.color.b).multiplyScalar(light.intensity * .28);
      trauma = Math.max(0, trauma - dt * 1.4); if (slowLeft > 0) slowLeft -= dt; else slow += (1 - slow) * Math.min(1, dt * 5);
      for (let i = heat.length - 1; i >= 0; i--) if ((heat[i].t += dt) >= heat[i].life) heat.splice(i, 1);
      if (api.sound) { if (camera) api.sound.listener(camera); api.sound.update(dt, slow); }
      bytes = 0; let busy = false;
      for (const l of all()) {
        const alive = l.dead > now; if (alive) busy = true; else if (l.from < 0) { l.head = l.high = 0; }
        l.mesh.visible = alive; l.g.instanceCount = l.high;
        if (l.from >= 0) { const s = l.buf.stride, a = l.from * s, n = (l.to - l.from + 1) * s; l.buf.addUpdateRange(a, n); l.buf.needsUpdate = true; bytes += n * 4; l.from = l.to = -1; }
      }
      if (!busy && !timers.length && now > 600) { now = 0; for (const l of all()) l.dead = l.head = l.high = 0; } // длинная игра: время не теряет точность
    },
    // Мягкая тряска: сумма синусов, без случайных рывков. Прибавить к камере ПОСЛЕ её движения.
    shake(out, amount = .35) { const k = trauma * trauma * amount, t = now; return out.set((Math.sin(t * 31) + .6 * Math.sin(t * 47 + 1)) * k, (Math.sin(t * 37 + 2) + .6 * Math.sin(t * 53)) * k * .8, Math.sin(t * 29 + 4) * k * .5); },
    get timeScale() { return slow; },
    get stats() { const a = all(); return { layers: a.filter(l => l.mesh.visible).length, slots: a.reduce((s, l) => s + (l.mesh.visible ? l.high : 0), 0), uploadBytes: bytes, streams: streams.size, busy: a.some(l => l.dead > now) || timers.length > 0 }; },
    clear() { streams.clear(); if (api.sound) api.sound.clear(); timers.length = heat.length = 0; light.intensity = 0; trauma = 0; slow = 1; for (const l of all()) { l.data.fill(0); l.dead = l.head = l.high = 0; l.from = l.to = -1; l.mesh.visible = false; l.buf.needsUpdate = true; } },
    dispose() { if (disposed) return; disposed = true; canvas.removeEventListener('webglcontextrestored', bake); streams.clear(); if (api.sound) api.sound.clear(); timers.length = 0; for (const l of all()) { l.g.dispose(); l.m.dispose(); } target.dispose(); scene.remove(root); },
  }));
  return api;
}

// Марево: добавить в свою пост-обработку (второй раз сцену рисовать нельзя).
// uniform vec4 uHeat[4]: xy — центр на экране 0..1, z — радиус по высоте экрана, w — сила.
export const HEAT_GLSL = `uniform vec4 uHeat[4];vec2 heatUV(vec2 uv,float t,float asp){for(int i=0;i<4;i++){vec4 h=uHeat[i];if(h.w<=0.)continue;vec2 d=(uv-h.xy)*vec2(asp,1.);float m=1.-smoothstep(h.z*.3,h.z,length(d));
uv+=m*h.w*vec2(sin(uv.y*70.-t*9.)+sin(uv.x*43.+t*6.),cos(uv.x*61.-t*7.))*.5;}return uv;}`;
export function writeHeat(fx, camera, arr, tmp) {
  for (let i = 0; i < 4; i++) { const h = fx.heat[i]; if (!h) { arr[i].set(0, 0, 0, 0); continue; }
    tmp.copy(h.position); const f = h.t / h.life; tmp.y += f * .6; const d = Math.max(.5, camera.position.distanceTo(tmp)); tmp.project(camera);
    arr[i].set(tmp.x * .5 + .5, tmp.y * .5 + .5, h.radius * (1 + f * .6) / (2 * d * Math.tan((camera.fov || 50) * Math.PI / 360)), h.strength * (1 - f) * Math.min(1, f * 8)); }
}
