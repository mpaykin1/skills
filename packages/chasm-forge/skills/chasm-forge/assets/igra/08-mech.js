// ===== МЕЧ: сталь, дол с рунами, гнутая гарда, кожа и камень в навершии =====
const SW=(()=>{const P=[];const tri=(a,b,c,na,nb,nc,ua,ub,uc,m)=>{for(const[p,n,u]of[[a,na,ua],[b,nb,ub],[c,nc,uc]])P.push(...p,...n,...u,m)};
const quad=(a,b,c,d,na,nb,nc,nd,ua,ub,uc,ud,m)=>{tri(a,b,c,na,nb,nc,ua,ub,uc,m);tri(a,c,d,na,nc,nd,ua,uc,ud,m)};
// клинок: лёгкая «талия», острый кончик; y — вдоль, x — к лезвию, z — плоскость
const L=1.0,Y0=.125,N=26,wd=t=>{const b=.0275-.006*t+.0035*Math.sin(t*3.1);return t>.86?b*Math.sqrt(Math.max(0,1-Math.pow((t-.86)/.14,1.7))):b},th=t=>.0068*(1-.45*t);
const prof=t=>{const w=wd(t),h=th(t),f=t<.68?1:Math.max(0,1-(t-.68)/.08);return[[w,0],[w*.42,h],[w*.30,h*(1-.62*f)],[-w*.30,h*(1-.62*f)],[-w*.42,h],[-w,0]]};
for(const s of[1,-1])for(let i=0;i<N;i++){const t0=i/N,t1=(i+1)/N,a=prof(t0),b=prof(t1),y0=Y0+t0*L,y1=Y0+t1*L;for(let k=0;k<5;k++){const p=[[a[k][0],y0,a[k][1]*s],[a[k+1][0],y0,a[k+1][1]*s],[b[k+1][0],y1,b[k+1][1]*s],[b[k][0],y1,b[k][1]*s]];let n=nor(cross(sub(p[1],p[0]),sub(Math.hypot(p[2][0]-p[3][0])>1e-5?p[2]:p[3],p[0])));if(n[2]*s<0)n=mul(n,-1);const m=k===2?1:0;quad(...p,n,n,n,n,[a[k][0]/.0275,t0],[a[k+1][0]/.0275,t0],[b[k+1][0]/.0275,t1],[b[k][0]/.0275,t1],m)}}
// тело вращения вдоль произвольной линии
const tube=(pts,rad,m,seg=12,sq=1)=>{const R=[];pts.forEach((p,i)=>{const d=nor(sub(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)])),u=[0,0,1],v=cross(d,u),r=[];for(let k=0;k<=seg;k++){const a=k/seg*TAU,n=add(mul(v,Math.cos(a)),mul(u,Math.sin(a)*sq));r.push([add(p,mul(n,rad[i])),nor(add(mul(v,Math.cos(a)*sq),mul(u,Math.sin(a)))),[k/seg,i/(pts.length-1)]])}R.push(r)});for(let i=0;i<R.length-1;i++)for(let k=0;k<seg;k++){const a=R[i][k],b=R[i][k+1],c=R[i+1][k+1],d=R[i+1][k];quad(a[0],b[0],c[0],d[0],a[1],b[1],c[1],d[1],a[2],b[2],c[2],d[2],m)}};
for(const s of[1,-1]){const p=[],r=[];for(let i=0;i<=12;i++){const t=i/12;p.push([s*(.012+.118*t),.108+.05*t*t-.012*Math.sin(t*3.14),0]);r.push(t<.82?.0125-.0045*t+.003*Math.cos(t*9):.0088+.009*Math.sin((t-.82)/.18*2.6))}r[12]=.001;tube(p,r,2,10,.8)}
tube([[0,.088,0],[0,.096,0],[0,.112,0],[0,.128,0],[0,.15,0]],[.004,.021,.026,.021,.003],2,12,.62);
{const p=[],r=[];for(let i=0;i<=26;i++){const t=i/26;p.push([0,-.135+.228*t,0]);r.push(.0135+.0028*Math.sin(t*3.14)+.0011*Math.cos(t*TAU*9))}tube(p,r,3,12,.8)}
tube([[0,-.205,0],[0,-.2,0],[0,-.185,0],[0,-.165,0],[0,-.145,0],[0,-.134,0]],[.001,.014,.0255,.0265,.017,.013],2,14,.72);
for(const s of[1,-1]){const c=[0,-.174,s*.0175];for(let i=0;i<10;i++){const a=i/10*TAU,b=(i+1)/10*TAU,r=.0125,A=[Math.cos(a)*r,-.174+Math.sin(a)*r,s*.0165],B=[Math.cos(b)*r,-.174+Math.sin(b)*r,s*.0165],t=[0,-.174,s*.0245];tri(t,A,B,[0,0,s],nor([Math.cos(a),Math.sin(a),s*.7]),nor([Math.cos(b),Math.sin(b),s*.7]),[0,0],[1,0],[1,1],4)}}
const d=new Float32Array(P),v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);[[0,3,0],[1,3,12],[2,3,24]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,36,o)});gl.bindVertexArray(null);
const VS=`#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 nr;layout(location=2)in vec3 um;uniform mat4 uP;uniform mat3 uM;uniform vec3 uO;out vec3 wp,nn,u;void main(){wp=uM*p+uO;nn=uM*nr;u=um;gl_Position=uP*vec4(wp,1.);}`;
const FS='#version 300 es\n'+common+`in vec3 wp,nn,u;out vec4 o;uniform float uHeat;uniform vec3 uFP,uFC;
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
float rune(vec2 q){float id=floor(q.y);vec2 c=vec2(q.x,fract(q.y)-.5);if(id<1.||id>13.)return 0.;float h1=hash(vec2(id,3.)),h2=hash(vec2(id,7.)),h3=hash(vec2(id,11.));float s=h1>.5?1.:-1.;c.x*=s;
 float d=seg(c,vec2(-.18,-.34),vec2(-.18,.34));d=min(d,seg(c,vec2(-.18,.34-.3*h2),vec2(.24,.10-.2*h3)));if(h2>.35)d=min(d,seg(c,vec2(.24,.10-.2*h3),vec2(-.18,-.12-.1*h2)));if(h3>.5)d=min(d,seg(c,vec2(-.18,-.30),vec2(.26,-.10-.2*h1)));if(h1>.62)d=min(d,seg(c,vec2(.24,-.34),vec2(.24,.10-.2*h3)));return d;}
void main(){vec3 n=normalize(nn),V=normalize(eye-wp);if(dot(n,V)<0.)n=-n;vec3 L=normalize(lamp-wp),r=reflect(-V,n);int m=int(u.z+.5);
 vec3 env=sky(r)*1.5+vec3(.95,.62,.36)*pow(max(0.,dot(r,L)),26.)*1.5+vec3(.42,.27,.17)*pow(max(0.,dot(r,L)),4.)+vec3(.17,.19,.22)*smoothstep(-.1,.9,r.y);vec3 q=wp-uFP;env+=uFC*exp(-dot(q,q)*.10)*.35;
 float fr=pow(1.-max(0.,dot(n,V)),4.);vec3 c;
 if(m<2){float br=.93+.07*no(vec2(u.x*3.,u.y*220.));c=env*(.74+.5*fr)*br*vec3(1.,.99,.97)+.022;float ed=smoothstep(.80,1.,abs(u.x)/max(.2,1.-.2*u.y));c+=vec3(.20,.19,.18)*ed*(.5+.5*max(0.,dot(n,L)));
  if(m==1){float d=rune(vec2(u.x*1.45,u.y*21.));float pulse=.62+.38*sin(tm*1.9-u.y*9.);float run=exp(-pow((fract(tm*.23)*1.5-.2-u.y)*7.,2.));float g=(1.-smoothstep(.035,.085,d))+.42*exp(-d*9.);float on=step(.045,u.y)*step(u.y,.67)*(1.-.75*smoothstep(.22,.6,fwidth(u.y)*21.));c=c*.62+vec3(1.,.36,.09)*g*on*(.50*pulse+.9*run+2.2*uHeat);}
  c+=vec3(1.,.42,.12)*uHeat*(.10+.5*ed);}
 else if(m==2){float a=no(vec2(u.x*26.,u.y*40.));c=env*vec3(.98,.74,.45)*(.55+.35*fr)*(.8+.3*a)+vec3(.030,.021,.012);}
 else if(m==3){float w=.5+.5*sin(u.y*57.+u.x*6.28);c=vec3(.050,.028,.020)*(.55+.9*w)*(.6+1.4*max(0.,dot(n,L)))+env*.07*w;}
 else{c=vec3(.62,.07,.02)*(.8+.4*sin(tm*1.9))+vec3(1.,.5,.2)*fr+env*.5*pow(max(0.,dot(r,L)),8.)+vec3(1.,.4,.1)*uHeat;}
 float fog=smoothstep(3.,31.,dot(wp-eye,ff));o=vec4(mix(c,sky(-V),fog*.5),1.);}`;
