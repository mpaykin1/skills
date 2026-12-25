/* M14e: original closed door assemblies, structurally bounded timber and hardware. */
function m14eRng(seed){let a=(seed*2654435761)>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const m14eClamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function m14ePlan(k){
 if(!Number.isInteger(k)||k<0||k>6)throw Error('invalid residence door id');let rnd=m14eRng(4571+k*149),side=k%2?1:-1,mode=k%3,pieces=[];
 const add=(name,x0,x1,y0,y1,z0,z1)=>{if(![x0,x1,y0,y1,z0,z1].every(Number.isFinite)||x1-x0<.035||y1-y0<.035||z1-z0<.015)throw Error('door piece dimension');
 let c=Math.min(.019,(x1-x0)*.13,(y1-y0)*.13),f=()=>c*(.20+.80*rnd()),poly=[[x0+f(),y0],[x1-f(),y0],[x1,y0+f()],[x1,y1-f()],[x1-f(),y1],[x0+f(),y1],[x0,y1-f()],[x0,y0+f()]];
 pieces.push({name,bounds:[x0,x1,y0,y1,z0,z1],poly});};
 // Covered closed door, perimeter stiles carry horizontal rails and uneven fitted boards.
 add('Деревянная стойка дверного полотна',-.417,-.343,.012,1.822,.036,.107);
 add('Деревянная стойка дверного полотна',.343,.417,.012,1.822,.036,.106);
 add('Нижняя деревянная поперечина',-.339,.339,.012,.143,.036,.112);
 add('Верхняя деревянная поперечина',-.339,.339,1.726,1.822,.036,.108);
 let levels=mode===0?[[.149,1.720]]:mode===1?[[.149,.840],[.959,1.720]]:[[.149,.660],[.754,1.210],[1.298,1.720]];
 if(mode===1)add('Средняя деревянная поперечина',-.339,.339,.846,.953,.036,.109);
 if(mode===2){add('Средняя деревянная поперечина',-.339,.339,.666,.748,.036,.106);add('Средняя деревянная поперечина',-.339,.339,1.216,1.292,.036,.110);}
 for(let i=0;i<levels.length;i++){let [y0,y1]=levels[i],n=mode===0?5+k%2:mode===1?3+(k%2):3+(i%2),weights=Array.from({length:n},()=>.82+.36*rnd()),sum=weights.reduce((a,b)=>a+b,0),x=-.339,total=.678-(n-1)*.005;
  for(let j=0;j<n;j++){let w=weights[j]/sum*total,z=.086+.012*rnd();add('Состаренная доска дверного полотна',x,x+w,y0+.003*rnd(),y1-.003*rnd(),.036,z);x+=w+.005;}}
 // New jambs remain outside the closed leaf, support existing true entrance and stay clear of its face.
 add('Деревянный дверной косяк',-.505,-.418,0,1.88,-.015,.104);
 add('Деревянный дверной косяк',.418,.505,0,1.88,-.015,.104);
 add('Деревянная дверная притолока',-.505,.505,1.881,1.938,-.015,.104);
 let hinges=(k%3===0?[.37,.91,1.46]:[.40,1.43]).map(y=>({x:side*.417,y,side,doorPlateX:side*.314,jambPlateX:side*.463}));
 let handle={kind:['lever','ring','knob'][k%3],x:-side*(.275+.012*(k%2)),y:.96+.032*Math.sin(k*2),side:-side};
 return {k,mode,side,pieces,hinges,handle,backing:{x0:-.417,x1:.417,y0:0,y1:1.824,z0:-.036,z1:.038}};
}
const M14E_TW=96,M14E_TH=192,M14E_W=384,M14E_H=384;
const m14ePalette=[[126,85,54],[115,130,108],[98,119,135],[136,83,62],[145,118,77],[89,102,94],[132,106,83],[104,91,77]];
function m14eWoodAtlas(){
 let data=new Uint8ClampedArray(M14E_W*M14E_H*4),mins=[],maxs=[],means=[];
 for(let k=0;k<8;k++){let r=m14eRng(9137+k*211),color=m14ePalette[k],knots=Array.from({length:4},()=>[.08+.84*r(),.08+.84*r(),.07+.09*r()]),phase=r()*20,px=(k%4)*M14E_TW,py=Math.floor(k/4)*M14E_TH,min=255,max=0,sum=0;
 for(let y=0;y<M14E_TH;y++)for(let x=0;x<M14E_TW;x++){
 let u=m14eClamp((x-2)/(M14E_TW-5)),v=m14eClamp((y-2)/(M14E_TH-5)),warp=.65*Math.sin(v*19+phase)+.38*Math.sin(v*43+u*16+phase),kf=0;
 for(let [a,b,s] of knots){let dx=(u-a)/s,dy=(v-b)/(s*.48),rr=Math.hypot(dx,dy);kf+=Math.exp(-rr*rr*.55)*(Math.cos(rr*10+phase)*.39-.43);warp+=.44*Math.exp(-rr*rr*.7)*Math.sin(dx*3);}
 let a=Math.sin(u*173+warp+phase),b=Math.sin(u*87+warp*.73+v*3),grain=(.5+.5*a)**4*.7+(.5+.5*b)**5*.3;
 let fleck=Math.sin(u*87+v*163+phase)*Math.cos(u*149-v*67+phase*.7),age=.50+.24*Math.sin(u*19+v*7+phase)+.17*Math.sin(u*43-v*12+phase*2)+.07*fleck;
 let peeled=m14eClamp((age-.57)*2.7),stain=.15*Math.max(0,Math.sin(u*24+phase))*(v**2)+.19*(v**4),scuff=Math.exp(-(((u-(k%2?.24:.76))/.17)**2+((v-.48)/.13)**2))*.18;
 let shade=15*(.5-grain)+14*kf-68*stain+22*scuff+3.8*fleck,raw=[140,97,63];
 let cc=color.map((c,i)=>m14eClamp(Math.round(c*(1-peeled)+raw[i]*peeled+shade),26,195)),idx=((py+y)*M14E_W+px+x)*4;data.set([...cc,255],idx);min=Math.min(min,...cc);max=Math.max(max,...cc);sum+=(cc[0]+cc[1]+cc[2])/3;
 }mins.push(min);maxs.push(max);means.push(sum/(M14E_TW*M14E_TH));}
 return {data,width:M14E_W,height:M14E_H,tile:[M14E_TW,M14E_TH],mins,maxs,means};
}
function m14eUV(k,x,y){if(!Number.isInteger(k)||k<0||k>7||![x,y].every(Number.isFinite))throw Error('atlas UV');let u=m14eClamp((x+.53)/1.06),v=m14eClamp(y/1.94),xx=(k%4)*M14E_TW+2+u*(M14E_TW-5),yy=Math.floor(k/4)*M14E_TH+2+(1-v)*(M14E_TH-5);return [xx/M14E_W,1-yy/M14E_H];}
if(typeof module!=='undefined'&&module.exports)module.exports={m14ePlan,m14eWoodAtlas,m14eUV};
