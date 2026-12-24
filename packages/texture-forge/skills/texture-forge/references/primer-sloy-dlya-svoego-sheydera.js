// ВНИМАНИЕ: в игре включать только через ступени (assets/gpu-steps.js): вставленный целиком слой сделал экран iPhone чёрным.
// ===== Кузница текстур в «Живом грузе» (проверочная копия, слой поверх: шейдеры игры не правятся) =====
// Дома/стены (экземпляры) получают кирпич, штукатурку или бетон — у каждого дома своё зерно (tfVary на видеокарте),
// износ и живые хоррор-текстуры. Цвет игры сохраняется: текстура смешивается с ним.
(() => {
  const T = __THREE, TF = globalThis.TextureForge; if (!TF) return; const L = TF.LIVE;
  const tex = new T.CanvasTexture(TF.textCanvas()); tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter;
  const U = { uTfTime: { value: 0 }, uTfSeed: { value: 1 }, uTfP0: { value: new T.Vector4() }, uTfP1: { value: new T.Vector4() }, uTfC0: { value: new T.Vector3() }, uTfC1: { value: new T.Vector3() }, uTfC2: { value: new T.Vector3() },
    uTfW0: { value: new T.Vector4(.35, .55, .5, .3) }, uTfW1: { value: new T.Vector4(.45, .45, .45, .4) }, uTfRecipe: { value: 3 },
    uTfLive: { value: L.paper | L.faces | L.veins | L.bloodBack | L.scratch | L.uvBlood | L.breath }, uTfLv: { value: new T.Vector4() }, uTfTouch: { value: new T.Vector4(0, 0, 0, -1) },
    uTfSteps: { value: Array.from({ length: 8 }, () => new T.Vector4(0, 0, 0, -1)) }, uTfText: { value: tex }, uTfTxt: { value: new T.Vector2() }, uTfRes: { value: new T.Vector2(1, 1) } };
  const S = `
#ifdef INST
 if(dot(e,e)<.0004){float tfW;vec2 tfp=tfPlanar(vW,N,tfW);TFs s;s.p=tfp;s.lp=vW;s.n=N;s.fw=length(fwidth(vW));s.wall=tfW;s.y=vW.y;
  s.beam=clamp(dot(flashL(vW,N),vec3(.33))*1.6,0.,1.);s.ecc=clamp(length(gl_FragCoord.xy/uTfRes*2.-1.)/1.3,0.,1.);s.look=1.-s.ecc;
  int r=vS<.38?1:(vS<.72?3:2);tfUse();
  if(r==1){tfC0=vec3(.36,.15,.1);tfC1=vec3(.5,.24,.16);tfC2=vec3(.17,.16,.15);}else if(r==3){tfC0=vec3(.3,.38,.33);tfC1=vec3(.55,.52,.45);tfC2=vec3(.45,.43,.4);}else{tfC0=vec3(.42,.42,.4);tfC1=vec3(.55,.54,.5);tfC2=vec3(.2,.2,.19);}
  tfVary(r,floor(vS*9973.)+1.);TFm m=tfRecipe(r,s);tfWear(m,s);tfLive(m,s);
  float bl=dot(b,vec3(.3,.5,.2)),ml=max(dot(m.c,vec3(.3,.5,.2)),.02);b=mix(b,m.c*(.5+.5*bl/ml),.62);g=mix(g,.85,m.wet*.8);e+=m.e;N=tfBump(vW,N,m.h);}
#endif
`;
  const AT = '\n float up=N.y*.5+.5;vec3 moon=';
  const MP = Object.getPrototypeOf(T.ShaderMaterial.prototype), base = MP.onBeforeCompile;
  MP.onBeforeCompile = function (sh, r) { base && base.call(this, sh, r); const f = sh.fragmentShader;
    if (!f || f.indexOf('tfRecipe') >= 0 || f.indexOf(AT) < 0 || f.indexOf('uniform vec3 uPaint') < 0) return;
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = f.replace('void main(){', 'uniform vec2 uTfRes;\n' + TF.glsl() + '\nvoid main(){').replace(AT, S + AT); };
  // прогресс «пока не смотрят» здесь общий и медленный; надписи и кровь приходят и уходят волной
  const tick = () => { const t = performance.now() / 1000, cv = document.querySelector('canvas'); U.uTfTime.value = t;
    if (cv) U.uTfRes.value.set(cv.width, cv.height); const p = .5 - .5 * Math.cos(t * .09); U.uTfLv.value.set(p, 0, p, Math.floor(t / 70) % 4); requestAnimationFrame(tick); };
  tick(); globalThis.__TF_LAYER = U;
})();
