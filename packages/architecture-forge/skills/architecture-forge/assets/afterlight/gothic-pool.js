function makeGothicPool(T,scene,materials,seed=0,opts={}){
 // This source has no pressure fittings or machines: keep the brass ladders, door handle and oculus architecture.
 const forge=opts?.forge===true,equipment=[];

 const id=(Number(seed)>>>0),mode=id%3,W=[7.25,8.9,7.8][mode],L=[15.75,15.4,17.35][mode],H=8.05,bays=[7,7,8][mode],step=(2*L-1.1)/bays,rw=step*.338,sy=4.22,ell=1.23,low=.82,wx=-W+.15,first=-L+.55+step*.5;
 const root=new T.Group();root.name='Gothic baths · '+mode;scene.add(root);
 let state=(id^0xdb2c81f)>>>0;const R=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296),PI=Math.PI;
 const rect=(a,b,c,d)=>({minX:a,maxX:b,minZ:c,maxZ:d}), basins=mode===0?[rect(-W+1.78,W-1.70,-L+2.37,L-3.75)]:mode===1?[rect(-W+1.8,-.94,-L+2.25,L-3.75),rect(.94,W-1.85,-L+3.25,L-3.75)]:[rect(-W+1.72,W-1.72,-L+2.05,-2.4),rect(-W+2.80,W-1.72,-.25,L-3.75)];
 const spawn={x:-W+5.70,z:L-.72,y:0,yaw:.235,pitch:-.095};const colliders=basins.map(b=>({...b})),bounds=rect(-W+.23,W-.24,-L+.24,L-.24);
 const nodes=[{x:-W+.92,z:1.5,name:'У витражных арок'},{x:W-1.0,z:-L+1.10,name:'Чёрная купель'},{x:W-1.02,z:L-1.33,name:'Бронзовая лестница'}];
 if(mode===1)nodes.push({x:0,z:-3,name:'Продольный островок'});if(mode===2)nodes.push({x:1.15,z:-1.30,name:'Поперечный мост'});
 const pools=[],opaque={p:[],n:[],r:[]},water={p:[],n:[],r:[]},shafts={p:[],n:[],r:[]},windows=[],ladders=[];
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),K=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>K(a,1/(Math.hypot(...a)||1));
 function tri(g,a,b,c,role){let n=cross(sub(b,a),sub(c,a));if(Math.hypot(...n)<1e-7)return;n=norm(n);for(let p of [a,b,c]){g.p.push(...p);g.n.push(...n);g.r.push(role)}}
 function q(g,a,b,c,d,m){tri(g,a,b,c,m);tri(g,a,c,d,m)}
 function sq(g,o,u,v,m){q(g,sub(sub(o,u),v),add(sub(o,v),u),add(add(o,u),v),add(sub(o,u),v),m)}
 function box(x,y,z,a,b,c,m){const X=[a/2,0,0],Y=[0,b/2,0],Z=[0,0,c/2],o=[x,y,z];for(const [u,v,w] of [[Y,Z,X],[Z,X,Y],[X,Y,Z]]){sq(opaque,add(o,w),u,v,m);sq(opaque,sub(o,w),v,u,m)}}
 function tube(a,b,r,m,n=6,r1=r){const dir=norm(sub(b,a)),u=norm(cross(dir,Math.abs(dir[1])>.95?[0,0,1]:[0,1,0])),v=cross(dir,u),p=(o,t,s)=>add(o,add(K(u,s*Math.cos(t)),K(v,s*Math.sin(t))));
 for(let j=0;j<n;j++){const t=j*2*PI/n,t1=(j+1)*2*PI/n;q(opaque,p(a,t,r),p(a,t1,r),p(b,t1,r1),p(b,t,r1),m)}}
 function roofBeam(a,b,w,m){tube(a,b,w,m,4)}
 const xgrid=[-W,W,...basins.flatMap(b=>[b.minX,b.maxX])].filter((v,i,a)=>a.indexOf(v)===i).sort((a,b)=>a-b),zgrid=[-L,L,...basins.flatMap(b=>[b.minZ,b.maxZ])].filter((v,i,a)=>a.indexOf(v)===i).sort((a,b)=>a-b);
 for(let i=1;i<xgrid.length;i++)for(let j=1;j<zgrid.length;j++){let a=xgrid[i-1],b=xgrid[i],c=zgrid[j-1],d=zgrid[j],x=(a+b)/2,z=(c+d)/2;if(basins.some(B=>x>B.minX&&x<B.maxX&&z>B.minZ&&z<B.maxZ))continue;
 q(opaque,[a,0,c],[a,0,d],[b,0,d],[b,0,c],0)}
 for(const [i,B] of basins.entries()){const a=B.minX,b=B.maxX,c=B.minZ,d=B.maxZ,h=-.22; pools.push({x0:a,x1:b,z0:c,z1:d});
 q(water,[a,h,c],[a,h,d],[b,h,d],[b,h,c],0);q(opaque,[a,-1.68,c],[a,-1.68,d],[b,-1.68,d],[b,-1.68,c],1);
 for(const [A,C] of [[[a,c],[a,d]],[[b,d],[b,c]],[[b,c],[a,c]],[[a,d],[b,d]]]){const [x0,z0]=A,[x1,z1]=C;
 q(opaque,[x0,-1.7,z0],[x1,-1.7,z1],[x1,.015,z1],[x0,.015,z0],1);
 box((x0+x1)/2,.019,(z0+z1)/2,Math.abs(x1-x0)||.18,.065,Math.abs(z1-z0)||.18,2);}
 const lx=i===0?a:b,ss=i===0?1:-1,lz=i===0?c+.28*(d-c):d-3.;ladders.push([lx,lz]);
 for(const dz of [-.32,.32]){const path=[[lx-ss*.28,.018,lz+dz],[lx-ss*.28,.73,lz+dz],[lx-ss*.25,.90,lz+dz],[lx-ss*.12,1.01,lz+dz],[lx+ss*.08,1.015,lz+dz],[lx+ss*.235,.91,lz+dz],[lx+ss*.28,.73,lz+dz],[lx+ss*.28,-1.10,lz+dz]];
 for(let k=1;k<path.length;k++)tube(path[k-1],path[k],.037,7,9);}
 for(let j=0;j<5;j++)tube([lx+ss*.28,.08-j*.24,lz-.32],[lx+ss*.28,.08-j*.24,lz+.32],.026,7,7);
 }
 // Left wall's openings are actual holes bounded by masonry, curved intrados and pilasters.
 box(-W,low/2,0,.44,low,2*L,3);box(-W,sy+ell*rw+.6,0,.45,1.20,2*L,3);const archAt=(z0,t,r,adj=0)=>[wx+adj,sy+ell*r*Math.sin(t),z0+r*Math.cos(t)];
 for(let i=0;i<bays;i++){const z=first+i*step,sp=step*.5-rw;box(-W,(low+sy)/2,z-rw-sp/2, .45,sy-low,sp,3);box(-W,(low+sy)/2,z+rw+sp/2,.45,sy-low,sp,3);
 const p=(t,r,dx=0)=>archAt(z,t,r,dx),nb=20;
 for(let j=0;j<nb;j++){const a=PI*j/nb,b=PI*(j+1)/nb,A=p(a,rw),B=p(b,rw),C=p(b,rw+.24),D=p(a,rw+.24);
 q(opaque,[wx,B[1],B[2]],[wx,A[1],A[2]],[wx,H,A[2]],[wx,H,B[2]],3);
 const d=.006,a0=a+d,a1=b-d;const c0=p(a0,rw,.11),c1=p(a1,rw,.11),c2=p(a1,rw+.21,.11),c3=p(a0,rw+.21,.11);
 q(opaque,c0,c1,c2,c3,4);q(opaque,p(a0,rw,-.22),p(a1,rw,-.22),c1,c0,4);q(opaque,p(a0,rw+.21,-.05),c3,c2,p(a1,rw+.21,-.05),4);
 tri(opaque,[wx-.11,sy,z],p(a0,rw,-.11),p(a1,rw,-.11),5);}
 q(opaque,[wx-.11,low,z-rw],[wx-.11,low,z+rw],[wx-.11,sy,z+rw],[wx-.11,sy,z-rw],5);
 box(wx+.1,low+.02,z,.58,.16,2*rw+.37,2);for(const k of [-1,1]){box(wx+.06,(low+sy)/2,z+k*(rw+.10),.30,sy-low,.20,4);box(wx+.01,(H-.16)/2,z+k*(rw+.33),.42,H-.16,.22,3)}
 for(let j=-1;j<=1;j++)box(wx+.036,(low+sy)/2,z+j*rw*.51,.061,sy-low,.047,6);
 for(let j=0;j<=3;j++)box(wx+.041,low+(sy-low)*j/3,z,.065,j===3?.07:.045,2*rw,6);
 for(let j=1;j<=5;j++){let t=PI*j/6;tube([wx+.037,sy,z],p(t,rw,.037),j===3?.030:.023,6,6)}
 for(let j=0;j<16;j++)tube(p(j*PI/16,rw*.47,.04),p((j+1)*PI/16,rw*.47,.04),.019,6,5);
 // Clear openings are brighter than the nave, but not solid white light boxes.
 const wy=3.30,reach=Math.min(10.4,W+4.25);windows.push({at:[wx+.08,wy,z],to:[wx+reach,.24,z-.30*reach],width:rw*1.52});
 // Optical volume in sheared coordinates; emitted light is localized to each pane's real opening.
 const pp=(u,v,dd)=>[wx+.08+u,wy-.41*u+v,z-.30*u+dd];const m=10+i;
 let l=[pp(0,-1.65,-rw),pp(0,-1.65,rw),pp(0,1.65,rw),pp(0,1.65,-rw)],r=[pp(reach,-1.65,-rw),pp(reach,-1.65,rw),pp(reach,1.65,rw),pp(reach,1.65,-rw)];
 q(shafts,l[0],l[1],l[2],l[3],m);q(shafts,r[3],r[2],r[1],r[0],m);for(let k=0;k<4;k++)q(shafts,l[k],r[k],r[(k+1)%4],l[(k+1)%4],m);
 }
 // Occluded far wall, partly stripped tile dado, roof trusses and a glazed clerestory slot.
 box(W,3.47,0,.38,6.94,2*L,3);for(const z of [-L,L]){box(0,4.0,z,2*W,8.0,.46,3);box(0,.65,z-.24*Math.sign(z),2*W,1.30,.05,1)}
 box(W-.20,.68,0,.06,1.36,2*L,1);box(wx+.16,.40,0,.05,.80,2*L,1);
 const rz=first+(bays-1)*step*.40;for(let j=0;j<=bays;j++){let z=first-step*.5+j*step;
 for(const si of [-1,1]){roofBeam([si*W,6.9,z],[0,8.75,z],.124,6);roofBeam([si*W,6.79,z],[0,6.8,z],.088,6);
 for(let k=0;k<4;k++){let x=si*W*(k+.20)/4;roofBeam([x,6.82,z],[x-si*W*.20,8.75-1.84*Math.abs(x-si*W*.20)/W,z],.043,6)}}
 }
 for(const side of [-1,1]){for(let i=0;i<8;i++){const x0=W*i/8,x1=W*(i+1)/8,ya=8.75-1.84*x0/W,yb=8.75-1.84*x1/W;for(const zz of [[-L,rz-2.0],[rz-2.0,rz+2.0],[rz+2.0,L]]){const gap=side>0&&i>=2&&i<=4&&zz[0]===rz-2.0;q(opaque,[side*x0,ya,zz[0]],[side*x0,ya,zz[1]],[side*x1,yb,zz[1]],[side*x1,yb,zz[0]],gap?9:8)}}
 }
 // Recessed service door and ladder to a dry threshold at the far end.
 const dz=-L+.255;box(2.67,1.38,dz,1.83,2.76,.10,8);for(const x of [1.72,3.62])box(x,1.47,dz+.065,.12,2.95,.10,4);box(2.67,2.93,dz+.065,2.02,.12,.10,4);box(3.19,1.18,dz+.09,.11,.095,.12,7);
 const un={uT:{value:0},night:{value:1},uLamp:{value:0},cfg:{value:new T.Vector4(wx,first,step,rw)},dim:{value:new T.Vector4(W,L,bays,3.30)},lac:{value:new T.Vector4(ladders[0][0],ladders[0][1],ladders[1]?.[0]??1000,ladders[1]?.[1]??1000)},phase:{value:R()*6.28}};
 const vert=`attribute float role;varying vec3 P;varying vec3 NN;varying float M;void main(){P=(modelMatrix*vec4(position,1.)).xyz;NN=normalize(mat3(modelMatrix)*normal);M=role;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
 const common=`precision highp float;varying vec3 P;varying vec3 NN;varying float M;uniform float uT,night,uLamp,phase;uniform vec4 cfg,dim,lac;
