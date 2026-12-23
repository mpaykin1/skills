// Кузница пропастей · рисование на чистом WebGL2 (без Three.js). Для Three.js — three.js рядом.
import { createRopes } from './ropes.js';
import { FAR } from './ground.js';

/** Вставить в шейдер СТАРОЙ земли: вырезает дыры, рисует кромку, тонкие трещинки и свечение перед расколом. */
export const GROUND_GLSL = `
uniform highp sampler2D uCF,uCL;uniform vec3 uCG;uniform vec4 uCO;
vec4 cfFix(vec2 p){return textureLod(uCF,(p-uCG.xy)*uCG.z,0.);}
float cfLive(vec2 p){return uCO.z>.5?textureLod(uCL,(p-uCG.xy)*uCG.z,0.).r:9.;}
bool cfIn(vec2 p){vec2 u=(p-uCG.xy)*uCG.z;return all(greaterThan(u,vec2(.004)))&&all(lessThan(u,vec2(.996)));}
// false = здесь дыра (discard). keepRav=true для собственной сетки оврага
bool cfCut(vec2 p,bool keepRav){if(!cfIn(p))return true;vec4 f=cfFix(p);if(min(f.r,cfLive(p)+uCO.x)<0.)return false;return keepRav||f.b<.012;}
vec3 cfShade(vec3 c,vec2 p,float n){if(!cfIn(p))return c;vec4 f=cfFix(p);float l=cfLive(p),e=min(f.r,l+uCO.x);
 c*=1.-.62*smoothstep(.026,.004,f.g)*(.35+.65*n);                 // волосяные трещинки
 c*=1.-.34*smoothstep(.42,.05,e)*smoothstep(.62,.30,n);           // подломанная кромка
 c+=c*.55*smoothstep(.16,.02,e)*n;                                // иней по краю
 c*=1.-.30*smoothstep(0.,1.,f.b)-.12*smoothstep(.02,.3,f.b);      // в овраге темнее
 float w=uCO.y*smoothstep(.10,-.55,l)*(.35+.65*smoothstep(.55,.40,abs(n-.5)*2.));c+=vec3(1.05,.30,.07)*w*.55;return c;}
`;

const HEAD0 = `uniform vec3 eye,lamp;uniform float tm;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float no(vec2 x){vec2 i=floor(x),a=fract(x);a=a*a*(3.-2.*a);return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),a.x),a.y);}
float fb(vec2 a){return .55*no(a)+.26*no(2.02*a+14.)+.13*no(4.15*a-21.)+.06*no(8.1*a+5.);}
vec3 sky(vec3 d){return vec3(.13,.125,.125);}`;

