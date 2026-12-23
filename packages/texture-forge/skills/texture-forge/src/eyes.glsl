// ===== Глаза: моргание и горящие глаза в тумане. Маленький кусок, всегда в шейдере (твари — отдельно, beast.glsl) =====
uniform vec4 uTfBs1;    // x раны, y шрамы, z доля зашитых шрамов, w свечение глаз и пасти
uniform vec4 uTfEyes[4];// глаза в тумане: xyz место (мир), w цвет (0 красный,1 жёлтый,2 зелёный,3 кислотный) + доля = своё моргание; w<0 нет
vec3 tfGlowC(float k){return k<.5?vec3(1.,.12,.04):k<1.5?vec3(1.,.7,.1):k<2.5?vec3(.3,1.,.12):vec3(.8,1.,.25);}
// моргание: 0 открыт, 1 закрыт. Раз в 3–7 с (у каждого своё), 0.2 с, без рывка
float tfBlink(float t,float sd){float per=3.+4.*fract(sd*.731),ph=fract(t/per+sd*.37)*per;return smoothstep(0.,.07,ph)*(1.-smoothstep(.1,.2,ph));}
// ---------- глаза в тумане (для сцен с лучами): вызывать после тумана, col+=tfEyesFog(ro,rd,th) ----------
vec3 tfEyesFog(vec3 ro,vec3 rd,float th){vec3 o=vec3(0);
 for(int i=0;i<4;i++){vec4 E=uTfEyes[i];if(E.w<0.)continue;vec3 d=E.xyz-ro;float dl=length(d);if(dl>th+.5)continue;
  vec3 gc=tfGlowC(floor(E.w)),sd=normalize(cross(d,vec3(0,1,0)));float op=1.-tfBlink(uTfTime,fract(E.w)*97.+float(i));
  vec3 up=normalize(cross(sd,d));
  for(int k=0;k<2;k++){float sg=float(k)*2.-1.;vec3 de=E.xyz+sd*sg*.06-ro;float le=length(de),sz=.04/le;vec3 ov=rd-de/le;
   vec2 a=vec2(dot(ov,sd),dot(ov,up))/sz;a.y-=a.x*sg*.35;float an=length(ov)/sz;   // наклон: внутренние углы ниже
   float core=smoothstep(1.,.35,length(a*vec2(1.,2.4)))*op,halo=exp(-an/9.)*(.3+.7*op);
   o+=gc*(core*4.+halo*.8)*exp(-le*.01)*(.6+uTfBs1.w);}}   // туман гасит глаза слабее, чем всё остальное
 return o;}