const p=prog(VS,FS);p.__uid=11;
// светящийся след клинка
const TN=72,tb=new Float32Array(TN*2*5),tv=gl.createVertexArray(),tbuf=gl.createBuffer();gl.bindVertexArray(tv);gl.bindBuffer(gl.ARRAY_BUFFER,tbuf);gl.bufferData(gl.ARRAY_BUFFER,tb.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12);gl.bindVertexArray(null);
const tp=prog(`#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec2 a;uniform mat4 uP;out vec2 u;out vec3 w;void main(){u=a;w=p;gl_Position=uP*vec4(p,1.);}`,`#version 300 es
precision highp float;in vec2 u;in vec3 w;out vec4 o;uniform float tm;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){float a=clamp(u.y,0.,1.),k=u.x;float st=n(vec2(k*34.,a*3.))*.6+n(vec2(k*90.,a*5.+3.))*.4;float e=smoothstep(.0,.55,k)*(1.-smoothstep(.985,1.,k));float g=a*a*e*(.35+.9*st);float ed=exp(-pow((k-.965)*34.,2.))*a;vec3 c=mix(vec3(.62,.12,.02),vec3(1.,.72,.40),clamp(a*a*.7+ed,0.,1.))*g*a*.40+vec3(1.,.80,.54)*ed*.62*a;o=vec4(c,0.);}`);tp.__uid=12;
return{v,n:d.length/9,p,tp,tv,tbuf,tb,TN,tr:[]}})();