/** Исходники шейдеров стен и тумана (GLSL ES 3.0): одни и те же для чистого WebGL2 и для Three.js. */
export function chasmShaders(head = HEAD0) {
  const H = '#version 300 es\nprecision highp float;precision highp int;\n';
  const VS = H + `layout(location=0)in vec3 p;layout(location=1)in vec2 g;layout(location=2)in vec3 a;uniform mat4 uP;uniform float uShift;out vec3 wp;out vec2 dk;out float vg;void main(){wp=p;wp.xz-=g*min(uShift,a.x*1.02);dk=a.yz;vg=dot(p.xz,vec2(-g.y,g.x));gl_Position=uP*vec4(wp,1.);}`;
  const wallFS = (H + head + `in vec3 wp;in vec2 dk;in float vg;out vec4 o;uniform vec3 uFP,uFC,uEm;uniform float uDepth;
void main(){if(dk.x<-.02&&-dk.x>.12+1.05*smoothstep(.30,.72,fb(wp.xz*3.3+5.)))discard;vec3 V=normalize(eye-wp),n=normalize(cross(dFdx(wp),dFdy(wp)));if(dot(n,V)<0.)n=-n;float d=max(0.,dk.x),k=dk.y,q=wp.x*.8+wp.z*.6;
 float a=fb(vec2(q*1.7,wp.y*3.1)),b=no(vec2(q*9.,wp.y*13.)),f2=fb(wp.xz*3.2+vec2(.5,1.));vec3 L=normalize(lamp-wp);float key=max(0.,dot(n,L)),dl=length(lamp-wp);
 vec3 snow=vec3(.17+.17*smoothstep(.36,.67,f2)+.07*(no(wp.xz*18.)-.5)+.06*key)*vec3(1.09,1.014,.999)+vec3(.079,.037,.011)*exp(-dl*.2)*key;
 float st=d+.09*(a-.5)+.03*(b-.5);vec3 c=mix(vec3(.062,.060,.062),vec3(.135,.108,.086),smoothstep(.16,.24,st));c=mix(c,vec3(.098,.092,.090),smoothstep(.5,.78,st));
 float band=no(vec2(q*.45,wp.y*6.5+.8*a*3.));c*=.62+.75*band;c*=.75+.5*b;c+=vec3(.05,.048,.046)*smoothstep(.62,.8,fb(vec2(q*6.,wp.y*1.1)));       // пласты и сколы
 if(k>1.9){c=vec3(.085,.083,.084)*(.7+.7*fb(wp.xz*7.));if(k<2.2)c=mix(c,snow*.8,smoothstep(.30,.60,f2)*smoothstep(.35,.8,n.y));}
 c=mix(c,snow*.9,smoothstep(.55,.9,n.y)*smoothstep(.40,.62,f2)*exp(-d*.9)*(k<1.9?1.:0.));                                                        // снег на уступах
 float op=exp(-d*.42);c*=(.30+.42*max(0.,n.y)+.95*key*exp(-d*.25)+.35*max(0.,dot(n,normalize(vec3(-.4,.6,.5)))))*mix(op,1.,.06)*1.55;
 if(k>.5&&k<1.5||d<.05){float cl=smoothstep(.36,.62,fb(wp.xz*2.1+17.));vec3 li=mix(vec3(.082,.078,.077)*(.8+.5*b),snow*(.80+.22*b),.25+.75*cl);c=mix(c,li,k>.5&&k<1.5?1.:.6);}
 float glow=smoothstep(uDepth*.12,uDepth,d);float vein=smoothstep(.055,.0,abs(fb(vec2(q*1.1,wp.y*.9)+3.)-.5))*(.6+.4*sin(tm*.9+q*2.));c+=uEm*(glow*glow*.26+vein*.34*smoothstep(1.,3.2,d));
 vec3 e=uFP-wp;c+=uFC*exp(-dot(e,e)*.09)*(c*1.7+.012);float fog=smoothstep(3.,31.,length(eye-wp));c=mix(c,sky(-V),fog*.6);o=vec4(c,1.);}`);
  const mistFS = (H + head + `in vec3 wp;in vec2 dk;in float vg;out vec4 o;uniform vec3 uEm;uniform float uDepth,uA;void main(){float d=dk.x;vec2 w=wp.xz;float t=tm*.10,n=fb(w*.55+vec2(t,-t*.7)+d+.6*fb(w*1.1-t*1.4));
 if(dk.y>3.5){float v=fb(w*.9+vec2(-t*.6,t));float r=smoothstep(.07,.0,abs(v-.5));o=vec4(uEm*(.05+.75*r*smoothstep(.35,.65,no(w*.7+t))),1.);return;}
 float a=smoothstep(.36,.70,n)*(.20+.10*d);vec3 c=mix(vec3(.140,.131,.128),uEm*.40,smoothstep(1.4,uDepth*.75,d)*.45);o=vec4(c*a,a)*uA;}`);
  return { H, VS, wallFS, mistFS };
}

