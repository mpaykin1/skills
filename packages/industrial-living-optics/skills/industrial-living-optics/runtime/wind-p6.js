// P6 — fixed-end cable pendulum mode and metal warning placards on real hinges.
// Deterministic spatial gust field, modal lag, no displacement of load-bearing steel.
function wi6Angle(t,seed,kind){if(!Number.isFinite(t)||!Number.isFinite(seed)||!['wire','sign'].includes(kind))throw Error('invalid wind input');let s=seed*.071,lag=kind==='wire'?.83:.36,a=kind==='wire'?.36:.26;
 return a*(.54*Math.sin(t*.63+s-lag)+.31*Math.sin(t*1.29+s*.63-lag*1.6)+.15*Math.sin(t*2.08+s*1.11-lag*2.1));}
function wi6Path(span,sag,N){if(!Number.isFinite(span)||!Number.isFinite(sag)||span<.8||sag<=0||sag>span*.27||!Number.isInteger(N)||N<4||N>96)throw Error('invalid cable span');return Array.from({length:N+1},(_,i)=>{let u=i/N;return[(u-.5)*span,-4*sag*u*(1-u),0]});}
const WI6={roots:0,wires:0,signs:0,highTriangles:0,lowTriangles:0,active:0,steps:0},wi6Roots=[];let wi6Ochre=null;
function wi6Joint(g,kind,seed){g.userData.wi6Rig={kind,seed,side:Math.sign(g.position.z)};g.userData.foundryNetwork=true;wi6Roots.push(g);WI6.roots++;let m=colGroup(g,'Подвижная часть');m.name='wi6Motion';return m;}
function wi6Wire(p,c,y,z,span,sag,seed,high){let g=colGroup(p,'Провисший кабель на двух неподвижных скобах',c,y,z),m=wi6Joint(g,'wire',seed),N=high?32:10,r=high?.044:.047,ends=wi6Path(span,sag,N);
 g.userData.wi6Rig.points=ends;g.userData.wi6Rig.radius=r;
 const curve=new T.CatmullRomCurve3(ends.map(a=>V(...a)));let tube=deMesh(new T.TubeGeometry(curve,N,r,high?8:5,false),foMaterial('black',seed%2),m,0,0,0,'Старая резиновая оплётка кабеля');tube.name='wi6Cable';
 // Both attachment axes lie in one horizontal line on the actual top stringer.
 for(let side of [-1,1]){let x=side*span*.5;sk5Beam(g,foMaterial('pitted',seed%2),[x,0,-Math.sign(z)*.21],[x,0,0],.16,.12,'Кронштейн на верхнем поясе');colCyl(g,foMaterial('zincSalt',0),x,0,0,.078,.18,'x','Неподвижная скоба кабеля',.078,high?12:6);if(high)colRing(g,foMaterial('coldNickel',1),x,0,0,.055,.016,'x','Стальной хомут');}
 WI6.wires++;return g;}
function wi6Sign(p,x,y,z,seed,high){let g=colGroup(p,'Подвесная потёртая табличка на двух шарнирах',x,y,z),m=wi6Joint(g,'sign',seed),side=Math.sign(z);g.userData.wi6Rig.width=.76;g.userData.wi6Rig.height=.48;
 // Hinge axis and both metal lugs remain seated on the real top rail.
 for(let u of [-.29,.29]){sk5Beam(g,foMaterial('pitted',seed%2),[u,0,-side*.21],[u,0,0],.11,.11,'Приваренная верхняя скоба');colCyl(g,foMaterial('black',0),u,0,0,.045,.17,'x','Неподвижная ось шарнира',.045,high?12:6);colBox(m,foMaterial('brushed',seed%2),u,-.044,0,.065,.105,.055,'Подвижная серьга шарнира');}
 let plate=colPlate(m,foMaterial('redPrimer',seed%2),0,-.28,0,.76,.48,.032,'Клёпаная потёртая табличка');plate.name='wi6SignPlate';
 // Narrow inset ochre enamel patches, deliberate irregular wear, no text.
 const ochre=wi6Ochre??(wi6Ochre=new T.MeshStandardMaterial({color:0xad8a3f,metalness:.25,roughness:.67,side:T.DoubleSide}));
 let n=high?4:2;for(let i=0;i<n;i++){let px=-.24+i*.48/(n-1),zz=side*.029;let q=colBox(m,ochre,px,-.28,zz,.075,.33,.006,'Облупившаяся охристая полоса');q.rotation.z=-.42+(i%2)*.035;if(high){let chip=colBox(m,foMaterial('pitted',i%2),px+.014,-.22-i*.028,side*.035,.038,.022,.007,'Скол эмали');chip.rotation.z=.31*i;}}
 if(high)for(let v of [-.31,.31])for(let h of [-.13,-.43])colCyl(m,foMaterial('brushed',0),v,h,side*.032,.019,.019,'z','Заклёпка таблички',.019,8);
 WI6.signs++;return g;}
