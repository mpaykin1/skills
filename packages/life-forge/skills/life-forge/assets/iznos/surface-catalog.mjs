import {fieldHash} from './road-surface.mjs';
const two=Math.PI*2;
export const surfaceCatalog=Object.freeze({
 'поры':'pores','каверны':'cavities','песок':'sand','щебень':'gravel','царапины':'scratches',
 'переменная шероховатость':'roughness','въевшаяся грязь':'groundDirt','слои краски':'paintLayers','окисление':'oxidation',
 'разноцветные лишайники':'lichen','влажные блики':'wetGlints','отражения масла':'oilFilm','иней':'frost',
 'crushed gravel':'gravel','bitumen leaks':'bitumen','old tire impressions':'tireMarks','paint in cracks':'paintCracks',
 'rust streaks':'rustRunoff','soot':'soot','dry leaves':'leaves','sheltered dust':'dust',
 'blistered paint':'blister','charred wood':'char','mud crust':'mudCrust','dried silt cracks':'siltCracks',
 'receding water marks':'waterMark','irregular ice crust':'ice','mineral stains':'mineral',
 'sand scratches':'scratches','cloudy patches':'clouding','dried rain droplets':'droplets',
 'sun fading':'fade','efflorescence':'salt','lime deposits':'salt','mold beneath eaves':'mold',
 'spiderweb microcracks':'microcracks','exposed aggregate grains':'gravel',
 'formwork marks':'formwork','cement drips':'drips','old saw marks':'saw',
 'blackened fastener areas':'fastener','uneven wear':'wear','irregular burn boundaries':'char',
 'faded signs':'fade','worn road markings':'wear','dry grass patches':'grass',
 'foam islands':'foam','suspended sand':'sand','blistered rust':'oxidation',
 'разная толщина досок':'woodGrain','гниль':'rot','следы насекомых':'insects'
});
export function drawMicroSurface(ctx,name,{x=0,y=0,w=128,h=128,seed=1,amount=.5}={}){
 const kind=surfaceCatalog[name.toLowerCase()];if(!kind)throw Error('Unsupported detail '+name);
 const H=(i,j=0)=>fieldHash(seed,i,j),N=Math.max(3,Math.round(40*amount)),rand=(i,j)=>[x+H(i,j)*w,y+H(i,j+991)*h];
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
 const stroke=(pts,color,width=1)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.stroke();};
 const dot=(p,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(p[0],p[1],r,r*(.6+H(Math.floor(p[0]),Math.floor(p[1]))*.8),0,0,two);ctx.fill();};
 if(['pores','cavities','sand','gravel','roughness','groundDirt','oxidation','lichen','frost','soot','dust','mold','salt','rot','insects','foam'].includes(kind)){
  const palette={pores:['#25231e','#47423b'],cavities:['#191816','#5b5144'],sand:['#8c8165','#baa98a'],gravel:['#9c8d73','#514d46','#c1b29a'],roughness:['#5e5a51','#8c8478'],groundDirt:['#302a22','#574634'],oxidation:['#593a27','#884c30'],lichen:['#6a7851','#9f9e70'],frost:['#d0d8d6','#edf1ec'],soot:['#161713','#34302c'],dust:['#867764','#a09177'],mold:['#3b4732','#5d6541'],salt:['#d6d3bd','#9eab9b'],rot:['#312b22','#4e3a26'],insects:['#2e241b','#59432a'],foam:['#b1b1a1','#d5d6c9']}[kind];
  for(let i=0;i<N*(kind==='sand'?9:kind==='pores'?4:2);i++){const p=rand(i,4),r=(.2+H(i,6)**2*(kind==='cavities'?5:kind==='gravel'?3:1.6))*Math.max(.4,w/128);dot(p,r,palette[(H(i,8)*palette.length)|0]);}
 }
 if(kind==='tireMarks')for(const track of [.28,.72]){
  const xx=x+w*track;for(let i=0;i<12;i++){const yy=y+h*i/12,shift=(H(i,Math.round(track*10))-.5)*w*.016;
   stroke([[xx+shift,yy],[xx+shift+w*.006,yy+h*.035],[xx+shift-w*.003,yy+h*.07]],'#302c27',1.1+amount*2);}
 }
 if(['scratches','formwork','saw','woodGrain','wear','paintCracks','microcracks','siltCracks','mudCrust'].includes(kind)){
  const c=kind==='paintCracks'?'#b8ad8c':kind==='woodGrain'?'#342518':'#29241f';
  for(let i=0;i<N/3;i++){const p=rand(i,9),dx=(kind==='tireMarks'?w*.015:kind==='woodGrain'?w*.2:w*.08)*(H(i,10)-.5),dy=kind==='woodGrain'||kind==='tireMarks'?h*.25:h*.09;
   stroke([p,[p[0]+dx*.4,p[1]+dy*.48],[p[0]+dx,p[1]+dy]],c,kind==='tireMarks'?1.9:.6+H(i,11));
   if(kind==='microcracks'||kind==='siltCracks')stroke([[p[0]+dx*.4,p[1]+dy*.48],[p[0]+dx*.85,p[1]+dy*.1]],c,.55);}
 }
 if(['wetGlints','oilFilm','clouding','fade','paintLayers','waterMark','blister','ice','bitumen','mineral','char','fastener','drips','rustRunoff','droplets','grass','leaves'].includes(kind)){
  for(let i=0;i<N/2;i++){const p=rand(i,12),rx=(2+H(i,13)*13)*w/128,ry=(2+H(i,14)*12)*h/128;
   if(['drips','rustRunoff'].includes(kind)){stroke([p,[p[0]+(H(i,15)-.5)*3,p[1]+ry*3],[p[0]+(H(i,16)-.5)*8,p[1]+ry*6]],kind==='rustRunoff'?'#75402b':'#8c8170',.5+rx*.33);continue;}
   if(kind==='grass'||kind==='leaves'){stroke([[p[0],p[1]+ry],[p[0]+rx*.3,p[1]-ry]],kind==='grass'?'#556343':'#786c3c',1.2);continue;}
   const color={wetGlints:'#a9b7a5',oilFilm:'#7e7290',clouding:'#a5a8a1',fade:'#a69b7f',paintLayers:'#8b7863',waterMark:'#635f50',blister:'#aa8671',ice:'#c5d1cf',bitumen:'#1e1b18',mineral:'#837d6b',char:'#292019',fastener:'#35251e',droplets:'#aeb8ac'}[kind];
   ctx.globalAlpha=.16+.42*H(i,17);ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(p[0],p[1],rx,ry*(kind==='waterMark'?.22:1),H(i,18)*two,0,two);ctx.fill();ctx.globalAlpha=1;
  }
 }
 ctx.restore();return kind;
}