export function createChasmRenderer(gl, G, { head = HEAD0, setShared = null, ember = [.95, .26, .06], units = [5, 6], roots = 14 } = {}) {
  const mk = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error('chasm ' + gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('chasm ' + gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
  const { H, VS, wallFS, mistFS } = chasmShaders(head), wall = mk(VS, wallFS), mist = mk(VS, mistFS);
  const rope = mk(H + `layout(location=0)in vec3 p;layout(location=1)in vec2 g;uniform mat4 uP;out vec2 q;out vec3 wp;void main(){q=g;wp=p;gl_Position=uP*vec4(p,1.);}`, H + `in vec2 q;in vec3 wp;out vec4 o;void main(){float s=1.-abs(q.x*2.-1.);o=vec4(mix(vec3(.030,.026,.024),vec3(.105,.090,.078),s)*exp(-max(0.,q.y)*.55),1.);}`);
  const vao = (v, i, dyn) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, v, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); for (const [l, n, o] of [[0, 3, 0], [1, 2, 12], [2, 3, 20]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); } const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, b, e, n: i.length }; };
  const free = m => { if (m) { gl.deleteVertexArray(m.a); gl.deleteBuffer(m.b); gl.deleteBuffer(m.e); } };
  const load = L => L.meshes ? { w: vao(L.meshes.v, L.meshes.i), m: vao(L.meshes.mist, L.meshes.mi) } : null;
  const N = G.N, tex = (int, fmt, data) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, int, N, N, 0, fmt, gl.FLOAT, data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  gl.activeTexture(gl.TEXTURE0 + units[0]); const four = new Float32Array(N * N * 4); for (let i = 0; i < N * N; i++) { four[i * 4] = G.fixed.hole[i]; four[i * 4 + 1] = G.hair[i]; four[i * 4 + 2] = G.rav[i]; four[i * 4 + 3] = G.fixed.hw[i]; }
  const tF = tex(gl.RGBA16F, gl.RGBA, four); gl.activeTexture(gl.TEXTURE0 + units[1]); const tL = tex(gl.R16F, gl.RED, G.live.hole); gl.activeTexture(gl.TEXTURE0);
  const fixed = load(G.fixed); let live = null, liveOn = false;
  const list = []; for (const l of G.fixed.loops) if (l.big) for (let k = 0; k < roots; k++) { const p = l.p[(k + .3) / roots * l.p.length | 0]; if (p[2] < .6) continue; const y = G.o.base(p[0], p[1]), s = k * 7.13 % 1, d = .22 + s * .3; list.push({ x: p[0] - p[3] * .14, z: p[1] - p[4] * .14, y: y - d, top: y, len: .55 + (k * 3.77 % 1) * 1.3, nx: p[3], nz: p[4], w: .7 + s }); }
  const ropes = createRopes(list), rv = gl.createVertexArray(), rb = gl.createBuffer(); gl.bindVertexArray(rv); gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.bufferData(gl.ARRAY_BUFFER, ropes.V.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12); const re = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, re); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ropes.I, gl.STATIC_DRAW); gl.bindVertexArray(null);
  const R = { ropes, fixed, get live() { return live; }, get calls() { return 3 + (liveOn && live ? 2 : 0); },
    /** Залить новую пропасть в видеокарту по кускам (генератор, до 100 КБ за шаг). */
    * upload() { liveOn = false; const rows = 48; for (let y = 0; y < N; y += rows) { const h = Math.min(rows, N - y); gl.activeTexture(gl.TEXTURE0 + units[1]); gl.bindTexture(gl.TEXTURE_2D, tL); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, N, h, gl.RED, gl.FLOAT, G.live.hole.subarray(y * N, (y + h) * N)); gl.activeTexture(gl.TEXTURE0); yield; } if (live) { free(live.w); free(live.m); } live = load(G.live); liveOn = true; },
    /** Вызвать, когда включена программа старой земли с GROUND_GLSL. loc(name) -> uniform. */
    bindGround(loc) { gl.activeTexture(gl.TEXTURE0 + units[0]); gl.bindTexture(gl.TEXTURE_2D, tF); gl.activeTexture(gl.TEXTURE0 + units[1]); gl.bindTexture(gl.TEXTURE_2D, tL); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(loc('uCF'), units[0]); gl.uniform1i(loc('uCL'), units[1]); gl.uniform3f(loc('uCG'), G.x0 - G.res * .5, G.z0 - G.res * .5, 1 / (N * G.res)); gl.uniform4f(loc('uCO'), G.open > .02 ? G.shift() : 9, G.warn, liveOn ? 1 : 0, 0); },
    /** P — матрица вид*проекция (Float32Array 16, по столбцам). Рисовать после земли, до прозрачного. */
    draw(P, env = {}) { const sets = [[fixed, 0]]; if (liveOn && live && G.open > .02) sets.push([live, G.shift()]); const go = (S, key) => { gl.useProgram(S.p); if (setShared) setShared(S.p); else { if (S.u.eye) gl.uniform3fv(S.u.eye, env.eye); if (S.u.lamp) gl.uniform3fv(S.u.lamp, env.lamp || [3, 6, -4]); if (S.u.tm) gl.uniform1f(S.u.tm, env.time || 0); } gl.uniformMatrix4fv(S.u.uP, false, P); if (S.u.uEm) gl.uniform3fv(S.u.uEm, ember); if (S.u.uDepth) gl.uniform1f(S.u.uDepth, G.o.chasmDepth); if (S.u.uFP) { gl.uniform3fv(S.u.uFP, env.flashPos || [0, 0, 0]); gl.uniform3fv(S.u.uFC, env.flash || [0, 0, 0]); } if (S.u.uA) gl.uniform1f(S.u.uA, 1); for (const [m, s] of sets) { gl.uniform1f(S.u.uShift, s); gl.bindVertexArray(m[key].a); gl.drawElements(gl.TRIANGLES, m[key].n, gl.UNSIGNED_INT, 0); } };
      go(wall, 'w'); if (env.ropes !== false) { gl.useProgram(rope.p); gl.uniformMatrix4fv(rope.u.uP, false, P); gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, ropes.V); gl.bindVertexArray(rv); gl.drawElements(gl.TRIANGLES, ropes.I.length, gl.UNSIGNED_SHORT, 0); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); go(mist, 'm'); gl.disable(gl.BLEND); gl.bindVertexArray(null); } };
  return R;
}
