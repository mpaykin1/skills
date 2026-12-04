// Real ASCII Converter: Cascades v4.1 semantic cell layers. No geometry, palette or dictionary changes.
// colors is the existing material registry [backgroundRGB255, inkRGB255, dictionary].
// dicts is the existing exact material-slot -> atlas glyph ID table (8 slots each).
export function createCellShaders({names,colors,dicts,chars}) {
 if(!Array.isArray(names)||!names.length||names.length>32||!names.includes('sky')||colors.length!==names.length||dicts.length!==names.length||dicts.some(d=>d.length!==8||d.some(x=>!Number.isInteger(x)||x<0||x>=chars.length))) throw Error('Incompatible semantic metadata; use lossless host adapter');
 const M=Object.fromEntries(names.map((n,i)=>[n,i]));
 const palette=colors.map(c=>`vec3(${c[0].map(x=>(x/255).toFixed(4)).join(',')})`).join(',');
 const inks=colors.map(c=>`vec3(${c[1].map(x=>(x/255).toFixed(4)).join(',')})`).join(',');
 const table=dicts.flat().join(',');
const EMIS=names.map(k=>({gold: 1.0, window: 1.15, foam: 0.45, cascade: 0.14, waterLight: 0.08, sky: 0.65, sail: 0.12, skin: 0.08})[k]||0).map(x=>x.toFixed(3)).join(',');
const GRP={sky:0,haze:0,rock:1,rockDark:1,riverbed:1,grass:2,grassLit:2,forest:2,vine:2,water:3,waterLight:3,foam:3,cascade:4,sand:5,wall:6,gold:6,window:6,shadow:6,wood:7,boat:7,roof:8,sail:9,sailDark:9,hero:10,skin:10};const GRPS=names.map(k=>GRP[k]??11).join(',');
const SHARP=`#version 300 es
precision highp float;out vec4 frag;uniform sampler2D uScene;uniform vec2 uGrid;
const int gr[${colors.length}]=int[${colors.length}](${GRPS});
vec4 cell(ivec2 c){return texelFetch(uScene,clamp(c,ivec2(0),ivec2(uGrid)-1),0);}
int grp(vec4 d){return gr[clamp(int(floor(d.a*255.+.5))/8,0,${colors.length-1})];}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);vec4 d=cell(c);int g=grp(d);vec3 avg=vec3(0);float edge=0.,L=lum(d.rgb);
for(int k=0;k<4;k++){ivec2 o=k==0?ivec2(1,0):k==1?ivec2(-1,0):k==2?ivec2(0,1):ivec2(0,-1);vec4 n=cell(c+o);avg+=n.rgb;if(grp(n)!=g&&g!=0){float dl=lum(n.rgb)-L;edge=max(edge,.55+clamp(dl*4.,-.35,.45));}}
avg*=.25;vec3 col=d.rgb+(d.rgb-avg)*.55;col*=1.-edge*.42;
frag=vec4(clamp(col,0.,1.),d.a);}`;
const GLOW=`#version 300 es
precision highp float;out vec4 frag;uniform sampler2D uScene;uniform vec2 uGrid;uniform vec3 uMoon;uniform float uTime;
const float em[${colors.length}]=float[${colors.length}](${EMIS});
vec4 cell(ivec2 c){return texelFetch(uScene,clamp(c,ivec2(0),ivec2(uGrid)-1),0);}
vec3 bright(ivec2 c){vec4 d=cell(c);int m=clamp(int(floor(d.a*255.+.5))/8,0,${colors.length-1});float l=dot(d.rgb,vec3(.2126,.7152,.0722));return d.rgb*(smoothstep(.55,.95,l)*.6+em[m]*smoothstep(.12,.5,l));}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);vec3 s=vec3(0);float ws=0.;for(int j=-3;j<=3;j++)for(int i=-3;i<=3;i++){float w=exp(-float(i*i+j*j)*.2);s+=bright(c+ivec2(i,j))*w;ws+=w;}s*=1.15/ws;
if(uMoon.z>0.){vec2 uv=gl_FragCoord.xy/uGrid,dir=uMoon.xy-uv;float acc=0.,dec=1.;for(int k=0;k<16;k++){vec2 q=uv+dir*float(k)/16.*.75;if(any(lessThan(q,vec2(0.)))||any(greaterThanEqual(q,vec2(1.))))break;vec4 d=cell(ivec2(q*uGrid));acc+=(int(floor(d.a*255.+.5))/8==${M.sky}?1.:0.)*dec;dec*=.9;}s+=acc*.055*exp(-length(dir*vec2(1.,.8))*2.4)*(.9+.1*sin(uTime*.6))*vec3(.35,.52,.64);}
frag=vec4(s,1.);}`;
const COMPOSE=`#version 300 es
precision highp float;out vec4 frag;uniform sampler2D uScene,uAtlas,uGlow;uniform vec2 uGrid,uCell,uRes;uniform float uTime,uGlitch;const int ds[${colors.length*8}]=int[${colors.length*8}](${table});const vec3 pal[${colors.length}]=vec3[${colors.length}](${palette});const vec3 inks[${colors.length}]=vec3[${colors.length}](${inks});
vec3 cellAt(vec2 p){vec2 uv=fract(p);vec4 data=texelFetch(uScene,ivec2(clamp(floor(p),vec2(0),uGrid-1.)),0);int code=int(floor(data.a*255.+.5)),m=clamp(code/8,0,${colors.length-1}),slot=code%8;float id=float(ds[m*8+slot]);float mask=texture(uAtlas,vec2((id+clamp(uv.x,.02,.98))/${chars.length}.,1.-uv.y)).r;vec3 c=data.rgb;float lum=clamp(dot(c,vec3(.2126,.7152,.0722))/max(.09,dot(pal[m],vec3(.2126,.7152,.0722))),.48,1.05);vec3 ink=clamp(c+(inks[m]-pal[m])*lum*1.32+.03,0.,1.);return mix(c*.9,ink,smoothstep(.08,.62,mask));}
float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 p=gl_FragCoord.xy/uCell;float row=floor(p.y),gt=floor(uTime*13.),gh=rnd(vec2(row,gt));p.x+=step(1.-uGlitch*.16,gh)*(fract(gh*91.7)-.5)*uGlitch*7.;
vec2 cc=gl_FragCoord.xy/uRes-.5;float r2=dot(cc,cc);vec2 off=cc*r2*(1.15+uGlitch*2.2);
vec3 base=cellAt(p);vec3 col=vec3(cellAt(p+off).r,base.g,cellAt(p-off).b);
vec3 g=texture(uGlow,p/uGrid).rgb;col=1.-(1.-col)*(1.-g*.75);
col*=mix(1.,.5,smoothstep(.1,.5,r2));col*=1.+.025*sin(uTime*.7);
col+=(rnd(gl_FragCoord.xy+fract(uTime*7.31)*317.)-.5)*.04;
frag=vec4(clamp(col,0.,1.),1.);}`;

return {SHARP,GLOW,COMPOSE};
}
export const HULL_MASK_GLSL = "bool hullMask(vec3 p){vec3 d=p-uBoat;float c=cos(uYaw),s=sin(uYaw);vec3 q=vec3(c*d.x+s*d.z,d.y,-s*d.x+c*d.z);float cp=cos(uPitch),sp=sin(uPitch);q=vec3(cp*q.x+sp*q.y,-sp*q.x+cp*q.y,q.z);float cr=cos(uRoll),sr=sin(uRoll);q=vec3(q.x,cr*q.y+sr*q.z,-sr*q.y+cr*q.z);return abs(q.y)<1.2&&sq(q.x/1.82)+sq(q.z/.74)<1.;}";
export function cameraStep(state,eye,target,dt){if(!state)return {e:eye.slice(),t:target.slice()};for(let a=0;a<3;a++){const k=1-Math.exp(-Math.max(0,dt)*(a===1?5.5:3.2));state.e[a]+=(eye[a]-state.e[a])*k;state.t[a]+=(target[a]-state.t[a])*k;}return state;}
export function glitchStep(value,pitch,dt){const target=.035+Math.max(0,Math.min(.85,-pitch*.9));return value+(target-value)*(1-Math.exp(-Math.max(0,dt)*4));}
export function createCellTargets(gl){let sharp=null,glow=null,w=0,h=0;function free(a){if(a){gl.deleteTexture(a.texture);gl.deleteFramebuffer(a.framebuffer);}}function make(width,height,filter){const texture=gl.createTexture(),framebuffer=gl.createFramebuffer();try{gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete ASCII target');return {texture,framebuffer};}catch(e){free({texture,framebuffer});throw e;}}return {resize(width,height){if(width===w&&height===h&&sharp&&glow)return;const prevTex=gl.getParameter(gl.TEXTURE_BINDING_2D),prevRead=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),prevDraw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);let a,b;try{a=make(width,height,gl.NEAREST);b=make(width,height,gl.LINEAR);free(sharp);free(glow);sharp=a;glow=b;w=width;h=height;}catch(e){free(a);free(b);throw e;}finally{gl.bindTexture(gl.TEXTURE_2D,prevTex);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,prevRead);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,prevDraw);}},get sharp(){return sharp},get glow(){return glow},dispose(){free(sharp);free(glow);sharp=glow=null;w=h=0;}};}