function wi6Build(){if(typeof W==='undefined'||!W.mode||W.wi6Built)return;W.wi6Built=true;for(let [i,root] of sk5Roots.entries()){let pair=iwLOD.find(r=>r.root===root),plan=root.userData.sk5Plan,L=plan.span-2.48;for(let [hi,level] of [[true,pair.high],[false,pair.low]]){let bridge=level.children.find(q=>q.userData.sk5Bridge),start=wi6Roots.length,y=plan.deck+2.05;
 for(let j=0;j<2;j++){let side=j?1:-1,c=(j?1:-1)*L*.24;wi6Wire(bridge,c,y,side*1.25,L*.38,.43+.09*i,j+11*i,hi);wi6Sign(bridge,-c*.86,y,side*1.25,j+11*i+17,hi);}
 let tri=wi6Roots.slice(start).reduce((s,g)=>s+sk5Tri(g),0);WI6[hi?'highTriangles':'lowTriangles']+=tri;}}
 wi6Tick(W.t,wi6Roots);}
function wi6Tick(t,roots){let n=0;for(let g of roots){let d=g.userData.wi6Rig,m=g.getObjectByName('wi6Motion');if(!d||!m)continue;m.rotation.x=-d.side*(.27+.70*wi6Angle(t,d.seed,d.kind));if(deVisible(g))n++;}return n;}
let wi6Btn=null,wi6Token=0,wi6Clock=null,wi6PreviewRoot=null;
function wi6InspectRoots(){let a=[];if(typeof selectedRoot!=='undefined'&&selectedRoot)selectedRoot.traverse(o=>{if(o.userData.wi6Rig)a.push(o)});return a;}
function wi6Stop(){wi6Token++;wi6Clock=null;wi6PreviewRoot=null;if(wi6Btn)wi6Btn.textContent='Ветер ▶';}
function wi6Button(){if(!worldPanel)return;if(!wi6Btn){let b=document.createElement('button');b.textContent='Ветер ▶';b.title='Независимое движение ветра';b.setAttribute('aria-label',b.title);b.setAttribute('data-wi6-preview','');worldPanel.insertBefore(b,worldPanel.querySelector('[data-close]'));b.onclick=()=>{if(wi6Clock!==null){wi6Stop();drawWorldInspect();return;}if(!W.inspect||!wi6InspectRoots().length)return;wi6Clock=W.hold?.t??W.t;wi6PreviewRoot=selectedRoot;b.textContent='Ветер Ⅱ';let token=++wi6Token,last=performance.now();function tick(now){if(token!==wi6Token||!W.inspect||selectedRoot!==wi6PreviewRoot){if(token===wi6Token)wi6Stop();return;}if(now-last>=95){wi6Clock+=Math.min(.25,(now-last)/1000);last=now;drawWorldInspect();}requestAnimationFrame(tick);}requestAnimationFrame(tick);};wi6Btn=b;}wi6Btn.hidden=!W.inspect||!wi6InspectRoots().length;}
if(!window.__mapDonorOnly&&typeof W!=='undefined'&&window.__world){const prev=window.__world.finish;window.__world.finish=()=>{prev();wi6Build();worldDraw(W.t);};
 const r=R.render.bind(R);R.render=function(s,c){if(s===S&&W.mode&&!window.__mapDonorOnly){if(wi6Clock!==null)wi6Stop();WI6.active=wi6Tick(W.t,wi6Roots);WI6.steps++;}
 else if(s===worldIso&&W.inspect){wi6Button();wi6Tick(wi6Clock??W.hold?.t??W.t,wi6InspectRoots());}return r(s,c);};}
window.__industrialWind={state:()=>({...WI6,preview:wi6Clock,route:typeof W==='undefined'?null:W.t,angles:wi6Roots.map(g=>({kind:g.userData.wi6Rig.kind,angle:g.getObjectByName('wi6Motion').rotation.x,visible:deVisible(g)}))}),angle:wi6Angle,path:wi6Path};
