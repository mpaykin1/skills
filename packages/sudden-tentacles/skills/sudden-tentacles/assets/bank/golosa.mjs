// НИЗКИЕ ГОЛОСА ПУШЕК: у каждой пушки свой голос из зерна, каждый выстрел идёт другой фразой. Высоких звуков нет
// gunVoice({ seed, kind, ele, rate, big }) → { gate, alts: [слои фразы, …] }; слой: s имя звука, v громкость, r высота, at задержка, dur, lp
const LGAIN={boomk:0.42,box:0.67,chain:0.29,cloth:0.71,creak1:0.31,creak2:0.32,creak3:0.4,door:0.75,gl1:0.32,gl2:0.47,gl3:0.4,gl4:0.36,k808:0.42,k808b:0.4,knok1:0.56,knok2:0.64,knok3:0.43,latch:0.58,low:0.42,pot:0.44,rust1:0.27,rust2:0.36,scr1:0.17,scr2:0.13,scr3:0.21,scr4:0.11,scr5:0.23,scr6:0.22,sheet:0.48,sub:0.42,tape1:0.22,tape2:0.28,tape3:0.21,thump:0.42,vdust:0.51,vin1:0.75,vin2:0.75,vstat:0.27};
const LOWV=(()=>{
const RG=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const PENT=[.75,.84,1,1.12,1.26,1.5],SCR=["scr1","scr2","scr3","scr4","scr5","scr6"],TAPE=["tape1","tape2","tape3"],GL=["gl1","gl2","gl3","gl4"],WOOD=["knok1","knok2","knok3","box"],IRON=["sheet","pot","chain","latch"],SOFT=["cloth","rust1","rust2","door"],CREAK=["creak1","creak2","creak3"],VIN=["vin1","vin2","vdust","vstat"];
// тело удара и характер по способу стрельбы
const KIND={bullet:[["low","thump","k808b","box"],[WOOD,IRON,SCR,SOFT]],shot:[["boomk","thump","k808b","door"],[IRON,SOFT,WOOD,SCR]],arc:[["k808","low"],[GL,SCR,TAPE]],pulse:[["k808","k808b","sub"],[TAPE,SCR,GL,SOFT]],rail:[["sub","boomk"],[SCR,TAPE,GL,IRON]],rocket:[["boomk","sub"],[TAPE,SOFT,CREAK,IRON]],stream:[["low"],[SOFT,VIN]],other:[["boomk","k808","thump","sub"],[SCR,TAPE,GL,WOOD,IRON,SOFT,CREAK]]};
const ELE={metal:IRON,volt:GL,fire:["vdust","vstat","rust1"],frost:CREAK,acid:["rust2","cloth","tape2"],earth:["door","box","knok2"]};
const used=new Map;
function gunVoice({seed=1,kind="other",ele="metal",rate=2,big=0}){
  const K=KIND[kind]||KIND.other;let R,body,fam,key,k=0;
  do{R=RG(seed*7919+k*104729+13);const p=a=>a[R()*a.length|0];body=p(K[0]);fam=p(K[1]);const r0=p(PENT);key=body+fam[0];if(k>12)key+=r0;if(!used.has(key)||used.get(key)===seed||k>24){used.set(key,seed);R=RG(seed*31+k);return make(R,body,fam,r0,ELE[ele]||WOOD,rate,big)}}while(++k)
}
function make(R,body,fam,r0,tint,rate,big){
  const RIFF=[[1,1.12,.84,1.26,.75],[1,.75,1.12,.89,1.33],[1,1,.84,1.5,.75],[1,1.33,1.12,.84,.67],[1,.67,1,1.2,.8]];const p=a=>a[R()*a.length|0],rf=p(RIFF),b2=p(WOOD.concat(SOFT)),fast=rate>4.5,heavy=big>0||rate<1.2,L=fast?.15:heavy?1.1:.5,n=fast?5:4,alts=[];
  const c1=p(fam);let c2=p(fam);if(c2===c1)c2=fam[(fam.indexOf(c1)+1)%fam.length];
  const beat=[[0],[0,.07],[0,.11,.17],[0,.05],[0,.09,.14,.22]][fast?0:R()*5|0],lead=!fast&&R()<.3?.035+R()*.05:0,rev=!fast&&R()<.35,t1=p(tint),dust=p(VIN),sub2=heavy&&body!=="sub"&&R()<.7;
  for(let i=0;i<n;i++){
    const w=.94+.12*R(),h=[{s:body,v:.95,r:[r0*rf[i]*w*.97,r0*rf[i]*w*1.03],dur:[L*.8,L],out:Math.min(.09,L*.5),at:lead}],who=i%2?c2:c1;
    if(fast&&i%2)h.push({s:i===1?b2:t1,v:.5,r:[.75*rf[i],.95*rf[i]],at:.012,dur:.13,out:.05,lp:1600});else for(const b of beat){const x=rev&&i%3===2?1.35:1;h.push({s:who,v:(fast?.34:.5)*(b?.7:1),r:[x*(.72+.5*R()),x*(.8+.5*R())],dur:fast?.12:[.16,.5],out:.05,at:b*(i%3===1?1.3:1),lp:1700})}
    if(!fast&&i!==1)h.push({s:i===3?p(tint):t1,v:.32,r:[.7,1.1],at:.03+R()*.09,dur:[.15,.45],out:.08,lp:1500});
    if(!fast&&i%2===0)h.push({s:dust,v:.2,from:[0,.7],dur:heavy?[.6,.9]:[.25,.4],in:.02,out:.2,at:.06,lp:1400});
    if(sub2)h.push({s:"sub",v:.6,r:[.8,.95],at:.05,out:.25});
    if(heavy&&i===2)h.push({s:p(TAPE),v:.34,r:[.7,.9],at:.22,out:.1,lp:1300});
    for(const y of h)y.top=1;alts.push(h)}
  return{gate:fast?.055:.07,hit:alts[0],alts:alts}}
// Все старые звуки: звон стекла и писк тока заменены на стук, жесть и низкий глитч, верх срезан
const SWAP={clink:["pot","knok1","latch","knok3"],glitch:["gl1","gl2","gl3","gl4"]};
function lowAll(S){for(const k in S)for(const f of["hit","grain"])if(S[k][f])S[k][f]=S[k][f].map(low);return S}
function low(y){const z={...y};if(SWAP[z.s]){const g=z.s==="clink";z.s=SWAP[z.s];z.v=(typeof z.v==="number"?z.v:.3)*(g?1.5:2.4);z.r=g?[.7,1.05]:[.6,1]}z.lp=Math.min(1500,Array.isArray(z.lp)?z.lp[0]:z.lp||1500);if(z.hp)z.hp=Math.min(140,Array.isArray(z.hp)?z.hp[0]:z.hp);return z}
// особые пушки и общие места
const G=(kind,ele,seed,big=1)=>gunVoice({kind:kind,ele:ele,seed:seed,rate:1,big:big}),h=(...hit)=>({flat:1,gate:.1,hit:hit}),alt=(...alts)=>({flat:1,gate:.1,hit:alts[0],alts:alts});
const l=(s,v,r,o)=>({s:s,v:v,r:r,...o});
const SPEC={
x_garpun:alt([l("chain",.7,[.8,1]),l("k808b",.9,[.9,1.1]),l("scr4",.4,[.7,.9],{at:.08})],[l("chain",.7,[.65,.8]),l("low",1,[.8,1]),l("latch",.6,[.7,.9])]),
x_magnit:alt([l("tape3",.8,[.6,.75]),l("sub",.7,[1.1,1.3],{at:.1}),l("gl4",.35,[.7,.9])],[l("tape3",.8,[.8,.95]),l("sheet",.6,[.6,.7],{at:.3})]),
x_zerkalo:h(l("scr3",.5,[.6,.7]),l("tape3",.55,[1,1.1],{at:.06}),l("pot",.5,[.7,.8],{at:.2})),
x_moroz:alt([l("creak1",.8,[.7,.9]),l("k808",.7,[.75,.85]),l("vdust",.4,[.7,.9],{dur:.6})],[l("creak3",.8,[.9,1.1]),l("sub",.7,[1,1.1]),l("rust2",.4,[.6,.8])]),
x_pila:alt([l("scr6",.8,[.6,.75]),l("sheet",.7,[.8,.9]),l("low",.8,[1,1.1])],[l("scr6",.8,[.8,.95]),l("chain",.6,[.7,.8]),l("thump",.8,[.9,1])]),
x_krot:h(l("sub",1,[.8,.9]),l("door",.8,[.6,.7]),l("rust2",.6,[.5,.6],{at:.1}),l("box",.6,[.6,.8],{n:4,step:[.09,.14],at:.15})),
x_primanka:h(l("thump",.9,[.8,.9]),l("thump",.7,[.7,.8],{at:.2}),l("cloth",.6,[.8,.9])),
x_fonar:h(l("latch",.8,[.7,.8]),l("tape3",.5,[.5,.6],{at:.05}),l("vstat",.35,[.8,.9],{dur:.7})),
x_kogot:h(l("creak2",.8,[.5,.65]),l("sub",.9,[.9,1],{at:.12}),l("rust1",.6,[.5,.6])),
x_kolokol:h(l("sheet",1,[.42,.46],{dur:1.2,out:.6}),l("sub",1,[.75,.8]),l("tape1",.4,[.6,.7],{at:.25})),
x_voronka:h(l("tape1",.8,[.5,.6]),l("sub",1,[.7,.75],{at:.1}),l("rust2",.6,[.45,.55],{n:3,step:.2})),
x_roy:alt([l("gl2",.45,[.7,.9],{n:3,step:.09}),l("cloth",.8,[.9,1.2],{n:4,step:.06}),l("k808",.7,[1,1.1])],[l("gl4",.45,[.8,1]),l("rust1",.7,[.7,.9],{n:3,step:.08}),l("low",.8,[.9,1])]),
x_cep:alt([l("chain",.9,[.7,.8]),l("boomk",.9,[1,1.1]),l("door",.7,[.8,.9],{at:.1})],[l("chain",.9,[.85,1]),l("thump",1,[.8,.9]),l("sheet",.5,[.6,.7],{at:.12})]),
click:{flat:1,gate:.05,hit:[l(["latch","knok2","knok1"],.4,[.8,1],{dur:.12,out:.05})]},
grab:alt([l("latch",.7,[.8,.95]),l("k808",.5,[1.12,1.15]),l("scr3",.22,[.7,.8],{at:.05})],[l("box",.7,[.9,1]),l("k808",.5,[1.26,1.3]),l("cloth",.5,[.9,1])],[l("knok2",.7,[.9,1]),l("k808",.5,[1.5,1.52]),l("scr5",.22,[.7,.8])]),
hiss2:{flat:1,gate:.3,hit:[l("tape2",.55,[.7,.85]),l("vstat",.6,[.7,.8],{dur:.8,out:.4})]},
dead:{flat:1,hit:[l("tape1",1,[.55,.6],{dur:1.4}),l("sub",1,[.6,.65],{at:.3}),l("vin2",.5,[.8,.9],{dur:1.6,out:.5,at:.3})]},
ricochet:{gate:.12,alts:null,hit:[l(["pot","knok1","sheet","latch"],.42,[.7,1.1],{dur:[.12,.3],out:.08}),l(["scr3","scr5","rust1"],.16,[.6,.9],{dur:.14,out:.06})]},
crash:{gate:.12,hit:[l(["door","box","thump"],1.05,[.75,1]),l(["sheet","chain","creak2"],.5,[.6,.9],{at:.02}),{s:"hurt",v:.6,r:[.6,.75],lp:1200}]},
vinyl:{flat:1,grain:[l(VIN,.11,[.75,1],{from:[0,.5],dur:[.7,.9],in:.2,out:.25,every:[.5,.7],lp:1300})]}};
function install(S){lowAll(S);for(const[k,g]of[['arcOut',.4],['equipmentSparks',.35],['snowPuff',.18],['groundCrack',.3],['shockSpark',.2]])if(S[k])S[k].gate=Math.max(S[k].gate||0,g);Object.assign(S,SPEC);for(const k in SPEC)if(k[1]==='_')for(const a of SPEC[k].alts||[SPEC[k].hit])for(const y of a)y.top=1;
  const add=(k,...y)=>S[k]&&S[k].hit&&(S[k]={...S[k],hit:[...S[k].hit,...y]});
  add("explosion",l("sub",.8,[.8,1],{at:.03}));add("fuelTank",l("sub",.9,[.65,.8],{at:.08}),l("tape2",.3,[.6,.7],{at:.35}));add("mushroom",l("sub",.9,[.55,.65],{at:.1}));add("electricExplosion",l(SCR,.35,[.6,.8],{at:.06}),l("k808",.7,[.75,.84]));add("electric",l("k808",.5,[.9,1.1]));add("roadCollapse",l(CREAK,.5,[.5,.7],{at:.1}));add("woodBurst",l(CREAK,.5,[.7,.9]));add("cluster",l("low",.7,[.8,1]));return S}
return{gunVoice:gunVoice,install:install,low:low,SPEC:SPEC}})();
export { LOWV, LGAIN };