float hash(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float edge(float sd,float aa){return 1.-smoothstep(0.,aa,sd);}
// Native rectangular pane lights stay open at the fanlights, with patchy mineral film
// local to lower leaded cells. One physical transmittance is reused by the reflected
// ray, low optical fringe and the opaque face; not a screen overlay or broken aperture.
float gothicPaneFilm(float y,float a,float i,float blur){
 float vertical=(1.-smoothstep(2.90,3.08,y))*smoothstep(.83,.94,y);
 if(night<.5||vertical<=0.||i<0.||i>=dim.z)return 0.;
 float span=cfg.w*.51,slot=floor(a/span);
 float lane=fract(a/span)-.5,order=mod(i+slot*2.+7.,5.);
 float placed=order<.5?.92:order<1.5?.21:order<2.5?.80:order<3.5?.40:.65;
 float wet=noise(vec2(a*4.1+i*3.7,y*1.46+phase+slot*.51));
 float glaze=smoothstep(.22,.78,wet+.13*(abs(lane)*2.)-.09*sin(y*4.7+i));
 float fall=1.-smoothstep(2.28,3.08,y);
 return vertical*placed*mix(.45,.92,glaze)*mix(.72,1.,fall)*mix(1.,.82,smoothstep(.04,.33,blur));
}
vec3 pane(float y,float z,float blur){bool directGlass=blur<0.;blur=abs(blur);float idx=floor((z-cfg.y)/cfg.z+.5);if(idx<0.||idx>=dim.z)return vec3(0);float a=z-(cfg.y+idx*cfg.z),w=cfg.w,cap=sqrt(max(0.,1.-a*a/(w*w)))*w*1.23;
float inside=edge(max(abs(a)-w,max(.82-y,y-4.22-cap)),blur);if(inside<.001)return vec3(0);
float by=y-4.22;float divv=abs(fract(a/(w*.51)+.5)-.5)*w*.51;float hor=abs(fract((y-.82)/(3.4/3.)+.5)-.5)*(3.4/3.);
float bars=by<0.?min(smoothstep(.014,.033+blur,divv),smoothstep(.015,.034+blur,hor)):1.;
if(by>=0.){vec2 q=vec2(a,by/1.23);float rr=length(q),th=atan(q.y,q.x);float spoke=abs(sin(th*6.))*rr*.168;bars*=smoothstep(.012,.031+blur,spoke)*smoothstep(.008,.025+blur,abs(rr-w*.47));}
float lead=1.-smoothstep(.008,.025+blur,abs(fract(a*1.42+y*.42)-.5));float stain=noise(vec2(z*3.1,y*.28));float mineral=noise(vec2(z*1.7,y*.63))+noise(vec2(z*12.,y*.37))*.26;
float art=smoothstep(.55,.73,mineral)*step(abs(a),w*.87)*(1.-smoothstep(3.10,3.65,y));vec3 sky=mix(vec3(.35,.48,.47),vec3(.66,.78,.73),y/7.);
sky*=.46+.60*stain+.25*noise(vec2(z*11.,y*4.));sky=mix(sky,mix(vec3(.18,.35,.31),vec3(.33,.30,.13),stain),art*.54+lead*.19);
float twig1=abs(a-.51*w+.085*sin(y*2.38+idx)+.12*sin(y*.82+idx)),twig2=abs(a+.68*w+.16*sin(y*1.39-idx)-.055*cos(y*3.31));
 float branch=max(1.-smoothstep(.011,.042+blur,twig1),.78*(1.-smoothstep(.006,.026+blur,twig2)));sky*=1.-branch*.61;
 sky*=1.-.34*smoothstep(.53,.88,noise(vec2(z*5.6,y*.81+idx))*.67+noise(vec2(z*17.,y*.58))*.37);
 if(night>.5&&y<3.08){
  float cover=gothicPaneFilm(y,a,idx,blur);
  sky*=mix(vec3(1.),vec3(.065,.32,.235),min(.94,cover*1.28));
  // Solarized lead ornament on the nearest actual bay only. Align the two old panels to
  // central lead spacing and leave the fanlight and clear outer panes unchanged.
  if(abs(idx-(dim.z-3.))<.35&&a>0.&&a<w*.985){
   float cy=y<1.95?1.43:2.55;
   float inset=y<1.95?w*.255:w*.765;
   vec2 t=vec2((a-inset)/(w*.181),(y-cy)/.42);
   if(abs(t.x)<1.15&&abs(t.y)<1.20){
    float k=max(length(vec2(t.x*1.06,t.y*.91)),.001);
    float heart=abs(t.x)*1.32+abs(t.y)*.77+.08*sin(abs(t.y)*4.);
    float lobe=length(vec2((abs(t.x)-.37)*2.1,(t.y+.03)*1.57));
    float leadLine=min(abs(heart-.90),abs(lobe-.76));
    float aa=.020+blur*2.31;
    float worn=inside*(1.-smoothstep(1.08,1.16,k));
    float contour=(1.-smoothstep(.017,.017+aa,leadLine))*worn;
    float interior=(1.-smoothstep(.86,.92+aa,heart))*worn;
    float oldAmber=(1.-smoothstep(.23,.52,abs(t.x)))*(1.-smoothstep(.40,.93,abs(t.y)));
    vec3 filters=mix(vec3(.40,.77,.64),vec3(.82,.72,.40),oldAmber*.67);
    sky*=mix(vec3(1.),filters,interior*.74);
    sky*=1.-.65*contour;
   }
  }

 }
 return inside*(directGlass?1.:(.035+.965*bars))*sky*mix(1.65,1.01,night);}
float damp(vec2 uv){return noise(uv*.55)+.30*noise(uv*2.7)+.09*noise(uv*13.);}
vec3 reflection(vec3 p,vec3 N,float rough){vec3 I=normalize(p-cameraPosition),d=reflect(I,N);vec3 col=vec3(.024,.050,.050);if(d.x<-.018){float hit=(cfg.x-p.x)/d.x;vec3 q=p+d*hit;
 if(hit>0.&&abs(q.z)<dim.y&&q.y<8.1&&q.y>0.){float blur=min(.33,rough+hit*.0025);vec3 glass=pane(q.y,q.z,blur);col+=glass*.92;
 float pier=abs(fract((q.z-cfg.y)/cfg.z)-.5);col+=vec3(.009,.026,.024)*(.4+noise(q.zy*.86))*smoothstep(.0,.15,pier);}
 }{
 float ceiling=(7.8-p.y)/max(.015,d.y);vec3 g=p+ceiling*d;
 if(d.y>0.&&abs(g.z)<dim.y&&abs(g.x)<dim.x){float pitch=abs(fract((g.z-cfg.y)/cfg.z)-.5);float tr=smoothstep(.013,.033+rough*.06,pitch);
 float sky=(1.-smoothstep(2.0,2.55,abs(g.z-(cfg.y+(dim.z-1.)*cfg.z*.40))))*smoothstep(.17,.32,g.x/dim.x)*(1.-smoothstep(.61,.73,g.x/dim.x));
 col+=vec3(.011,.023,.020)*tr+vec3(.12,.19,.17)*sky*tr;}
 if(abs(d.z)>.05){float endZ=d.z<0.?-dim.y:dim.y,dd=(endZ-p.z)/d.z;vec3 f=p+dd*d;if(abs(f.x)<dim.x&&f.y>0.&&f.y<7.6){float streak=noise(vec2(f.x*1.5,f.y*.31));col+=vec3(.030,.047,.041)*(.18+.82*streak)*smoothstep(.04,.80,f.y);}}
 }return col;}
vec3 mist(vec3 col){float dist=distance(P,cameraPosition),far=1.-exp(-dist*mix(.013,.027,night));float low=exp(-max(P.y,0.)*.44)*smoothstep(1.,dim.y+4.,-P.z+8.);return mix(col,mix(vec3(.19,.24,.23),vec3(.012,.023,.024),night)+vec3(.018,.029,.026)*low,far);}
`;
 const after=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
 const solidFS=common+`void main(){bool certifiedDark=M>15.5;float m=certifiedDark?M-16.:M;vec3 N=normalize(NN);if(!gl_FrontFacing)N=-N;
 vec2 uv=abs(N.y)>.66?P.xz:(abs(N.x)>.58?P.zy:P.xy);float gr=noise(uv*37.),lo=damp(uv),age=noise(uv*.29+phase),lum=clamp((8.-P.x)*.063+.21,.15,1.);vec3 c;
 if(m>8.5)c=vec3(.26,.36,.35)*(.73+.27*noise(uv*11.));
 else if(m>7.5)c=vec3(.062,.075,.063)*(.21+.58*noise(uv*vec2(.5,5.))+.16*gr);
 else if(m>6.5)c=mix(vec3(.078,.095,.084),vec3(.23,.12,.059),smoothstep(.48,.79,lo))*(.55+.55*gr)+vec3(.20,.29,.26)*pow(abs(dot(N,normalize(cameraPosition-P))),6.);
 else if(m>5.5)c=vec3(.045,.062,.058)*(.41+.65*gr)+vec3(.017,.022,.017)*smoothstep(.55,.85,lo);
 else if(m>4.5){c=pane(P.y,P.z,-.011);}
 else if(m>3.5){c=mix(vec3(.21,.19,.15),vec3(.10,.13,.105),smoothstep(.32,.88,lo))*(.64+.39*gr);}
 else if(m>2.5){
 float stain=noise(vec2(uv.x*2.42,uv.y*.24))+noise(vec2(uv.x*9.,uv.y*.50))*.29;float loss=smoothstep(.70,.82,age*.44+lo*.61+gr*.12);
 vec2 bu=uv*vec2(2.25,4.85);bu.x+=.5*mod(floor(bu.y),2.);vec2 f=abs(fract(bu)-.5);float mortar=smoothstep(.417,.49,max(f.x,f.y));
 vec3 brick=mix(mix(vec3(.147,.087,.055),vec3(.24,.145,.084),hash(floor(bu))),vec3(.19,.20,.165),mortar*.75);
 c=mix(vec3(.32,.34,.26)*(.69+.37*gr),brick,loss);c*=1.-.59*smoothstep(.51,.87,stain);c*=mix(.49,1.,smoothstep(.10,3.7,P.y));}
 else{float sz=m<.5?.46:m<1.5?.30:.31;vec2 u=uv/sz,cell=floor(u),f=min(fract(u),1.-fract(u));float seam=smoothstep(.012,.052,min(f.x,f.y));
 vec3 tile=mix(vec3(.079,.141,.123),vec3(.18,.207,.151),hash(cell+phase));if(m>1.5)tile=mix(vec3(.21,.22,.17),vec3(.30,.31,.23),hash(cell));
 float crust=smoothstep(.66,.87,lo*.79+gr*.19+(1.-seam)*.15);c=mix(tile,vec3(.27,.245,.17),crust*.55);c*=.65+.40*gr;c=mix(vec3(.065,.067,.040),c,seam);
 if(m<.5||m>1.5){float wet=smoothstep(.30,.78,lo);vec3 wr=normalize(vec3(.008*sin(P.z*17.+uT*.35),1.,.016*(gr-.5)));c=mix(c,c*.54+reflection(P,wr,.070)*(m<.5?.47:.23),wet*.76);}}
 if(m<4.5||m>5.5){float d=distance(P,cameraPosition),diff=.45+.50*abs(dot(N,normalize(vec3(-.65,.72,.27))));
 float localLight=0.;float lightFall=max(0.,1.-(P.x-cfg.x)/12.);if(!certifiedDark&&lightFall>0.){float shaftZ=P.z-.30*(cfg.x-P.x);float nearGlass=pane(clamp(P.y+.41*(P.x-cfg.x),.93,6.4),shaftZ,.12).g;float paneWidth=mix(.72,.24,smoothstep(0.,9.,P.x-cfg.x));
 float hy=fract((P.y+.41*(P.x-cfg.x)-.82)/(3.4/3.));
 float lane=1.-smoothstep(.08,paneWidth,abs(hy-.63));
 localLight=nearGlass*lightFall*mix(1.,.38+1.34*lane,night);}
 c*=mix(vec3(.95,1.00,.90),vec3(.13,.263,.273),night)*diff*(lum+mix(.35,.16,night)+localLight*mix(1.26,1.77,night));c+=c*min(uLamp,1.)*1.4/(1.+.10*d*d);}
 gl_FragColor=vec4(mist(c),1.);}`.replace(/\}$/,after);
 const waterFS=common+`void main(){vec3 p=P;float t=uT;float wx,wz,film=1.,rough=.075,bed=noise(p.xz*.89);
 if(night>.5){
  // World-anchored calm patches interrupt short cross-capillaries. Two analytic height gradients
  // replace five high-slope waves; the existing single reflected direction still hits real openings.
  float filmNoise=noise(vec2(p.x*.67+p.z*.23,p.z*2.08-p.x*.34)+vec2(phase,0.));
  film=smoothstep(.32,.69,.64*filmNoise+.36*bed);
  float amp=mix(.17,1.,1.-film),ca=cos(4.1*p.x+.74*p.z-.89*t+phase),cb=cos(-.91*p.x+5.37*p.z+.76*t);
  wx=amp*(.00615*ca-.00073*cb);wz=amp*(.00111*ca+.00430*cb);
  rough=mix(.108,.046,film);
 }else{
  wx=.013*sin(p.x*3.31+p.z*.88+t*.83)+.006*cos(p.z*7.13-t*1.25)+.004*sin(p.x*8.+p.z*4.+t);
  wz=.016*cos(p.z*3.20+p.x*.73+t*.66)+.006*sin(p.x*4.6-p.z*5.7+t*.90);
 }
 vec3 N=normalize(vec3(wx,1.,wz));vec3 eye=normalize(cameraPosition-p);float nv=max(dot(eye,N),0.);
 float fres=night>.5?(.024+.84*pow(1.-nv,4.35))*mix(.30,.93,film):.26+.69*pow(1.-nv,2.15);
 vec3 base=mix(vec3(.038,.089,.064),vec3(.008,.031,.028),night)*(.73+.39*bed);vec3 refl=reflection(p,N,rough);
 // Brass ladder reflection is mapped in its own vertical plane in the same world coordinates.
 vec3 d=reflect(-eye,N);for(int j=0;j<2;j++){vec2 l=j==0?lac.xy:lac.zw;float plane=l.x+(j==0?.24:-.24),k=(plane-p.x)/(abs(d.x)<.001?.001:d.x);vec3 h=p+k*d;float rail=abs(abs(h.z-l.y)-.32);
 if(k>0.&&h.y>-.19&&h.y<1.03&&rail<.068)refl=mix(refl,vec3(.13,.14,.10),.83*(1.-smoothstep(.026,.068,rail)));}
 vec3 sun=normalize(vec3(-.65,.54,-.16));float glint=pow(max(dot(reflect(-sun,N),eye),0.),100.);vec3 c=base+refl*fres*mix(1.04,.76,night)+vec3(.16,.21,.19)*glint;gl_FragColor=vec4(mist(c),1.);}`.replace(/\}$/,after);
 const rayFS=common+`void main(){float z0=cfg.y+(floor(M+.5)-10.)*cfg.z;float startX=cfg.x+.08,reach=min(10.4,dim.x+4.25);vec3 o=cameraPosition-vec3(startX,3.30,z0),d=normalize(P-cameraPosition);
 o=vec3(o.x,o.y+.41*o.x,o.z+.30*o.x);d=vec3(d.x,d.y+.41*d.x,d.z+.30*d.x);vec3 lo=vec3(0.,-1.65,-cfg.w),hi=vec3(reach,1.65,cfg.w),inv=mix(vec3(-1.),vec3(1.),step(vec3(0.),d))/max(abs(d),vec3(.00001));vec3 a=(lo-o)*inv,b=(hi-o)*inv,mi=min(a,b),ma=max(a,b);
 float en=max(0.,max(mi.x,max(mi.y,mi.z))),ex=min(ma.x,min(ma.y,ma.z));if(ex<=en)discard;
 bool inside=all(greaterThan(o,lo))&&all(lessThan(o,hi));if((gl_FrontFacing&&inside)||(!gl_FrontFacing&&!inside))discard;
 float dt=(ex-en)/6.,v=0.;for(int j=0;j<6;j++){vec3 p=o+d*(en+(float(j)+.5)*dt);
 float spread=p.x/reach,slit=1.-smoothstep(.56,.97,abs(p.z)/cfg.w);float ysoft=1.-smoothstep(.7,1.65,abs(p.y));float mul=abs(fract(p.z/(cfg.w*.51)+.5)-.5)*cfg.w*.51;
 float st=.18+.82*smoothstep(.024,.087+spread*.16,mul);float k=.42+.58*noise(vec2(p.z*3.8+p.x*.39+uT*.09,p.y*1.02));
 float ii=floor(M+.5)-10.,zstripe=p.z/cfg.w;
 float w1=.223+.023*p.x,w2=.151+.018*p.x,slim=(p.y-.77-.10*zstripe)/w1,thin=(p.y+.08+.13*zstripe)/w2;
 float rays=mix(exp(-slim*slim)+.68*exp(-thin*thin),1.13*exp(-1.9*slim*slim)+.88*exp(-2.6*thin*thin),night);
 float hz=(zstripe-.26+.13*sin(ii*2.31))/.46;float bands=.12+.88*exp(-hz*hz)+.29*exp(-pow((zstripe+.49)/.24,2.));
 float bayGain=(mod(ii+1.,3.)<.5?.49:1.)*(.74+.35*ii/max(1.,dim.z-1.));
 float end=1.-smoothstep(.68,1.,spread);
 float trans=1.;if(night>.5&&p.y<-.22)trans-=.57*gothicPaneFilm(3.30+p.y,p.z,ii,.09+spread*.10);
 v+=trans*dt*slit*ysoft*(mix(.10,.036,night)+mix(1.90,2.42,night)*rays)*bands*(.28+.72*st)*end*k*bayGain*exp(-p.x*.052)*smoothstep(-.24,.33,3.3-.41*p.x+p.y);}
 float aout=1.-exp(-v*mix(.112,.277,night));if(aout<.002)discard;gl_FragColor=vec4(mix(vec3(.56,.63,.59),vec3(.38,.59,.64),night),aout);}`.replace(/\}$/,after);
 // Bounded source→receiver membership, fitted to the actual row of arched windows of this plan.
 // Raster geometry, material roles and draw batching stay intact. Reuse exact input roles 0..9:
 // adding 16 at all three corners means *certified zero direct window irradiance* on this face.
 // Never apply these bits to glass, the water, its reflection, the moving shafts or the player's lamp.
 const lightCells={tested:0,near:0,zero:0,distance:0,aperture:0,glassExcluded:0,extraBytes:0,newDraws:0,newTextures:0,newTargets:0,farReach:12,windowCount:bays};
 const lmA=opaque.p,lmR=opaque.r,lmPad=.0025; // wider than world-float interpolation error (<0.0001 m here).
 for(let i=0;i<lmR.length;i+=3){
  if(lmR[i]>4.5&&lmR[i]<5.5){lightCells.glassExcluded++;continue;}
  ++lightCells.tested;const j=3*i;let minDx=1e7,minZ=1e7,maxZ=-1e7,minY=1e7;
  for(let k=j;k<j+9;k+=3){const dx=lmA[k]-wx,z=lmA[k+2]+.30*dx,y=Math.min(6.4,Math.max(.93,lmA[k+1]+.41*dx));minDx=Math.min(minDx,dx);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);minY=Math.min(minY,y);}
  let reason=0;if(minDx>=12+lmPad)reason=1;else{
   // Conservative projection of a convex triangle to each WEST source plane, inflated by blur.
   // If even the closest point of the projected interval is above its highest crown or in solid
   // masonry, every point of the face is dark. A possible overlap always runs the original pane shader.
   let touch=false;
   for(let h=0;h<bays&&!touch;h++){const z=first+h*step,u=Math.max(0,minZ-z-lmPad,z-maxZ-lmPad);
    if(u>rw+.12+lmPad)continue;const maxY=4.22+1.23*rw*Math.sqrt(Math.max(0,1-u*u/(rw*rw)));
    if(minY>maxY+.12+lmPad)continue;touch=true;}
   if(!touch)reason=2;
  }
  if(reason){lmR[i]+=16;lmR[i+1]+=16;lmR[i+2]+=16;lightCells.zero++;if(reason===1)lightCells.distance++;else lightCells.aperture++;}
  else lightCells.near++;
 }
 const ge=[];function batch(b,fs,tr=false,ord=0){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('role',new T.Float32BufferAttribute(b.r,1));g.computeBoundingSphere();const mat=new T.ShaderMaterial({uniforms:un,vertexShader:vert,fragmentShader:fs,side:T.DoubleSide,transparent:tr,depthWrite:!tr,depthTest:true});mat.forceSinglePass=true;const obj=new T.Mesh(g,mat);obj.renderOrder=ord;root.add(obj);ge.push([g,mat]);return b.r.length/3}
 const triCount=batch(opaque,solidFS)+batch(water,waterFS,false,1)+batch(shafts,rayFS,true,2);
 const stats={location:'Готические купальни',layout:['Неф с обходом','Продольная дамба','Мост между купелями'][mode],basins:basins.length,windows:bays,apertures:bays,shafts:bays,ownsShafts:true,drawBatches:3,triangles:triCount,reflectionTargets:0,targetAllocations:0,lights:0,seed:id,surfaceRoles:10,staticLightMesh:lightCells};
 let lamp=null,dead=false;const out={...(forge?{equipment}:{}),group:root,spawn,bounds,colliders,nodes,windows,topology:['gothic-nave','gothic-axial-dam','gothic-cross-bridge'][mode],stats,update(t){if(!Number.isFinite(t)||dead)return;un.uT.value=t;if(!lamp)lamp=scene.children.find(x=>x.isSpotLight)||null;un.uLamp.value=lamp&&lamp.visible&&lamp.intensity>0?1:0;},setStyle(s){un.night.value=s==='day'||s==='daylight'?0:1;stats.style=un.night.value?'horror':'day';},dispose(){if(dead)return;dead=true;scene.remove(root);for(const [g,m] of ge){g.dispose();m.dispose();}}};out.setStyle(opts.style||'horror');return out;
}