// МАТЕРИАЛЫ. Таблица из оригинального шейдера Winter Noir N083: номер в вершине -> краска, шероховатость, металл, свечение.
// Одна модель = одна отрисовка, сколько бы материалов в ней ни было. Узор привязан к модели и не рябит при движении.
(()=>{'use strict';const VF=globalThis.VF,M=VF.materials={};
M.table=`if(M==1){base=vec3(.008,.009,.011);rough=.39;metal=.80;}if(M==2){base=vec3(.006,.008,.011);rough=.33;metal=.65;}if(M==3){base=vec3(.011,.013,.016);rough=.91;}if(M==4){base=vec3(.020,.023,.026);rough=.58;metal=.9;}if(M==5){base=vec3(.022,.025,.029);rough=.66;}if(M==6){emit=mix(vec3(.12,.13,.14),vec3(1.9,1.8,1.52),uGlow);}if(M==7){emit=vec3(.72,.008,.003)*uTail;}if(M==8){base=vec3(.055,.064,.071);rough=.65;metal=.3;}if(M==9){emit=vec3(2.2,2.4,2.5);}if(M==10){base=vec3(.30,.34,.38);rough=.87;}if(M==11){base=vec3(.18,.19,.20);rough=.93;}if(M==12){base=vec3(.10,.12,.14);rough=.6;}
if(M==13){base=vec3(.13,.15,.17);rough=.34;metal=.65;}if(M==14){base=vec3(.011,.014,.017);rough=.3;metal=.7;}if(M==15){base=vec3(.018,.019,.020);rough=.4;metal=.35;}
if(M==16){base=vec3(.51,.53,.54)*(.78+.30*vfFb(P.xz*6.7));rough=.94;metal=0.;}
if(M==17){float dirt=smoothstep(.35,.85,P.y);base=mix(vec3(.075,.078,.079),vec3(.28,.29,.285),dirt);base*=.86+.23*vfFb(P.xz*3.4);rough=.59;metal=.29;}
if(M==18){base=vec3(.010,.012,.014)*(.87+.19*vfFb(P.xz*3.1));rough=.72;metal=.38;}
if(M==19){base=vec3(.009,.011,.014);rough=.47;metal=.36;}
if(M==20){base=vec3(.013,.014,.016);rough=.78;metal=.23;}
if(M==21){base=vec3(.014,.017,.020);rough=.52;metal=.56;}if(M==22){base=vec3(.008,.010,.014);rough=.39;metal=.47;}if(M==23){emit=vec3(1.65,1.74,1.78);}if(M==24){emit=vec3(1.,.013,.006)*uTail;}if(M==25){emit=mix(vec3(.029,.014,.006),vec3(1.3,.37,.023),step(.5,sign(P.x)*uSignal));}
if(M==26){float stains=vfFb(P.xz*.8+vec2(P.y*.4,P.y*1.7));base=vec3(.105,.115,.120)*(.65+.60*stains)*mix(.48,1.,smoothstep(.35,1.25,P.y));rough=.88;}
if(M==27){float rust=smoothstep(.57,.77,vfFb(P.zy*3.4+5.));float ribs=.87+.13*cos(P.z*64.);base=mix(vec3(.045,.057,.058),vec3(.090,.043,.024),rust*.48)*ribs;rough=.72;metal=.35;}
if(M==28){base=vec3(.021,.023,.024)*(.8+.36*vfFb(P.zy*2.));rough=.78;metal=.35;}
if(M==29){base=vec3(.30,.32,.34)*(.58+.55*vfFb(P.xz*3.8));rough=.96;}
if(M==80){float u=abs(P.x-(-5.55+.12*sin(P.z*.23)));float edge=smoothstep(.26,.61,u+(vfFb(P.xz*2.8)-.5)*.23);float snow=clamp(edge*.95+.15*smoothstep(.52,.72,vfFb(P.xz*2.1+21.)),0.,1.);float joint=1.-smoothstep(.012,.045,abs(fract(P.z*.82)-.5));base=mix(vec3(.18,.195,.21)*(1.-joint*.35),vec3(.43,.45,.47),snow)*(.78+.40*vfFb(P.xz*3.));rough=mix(.67,.94,snow);}
if(M==81){base=vec3(.26,.28,.30)*(.70+.50*vfFb(P.xz*4.2+P.y));rough=.91;}
if(M==82){float zinc=vfFb(P.xz*3.1+P.y*2.7);float oxidation=smoothstep(.52,.76,vfFb(P.zy*1.6+14.));base=mix(vec3(.31,.33,.35)*(.76+.44*zinc),vec3(.12,.085,.055),oxidation*.38);rough=.64;metal=.63;}
if(M==83){base=vec3(.56,.59,.62)*(.75+.38*vfFb(P.xz*5.2));rough=.94;}
if(M==84){base=vec3(.070,.080,.086)*(.72+.38*vfFb(P.zy*2.5));rough=.78;metal=.5;}
if(M==85){base=vec3(.30,.14,.038);rough=.52;metal=.08;}
if(M==86){float r=vfFb(P.xz*vec2(2.0,.48));float edge=smoothstep(2.8,3.38,abs(P.x-(.18*sin(P.z*.17+.5)+.92*smoothstep(-18.,-7.,P.z)-1.36*smoothstep(-2.,8.,P.z)+.76*smoothstep(12.,22.,P.z)))+.18*(r-.5));base=mix(vec3(.027,.030,.034),vec3(.22,.25,.28),edge)*(.73+.56*r);rough=.32+.35*r;metal=.12;}
if(M==87){base=vec3(.11,.12,.135)*(.69+.57*vfFb(P.xz*.8+P.y*1.6));rough=.87;}
if(M==88){float r=vfFb(P.xz*2.8);base=mix(vec3(.14,.16,.18),vec3(.40,.44,.48),smoothstep(.22,.74,r));rough=.92;}
if(M==89){base=vec3(.10,.115,.13)*(.72+.45*vfFb(P.xz*1.8+P.y));rough=.69;metal=.58;}
if(M==90){base=vec3(.46,.49,.53)*(.71+.40*vfFb(P.xz*4.));rough=.93;}
if(M==92){emit=vec3(3.4,3.1,2.7);}
if(M==91){base=vec3(.007,.009,.014)*(.8+.35*vfFb(P.xz*.5));rough=.47;metal=.28;}
if(M==100){float t=vfFb(vec2(P.z+P.x*.57,P.y)*.61);float streak=vfFb(vec2((P.z+P.x)*3.,P.y*.32));base=mix(vec3(.085,.090,.094),vec3(.20,.185,.163),t)*(.76+.36*streak);rough=.94;}
if(M==101){base=vec3(.12,.132,.145)*(.74+.44*vfFb(P.xz*.7+P.y*.81));rough=.89;}
if(M==102){base=vec3(.032,.036,.043)*(.85+.23*vfFb(P.xz*2.+P.y));rough=.80;}
if(M==103){base=vec3(.24,.23,.20)*(.77+.35*vfFb(P.xz*3.+P.y));rough=.74;}
if(M==104){base=vec3(.041,.049,.057);rough=.42;metal=.2;}
if(M==105){base=vec3(.022,.024,.028);rough=.93;}
if(M==106){base=vec3(.34,.37,.40)*(.67+.48*vfFb(P.xz*3.2));rough=.96;}
if(M==107){base=vec3(.031,.029,.023);rough=.87;}
if(M>=110&&M<=116){float f=vfFb(vec2((P.x+P.z)*1.8,P.y*2.1));float h=vfFb(vec2((P.x+P.z)*5.,P.y*.7));vec3 glow=M==110?vec3(.74,.50,.26):M==111?vec3(.48,.39,.25):M==112?vec3(.27,.43,.68):M==113?vec3(.31,.21,.115):M==114?vec3(.67,.56,.36):M==115?vec3(.17,.22,.29):vec3(.48,.31,.15);float grain=.64+.31*f+.20*h;emit=glow*grain;}
if(M>=120&&M<=122){float folds=.55+.45*pow(max(.5+.5*cos((P.x+P.z)*43.+sin(P.y*2.3)*.55),0.),1.2);vec3 tint=M==120?vec3(.34,.21,.10):M==121?vec3(.27,.31,.40):vec3(.13,.10,.07);emit=tint*folds*(.78+.22*vfFb(P.zy*2.));}
if(M==137){float wet=.45+.55*vfFb(P.xz*vec2(.36,1.4)+vec2(P.y*2.2,17.));base=mix(vec3(.020,.024,.031),vec3(.07,.08,.09),wet);rough=mix(.16,.58,1.-wet);metal=.08;}
if(M==138){float r=.65+.35*vfFb(P.xz*1.8+P.y);base=vec3(.34,.37,.42)*r;rough=.93;}
if(M==139){base=vec3(.11,.125,.14)*(.78+.22*vfFb(P.xz*2.1+P.y));rough=.42;metal=.62;}
if(M==140){float c=.72+.28*vfFb(P.xz*1.25+P.y*2.6);base=mix(vec3(.42,.46,.52),vec3(.68,.73,.80),c);rough=.90;metal=.02;}
if(M==141){float c=.60+.40*vfFb(P.xz*2.6+P.y*2.1);base=mix(vec3(.18,.23,.30),vec3(.33,.39,.46),c);rough=.84;metal=.03;}
if(M==142){float c=.65+.35*vfFb(P.xz*1.8+7.);base=vec3(.78,.83,.89)*c;rough=.96;metal=.0;}
if(M>=204&&M<=207){emit=vec3(2.7,4.0,6.4)*uGlow;}
if(M>=143&&M<=145){float layer=float(M-143);float rock=vfFb(P.xz*.095+P.y*.21),ravine=vfFb(vec2(P.x*.21+P.z*.17,P.y*.31));float crest=smoothstep(5.,24.,P.y)*smoothstep(.40,.85,abs(N.y))*smoothstep(.39,.75,ravine);vec3 stone=mix(vec3(.020,.028,.042),vec3(.042,.055,.076),rock),snow=vec3(.12,.15,.20)*(.62+.38*rock);emit=mix(mix(stone,snow,crest*.64)*(.70+.55*max(0.,dot(N,normalize(vec3(-.5,.72,.35))))),vec3(.075,.092,.125),layer*.21);base=stone;rough=1.;}
if(M==208){vec2 p=P.xz;float gr=vfFb(p*3.4);float tr=exp(-pow(abs((p.x-33.25)/.38),2.))+exp(-pow(abs((p.x-35.0)/.38),2.));float ed=smoothstep(5.4,9.1,abs(p.x-34.5));float sn=clamp(.18+.36*gr+.48*ed-.24*tr,0.,1.);base=mix(vec3(.020,.025,.032),vec3(.35,.39,.43),sn);rough=mix(.3,.95,sn);}
if(M==209){base=vec3(.45,.50,.56)*(.78+.35*vfFb(P.xz*5.8+P.y*3.1))*mix(.45,1.,smoothstep(.16,.56,P.y));rough=.95;}
if(M==210){base=vec3(.055,.066,.077);rough=.58;metal=.5;}
if(M==211){emit=vec3(1.8,1.9,2.1);}
if(M==212){emit=vec3(2.2,2.05,1.73);}
if(M>=213&&M<=222){
 float dirt=vfFb(P.xz*3.8+P.y*5.);float low=1.-smoothstep(.48,1.12,P.y);
 if(M==213){base=mix(vec3(.065,.115,.095),vec3(.15,.19,.155),dirt)*mix(1.,.68,low);rough=.43;metal=.45;}
 if(M==214){base=vec3(.26,.29,.30)*(.75+.25*dirt);rough=.32;metal=.82;}
 if(M==215){base=vec3(.022,.039,.052);rough=.22;metal=.55;}
 if(M==216){base=vec3(.021,.025,.029)*(.8+.25*dirt);rough=.89;}
 if(M==217){base=vec3(.23,.25,.25)*(.65+.35*dirt);rough=.48;metal=.65;}
 if(M==218){emit=vec3(1.55,.032,.018)*(.88+.12*dirt);}
 if(M==219){base=vec3(.34,.37,.36);rough=.22;metal=.35;}
 if(M==220){base=vec3(.22,.095,.025);rough=.3;}
 if(M==221){base=vec3(.018,.022,.024);rough=.88;}
 if(M==222){base=vec3(.41,.46,.50)*(.68+.30*dirt);rough=.91;}
}
if(M>=223&&M<=232){
 float dirt=vfFb(P.xz*4.2+P.y*3.6),salt=1.-smoothstep(.44,1.02,P.y);
 if(M==223){base=mix(vec3(.060,.077,.086),vec3(.135,.154,.163),dirt)*mix(1.,.67,salt);rough=.53;metal=.45;}
 if(M==224){base=vec3(.036,.050,.062)*(.78+.22*dirt);rough=.69;metal=.18;}
 if(M==225){base=vec3(.12,.137,.148)*(.70+.30*dirt);rough=.54;metal=.55;}
 if(M==226){base=vec3(.024,.028,.032)*(.75+.25*dirt);rough=.91;}
 if(M==227){base=vec3(.21,.23,.24)*(.72+.28*dirt);rough=.56;metal=.58;}
 if(M==228){base=vec3(.50,.55,.60)*(.80+.24*dirt);rough=.95;metal=0.;}
 if(M==229){base=vec3(.24,.025,.019);rough=.33;metal=.12;}
 if(M==230){base=vec3(.38,.40,.42);rough=.30;metal=.32;}
 if(M==231){base=vec3(.021,.026,.032);rough=.86;}
 if(M==232){base=vec3(.35,.17,.045);rough=.4;}
}
if(M>=233&&M<=247){int k=(M-233)-((M-233)/3)*3;float gr=vfFb(P.xz*7.+P.y*3.7),fi=vfNoise(P.xz*43.+P.y*19.);vec3 bark=mix(vec3(.036,.030,.027),vec3(.10,.084,.066),gr),needles=mix(vec3(.019,.036,.037),vec3(.066,.102,.092),gr),sn=mix(vec3(.29,.35,.43),vec3(.68,.73,.79),gr);base=(k==0?bark:k==1?needles:sn)*(.85+.25*fi);rough=.94;}
if(M==130){base=vec3(.025,.033,.045)*(.72+.52*vfFb(P.xz*.25+P.y));rough=.55;metal=.58;}
if(M==131){base=vec3(.125,.147,.17)*(.72+.42*vfFb(P.xz*.42+P.y));rough=.73;metal=.3;emit=vec3(.045,.027,.012)*exp(-pow(abs((fract((P.y+3.22)/2.25)-.45)*3.),2.));}
if(M==132){base=vec3(.19,.22,.25)*(.75+.3*vfFb(P.xz*.6));rough=.67;metal=.55;}
if(M==133){float r=.86+.14*vfNoise(P.xz*6.+P.y);emit=vec3(1.7,1.24,.67)*r;}
if(M==134){base=vec3(.008,.012,.018);rough=.27;metal=.44;}
if(M==135){emit=vec3(1.3,.025,.01);}
if(M==136){float n0=vfFb(P.xz*vec2(.55,1.9)+vec2(vfTime*.034,-vfTime*.08));base=vec3(.012,.018,.030)*(.66+.65*n0);rough=.16+.2*n0;metal=.5;}
if(M==248){float q=vfFb(P.xz*4.4+P.y*.8);base=mix(vec3(.036,.043,.05),vec3(.12,.107,.095),smoothstep(.48,.83,q)*.6);rough=.66;metal=.68;}
if(M==249){float g=vfFb(vec2(P.z*2.8,P.y*45.+P.x*18.));base=mix(vec3(.047,.045,.038),vec3(.14,.118,.087),g);rough=.89;}
if(M==250){float g=vfFb(P.xz*6.4+P.y);base=vec3(.57,.61,.67)*(.72+.28*g);rough=.93;}
if(M==251){base=vec3(.14,.15,.16);rough=.48;metal=.8;}
if(M==252){emit=vec3(2.7,2.38,1.83);}
if(M==253){float q=vfFb(vec2(P.x*8.+P.z*7.,P.y*.72));base=mix(vec3(.047,.057,.068),vec3(.15,.16,.17),q);rough=.58;metal=.74;}
if(M==254){base=vec3(.13,.14,.15)*(.75+.35*vfFb(P.xz*6.+P.y));rough=.77;metal=.55;}
if(M==255){emit=vec3(2.35,2.24,2.04);}
if(M==256){base=vec3(.53,.57,.62)*(.82+.22*vfFb(P.xz*9.+P.y));rough=.94;}
if(M==257){base=vec3(.038,.044,.050)*(.72+.45*vfFb(P.xz*18.+P.y));rough=.67;metal=.65;}
if(M==258){base=vec3(.16,.17,.18)*(.77+.33*vfFb(P.xz*9.+P.y));rough=.42;metal=.72;}
if(M==259){float q=.91+.09*vfNoise(P.xz*34.);emit=vec3(2.4,2.17,1.75)*q;}
if(M==260){base=vec3(.15,.17,.19)*(.72+.35*vfFb(P.xz*13.+P.y*8.));rough=.49;metal=.72;}
if(M==261){base=vec3(.58,.61,.65)*(.78+.22*vfNoise(P.xy*37.));rough=.64;metal=.18;}
if(M==262){float q=vfFb(P.xy*13.);base=mix(vec3(.023,.062,.16),vec3(.062,.13,.25),q);rough=.68;metal=.04;}
if(M==263){base=vec3(.70,.73,.75)*(.86+.14*vfNoise(P.xy*38.));rough=.68;metal=.02;}
if(M==264){base=vec3(.53,.58,.64)*(.80+.20*vfFb(P.xy*12.));rough=.94;}

if(M>=500){float sk=vfFb(P.xy*31.+P.z*19.);
 if(M<=511){base=vec3(.11,.068,.043)*(.55+.85*sk)*(.88+.24*vfNoise(P.xy*160.+P.z*125.));rough=.36;}
 if(M==502){base=vec3(.006,.004,.003);rough=.64;}
 if(M==503){base=vec3(.078,.032,.019)*(.65+.75*sk);rough=.23;}
 if(M==505||M==506||M==512||M==513){base=vec3(.59,.42,.23)*(.72+.28*sk);rough=.32;}
 if(M==504)emit=vec3(.52,.25,.058)*uGlow*2.;
 if(M==520){base=vec3(.065,.043,.029);rough=.9;}
 if(M==521)emit=vec3(3.5,2.1,.85)*uGlow;
 if(M==522)emit=vec3(3.8,2.15,.85)*uGlow;
 if(M==548){base=vec3(.30,.27,.20);rough=.45;emit=vec3(.62,.47,.27)*uGlow*(.75+.25*vfFb(P.xy*7.));}
 if(M==524){base=vec3(.045,.037,.029);rough=.7;metal=.4;}
 if(M==525){base=vec3(.028,.024,.023)*(.55+.85*vfFb(P.xz*9.+P.y*6.));rough=.92;}
 if(M==530){base=mix(vec3(.10,.058,.030),vec3(.19,.115,.060),vfFb(vec2(P.x*26.+P.z*22.,P.y*2.2)));rough=.8;}
 if(M==531){float r=vfFb(P.xz*5.+P.y*4.);base=mix(vec3(.055,.030,.020),vec3(.20,.085,.032),smoothstep(.35,.72,r));rough=.86;metal=.35;}
 if(M==532){base=vec3(.46,.31,.13)*(.55+.6*vfFb(P.xz*8.+P.y*7.));rough=.38;metal=.85;}
 if(M==533){float r=vfFb(P.xz*1.7+P.y*1.3);base=mix(vec3(.10,.105,.11),vec3(.24,.24,.235),r)*(.8+.3*vfNoise(P.xz*21.+P.y*17.));rough=.93;}
 if(M==534){base=mix(vec3(.030,.050,.020),vec3(.085,.13,.045),vfFb(P.xz*12.+P.y*9.));rough=.97;}
 if(M==535){base=uTint*(.7+.4*vfFb(P.xz*6.+P.y*5.));rough=.62;metal=.15;}
 if(M==536)emit=uTint*uGlow*2.4;
 if(M==537){base=vec3(.035,.055,.062);rough=.08;metal=.35;}
 if(M==538){base=vec3(.30,.27,.22)*(.62+.45*vfFb(vec2(P.x*9.+P.z*9.,P.y*31.)));rough=.95;}
 if(M>=540&&M<=548){float wv=vfFb(P.xy*37.+P.zy*19.);
  if(M==540){base=vec3(.063,.066,.067)*(.8+.45*wv);rough=.82;}if(M==541){base=vec3(.052,.052,.054)*(.8+.4*wv);rough=.8;}if(M==542){base=vec3(.063,.060,.058)*(.8+.4*wv);rough=.81;}
  if(M==543){base=vec3(.077,.072,.069);rough=.66;}if(M==544){base=vec3(.055,.055,.053);rough=.42;}if(M==545){base=vec3(.046,.045,.045);rough=.38;}
  if(M==546){base=vec3(.069,.070,.073);rough=.16;metal=.37;}if(M==547)emit=vec3(1.5,.085,.03)*uGlow;if(M==548){base=vec3(.13,.127,.114);rough=.41;metal=.37;}}
 if(M==539){base=vec3(.42,.42,.36)*(.7+.35*vfFb(P.xy*9.+P.z*5.));rough=.45;}
}
`;
M.tableFn=`void vfTable(int M,vec3 P,vec3 N,out vec3 base,out float rough,out float metal,out vec3 emit){base=vec3(.04);rough=.5;metal=0.;emit=vec3(0.);
  ${M.table}
  if(uPaint>.5&&(M==1||M==17||M==18||M==213||M==223))base=uTint*(.72+.4*vfFb(P.xz*3.4+P.y*2.));
  float hot=step(.001,dot(emit,vec3(1.)));float up=normalize(N).y,n0=vfFb(P.xz*5.+P.y*3.1);
  float ru=uRust*(1.-hot)*smoothstep(.62-.32*uRust,.80,vfFb(P.xz*3.7+vec2(P.y*2.,P.y*4.3)));base=mix(base,mix(vec3(.052,.024,.014),vec3(.20,.078,.028),n0),ru);rough=mix(rough,.9,ru);metal*=1.-ru;
  float mo=uMoss*(1.-hot)*smoothstep(.45,.75,vfFb(P.xz*2.6+P.y*1.7)+.18*up);base=mix(base,mix(vec3(.026,.045,.017),vec3(.08,.12,.04),n0),mo);rough=mix(rough,.97,mo);
  float we=uWet*(1.-hot)*smoothstep(.40,.78,vfFb(vec2((P.x+P.z)*7.,P.y*.55)));base*=1.-.5*we;rough=mix(rough,.14,we);
  float sn=uSnow*(1.-hot)*smoothstep(.45,.75,up+(n0-.5)*.55);base=mix(base,vec3(.51,.53,.54)*(.78+.30*n0),sn);rough=mix(rough,.94,sn);metal*=1.-sn;base*=.95+.09*vfNoise(P.xz*37.+P.y*17.);}`;
// Понятные имена для сборки новых моделей.
M.id={snow:16,paintDark:1,paintIvory:17,glassDark:2,rubber:3,chrome:4,trim:5,headlight:6,tailLight:7,plate:11,concrete:26,metalSheet:27,steelDark:28,snowRoof:29,galvanized:82,snowRail:83,asphalt:86,brickWall:100,wallGrey:101,wallDark:102,windowFrame:103,windowWarm:110,windowAmber:111,windowCold:112,curtainWarm:120,curtainCold:121,wetRock:137,paintGreen:213,bark:233,needles:234,snowTree:235,steelOxide:248,woodOld:249,snowPacked:250,bolt:251,lampOpal:252,castIron:257,castRim:258,glowGlass:259,signBlue:262,signWhite:263,
 skin:501,mouth:502,gum:503,eyeGlow:504,tooth:505,claw:512,lampWarm:522,lampIron:524,branch:525,wood:530,rust:531,brass:532,stone:533,moss:534,paint:535,glow:536,glassWet:537,cloth:538,enamel:539,wool:540,lining:541,felt:542,leather:545,polish:546,eyeRed:547,dial:548};
M.make=(T,light,o={})=>{const u={uOrigin:{value:new T.Vector3(...(o.origin||[0,0,0]))},uTint:{value:new T.Color().setRGB(...(o.tint||[.30,.05,.04]))},uGlow:{value:o.glow??1},uTail:{value:o.tail??.9},uSignal:{value:0},uSnow:{value:o.snow??0},uRust:{value:o.rust??0},uMoss:{value:o.moss??0},uWet:{value:o.wet??0},uPaint:{value:o.paint?1:0},uFade:{value:o.farHaze??1}};
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.7,metalness:0,side:o.side??T.FrontSide,transparent:!!o.transparent,opacity:o.opacity??1});m.userData={vfNative:true,u};const creature=o.creature?1:0;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,light.shared,u,o.uniforms||{});
  s.vertexShader='attribute float noirMaterial;uniform vec3 uOrigin;uniform float vfTime;varying vec3 vfW,vfP,vfN;flat varying int vfM;\n'+(o.vertexHead||'')+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvfM=int(noirMaterial+.5);vfP=position+uOrigin;vfN=normal;\n'+(o.vertex||'')).replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvfW=(modelMatrix*q).xyz;}');
  s.fragmentShader='varying vec3 vfW,vfP,vfN;flat varying int vfM;uniform vec3 uTint,vfAmbient;uniform vec4 vfFlash;uniform float vfTime,uGlow,uTail,uSignal,uSnow,uRust,uMoss,uWet,uPaint;\n'+VF.light.glsl+`
  ${M.tableFn}\n`+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 vfBase,vfEmit;float vfRough,vfMetal;vfTable(vfM,vfP,vfN,vfBase,vfRough,vfMetal,vfEmit);diffuseColor.rgb=vfBase;')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=vfRough;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vfMetal*.6;')
   .replace('#include <emissivemap_fragment>',`{vec3 wn=inverseTransformDirection(normal,viewMatrix),vv=normalize(cameraPosition-vfW),ref=reflect(-vv,wn);float fr=pow(max(1.-max(0.,dot(vv,wn)),0.),5.);bool sky=vfM>=143&&vfM<=145;
   vec3 dir=vfLights(vfW,wn)+vfFlash.rgb*vfFlash.a*(.35+.65*max(0.,wn.y));if(!sky)totalEmissiveRadiance+=vfBase*(vfAmbient+dir)*(1.-vfMetal*.38);
   totalEmissiveRadiance+=vfEnv(ref)*mix(.035,.65,vfMetal)*(.38+.62*fr)*(1.-vfRough*.72)*(sky?0.:1.)+vfSpec(vfW,ref,vfRough)*(.09+vfMetal*.31)*(1.-vfRough*.5)*(sky?0.:1.)+vfEmit;}`);
  o.onCompile?.(s);};m.customProgramCacheKey=()=>'vf-noir|'+(o.key||'');return m;};
M.weather=(material,p={})=>{const u=material.userData.u;if(!u)throw Error('Это не материал кузницы: для материала игры есть VF.surface.age()');for(const [k,n] of Object.entries({snow:'uSnow',rust:'uRust',moss:'uMoss',wet:'uWet',glow:'uGlow',tail:'uTail',signal:'uSignal'}))if(k in p)u[n].value=p[k];if(p.tint){u.uTint.value.setRGB(...p.tint);u.uPaint.value=1;}return material;};
})();
