// Native window geometry in metric local aperture coordinates (z outward).
function m14qRand(seed){let x=Math.imul(seed|0,374761393)^0x2a7fe31;x=Math.imul(x^(x>>>13),1274126177);return((x^(x>>>16))>>>0)/4294967296;}
function m14qPlan(w,h,k,row,col,state,style){
 if(![w,h,k,row,col,state,style].every(Number.isFinite)||w<.65||h<.65||w>4||h>3||!Number.isInteger(k)||!Number.isInteger(row)||!Number.isInteger(col)||state<0||state>5||style<0||style>4)throw Error('invalid industrial aperture');
 let seed=k*137+row*41+col*17,rand=n=>m14qRand(seed+n*51),rail=.062+.012*(style%3),gw=w-2*rail-.036,gh=h-2*rail-.036;
 if(gw<.38||gh<.38)throw Error('industrial aperture too narrow');
 const ax=w*.5+.045,ay=h*.5+.04,front=-.03,back=-.27;
 let parts=[];
 const add=(name,x,y,ww,hh,z0,z1,mat,chip=.008)=>{if(ww<=.01||hh<=.01||z1<=z0)throw Error('invalid profile');parts.push({name,x,y,w:ww,h:hh,z0,z1,mat,chip,seed:seed+parts.length*31});};
 // Four actual reveal liners contact original wall aperture faces, spanning full measured wall depth.
 let rw=.052;
 for(let sign of [-1,1]){
  add('Глубокий боковой откос',sign*(ax-rw*.5),0,rw,2*ay-.001,back,front,'reveal',.004);
  add('Глубокий горизонтальный откос',0,sign*(ay-rw*.5),2*ax-2*rw,rw,back,front,'reveal',.004);
 }
 // Two-step recessed glazing frame: outer frame and thinner glazing bead, not flat panel.
 let tm=style%2?'rust':'paint',outerX=w*.5-rail*.5,outerY=h*.5-rail*.5;
 for(let sign of [-1,1]){
  add('Старая профильная боковая рама',sign*outerX,0,rail,h,-.084,.038,tm,.008);
  add('Старая профильная поперечная рама',0,sign*outerY,w-2*rail,rail,-.084,.038,tm,.008);
  add('Утопленный штапик',sign*(gw*.5+.013),0,.026,gh+.052,-.128,-.083,tm,.004);
  add('Утопленный штапик',0,sign*(gh*.5+.013),gw,.026,-.128,-.083,tm,.004);
 }
 if(style!==2)add('Объёмный вертикальный переплёт',style===4?gw*.15:0,0,.038,gh,-.119,-.055,tm,.004);
 if(style!==1)add('Объёмный горизонтальный переплёт',0,style===3?gh*.11:0,gw,.044,-.119,-.055,tm,.004);
 if(style===4)for(let j of [-1,1])add('Дополнительный переплёт',j*gw*.33,0,.028,gh,-.118,-.056,tm,.004);
 if(state===0&&style===2)for(let j of [-1,0,1])add('Ветхая наружная защитная планка',0,j*gh*.27,gw+.04,.092,-.005,.045,'rust',.012);
 // Physical glass inside the original opening, behind face and mullions. No opaque backer.
 add('Прозрачное стекло в утопленной раме',0,0,gw,gh,-.109,-.096,state===3?'glassCold':'glassWarm',.006);
 let curtains=[],sides=style===1?[-1]:style===3?[1]:[-1,1];
 for(let side of sides){let cw=gw*(style===4?.31:.19+.08*rand(side+6)),ch=gh*(.53+.34*rand(side+9));curtains.push({side,w:cw,h:ch,gw,gh,seed:seed+(side+1)*11,z:-.176-.014*rand(side+12),cloth:(k+row+col+(side>0?1:0))%3});}
 // Small actual recessed fixture, not uniformly glowing window. No new dynamic light.
 if(state>0&&((seed%4)!==0)){let lx=(rand(22)-.5)*gw*.42,lw=Math.min(.20,gw*.24),ly=gh*.5-.10;
  add('Кожух внутреннего светильника',lx,ly,lw+.034,.071,-.249,-.205,'reveal',.012);
  add('Матовый светящийся сердечник',lx,ly-.012,lw,.032,-.207,-.196,state===3||state===5?'lampCold':'lampWarm',.006);
 }
 return {w,h,k,row,col,state,style,seed,gw,gh,ax,ay,front,back,parts,curtains};
}
function m14qProfileArrays(q){
 let {x,y,w,h,z0,z1,chip,seed}=q;if(![x,y,w,h,z0,z1,chip,seed].every(Number.isFinite)||w<=.01||h<=.01||z1<=z0)throw Error('invalid profile geometry');
 let hx=w*.5,hy=h*.5,c=Math.min(chip,w*.22,h*.22),f=n=>c*(.46+.54*m14qRand(seed+n*67)),a=f(1),b=f(2),d=f(3),e=f(4),ring=[[-hx+a,-hy],[hx-b,-hy],[hx,-hy+b],[hx,hy-d],[hx-d,hy],[-hx+e,hy],[-hx,hy-e],[-hx,-hy+a]];
 let p=[],uv=[],n=ring.length,bv=Math.min(.006,(z1-z0)*.19,w*.065,h*.065),sx=1-bv/hx,sy=1-bv/hy,levels=[[z0,sx,sy],[z0+bv,1,1],[z1-bv,1,1],[z1,sx,sy]];
 const pt=(j,l)=>[x+ring[j][0]*levels[l][1],y+ring[j][1]*levels[l][2],levels[l][0]];
 const m=(j,l)=>[.5+ring[j][0]*levels[l][1]/w,.5+ring[j][1]*levels[l][2]/h];
 const tri=(a,b,c,ta,tb,tc)=>{p.push(...a,...b,...c);uv.push(...ta,...tb,...tc);};
 for(let j=0;j<n;j++){let k=(j+1)%n;
  tri([x,y,z0],pt(k,0),pt(j,0),[.5,.5],m(k,0),m(j,0));tri([x,y,z1],pt(j,3),pt(k,3),[.5,.5],m(j,3),m(k,3));
  for(let l=0;l<3;l++){tri(pt(j,l),pt(k,l),pt(k,l+1),[0,0],[1,0],[1,1]);tri(pt(j,l),pt(k,l+1),pt(j,l+1),[0,0],[1,1],[0,1]);}
 }
 return {p,uv,tri:p.length/9};
}
function m14qCurtainArrays(q){
 if(!q||![q.side,q.w,q.h,q.gw,q.gh,q.seed,q.z].every(Number.isFinite)||Math.abs(q.side)!==1||q.w<=0||q.h<=0)throw Error('invalid industrial curtain');
 const U=12,V=4,p=[],uv=[],pos=(i,j)=>{let u=i/U,v=j/V,x=q.side*(q.gw*.5-.024-q.w*u)+.005*Math.sin(v*2.6+u*9.4+q.seed),y=q.gh*.5-.045-q.h*v+(.014*Math.sin(u*11+q.seed)+.006*Math.cos(u*21))*v*v,z=q.z+.016*Math.sin(u*(Math.PI*2*3.4)+q.seed)+.008*Math.sin(u*13+v*2.2);return[x,y,z]};
 const tr=(a,b,c,ta,tb,tc)=>{p.push(...a,...b,...c);uv.push(...ta,...tb,...tc);};
 for(let j=0;j<V;j++)for(let i=0;i<U;i++){let a=pos(i,j),b=pos(i+1,j),c=pos(i+1,j+1),d=pos(i,j+1),ta=[i/U,1-j/V],tb=[(i+1)/U,1-j/V],tc=[(i+1)/U,1-(j+1)/V],td=[i/U,1-(j+1)/V];if(q.side>0){tr(a,b,c,ta,tb,tc);tr(a,c,d,ta,tc,td)}else{tr(a,c,b,ta,tc,tb);tr(a,d,c,ta,td,tc)}}
 return {p,uv,tri:p.length/9};
}
if(typeof module!=='undefined'&&module.exports)module.exports={m14qPlan,m14qProfileArrays,m14qCurtainArrays};
