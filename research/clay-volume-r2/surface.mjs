// Original clay press field: deterministic local-space ellipsoidal partial
// impressions. Claymation's MIT clayNoise and derivative bump retained.
// One material route only; no texture uploads or geometry changes.
export const finishGLSL=`
float pressFine(vec2 uv,float seed){
 vec2 s=uv*4.0+vec2(seed*.773,seed*.319);vec2 cell=floor(s);vec2 q=fract(s)-.5;
 float h=mpHash(cell+seed),a=h*6.2831853;mat2 R=mat2(cos(a),-sin(a),sin(a),cos(a));
 q=R*(q+.23*vec2(mpHash(cell+4.1)-.5,mpHash(cell+9.3)-.5));
 q*=vec2(.68+.28*mpHash(cell+12.1),1.22+.50*mpHash(cell+24.4));
 q+=.029*vec2(clayNoise(vec3(s*4.2,seed)),clayNoise(vec3(s*5.7,seed+8.)));
 float rad=length(q),edge=(1.-smoothstep(.24,.44,rad));
 float form=mpHash(cell+28.2),phase;
 if(form<.33){phase=length(q+vec2(.075,.075*sin(q.x*7.)))*(110.+26.*h);}
 else if(form<.67){phase=length(vec2(q.x,q.y*.76+.13))*(106.+29.*h)+2.*sin(q.x*8.);}
 else {phase=(q.y+.30*q.x*q.x+.09*sin(q.x*9.))*(102.+24.*h);}
 phase+=.52*clayNoise(vec3(s*6.5,seed+18.));
 float fade=1.-smoothstep(.68,2.25,fwidth(phase));
 float wear=.55+.45*smoothstep(-.35,.45,clayNoise(vec3(s*9.5,seed+6.)));
 return (sin(phase)*.5-.16)*edge*wear*fade*smoothstep(.17,.62,mpHash(cell+61.7));
}
float pressedLayer(vec3 p,float seed){
 vec3 g=cross(dFdx(p),dFdy(p)),w=pow(abs(normalize(g+vec3(.0000001))),vec3(5.));w/=max(.0001,w.x+w.y+w.z);
 return pressFine(p.yz,seed)*w.x+pressFine(p.xz,seed+17.1)*w.y+pressFine(p.xy,seed+39.4)*w.z;
}
vec2 fineClay(vec3 p,float seed){
 vec3 q=p*vec3(43.,33.,39.)+seed;
 float pixel=length(dFdx(q))+length(dFdy(q));
 float filt=1.-smoothstep(.28,1.30,pixel);
 float pit=smoothstep(.48,.83,clayNoise(q))*filt;
 float tool=smoothstep(.60,.88,clayNoise(q*vec3(.13,1.60,1.30)+19.))*smoothstep(.05,.6,clayNoise(q*.095+3.))*filt;
 return vec2(pit,tool);
}
`;
