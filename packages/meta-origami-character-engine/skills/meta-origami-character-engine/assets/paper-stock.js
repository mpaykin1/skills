import * as THREE from 'three';
import { metaMathNotebook,metaPaperScars,amplifyPaperMarks,disposeWearMaterial } from './paper-wear.js';
import { photoNotebookCanvas } from './notebook-photo.js';
import { referenceStocks,referenceStockCanvas } from './reference-paper.js';
import { clayStock } from './clay-volume.js';
const TAU=Math.PI*2, SIZE=1024;
export const stocks=[...referenceStocks,
 {name:'Ветхая школьная тетрадь', paper:'#eee9d9', type:'math-notebook'},
 {name:'Настоящая тетрадь', paper:'#eae5d6', type:'photo-notebook'},
 {name:'Пластилин · ручная лепка', paper:'#ba9b74', type:'clay',clay:true}
];
function rng(seed){let a=seed>>>0;return()=>{a+=0x6D2B79F5;let t=Math.imul(a^a>>>15,a|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function colorToRgb(hex){return [parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)]}
function path(ctx,pts,closed=false){ctx.beginPath();ctx.moveTo(...pts[0]);for(let p of pts.slice(1))ctx.lineTo(...p);if(closed)ctx.closePath()}
function line(ctx,x1,y1,x2,y2,style,width=1){ctx.strokeStyle=style;ctx.lineWidth=width;path(ctx,[[x1,y1],[x2,y2]]);ctx.stroke()}
function ellipse(ctx,x,y,rx,ry,rot,style,stroke=false,w=1){ctx.beginPath();ctx.ellipse(x,y,rx,ry,rot,0,TAU);if(stroke){ctx.strokeStyle=style;ctx.lineWidth=w;ctx.stroke()}else{ctx.fillStyle=style;ctx.fill()}}
function circle(ctx,x,y,r,s,w=1){ellipse(ctx,x,y,r,r,0,s,true,w)}
function stain(ctx,x,y,r,opacity,rgb='133,97,48'){let gr=ctx.createRadialGradient(x,y,r*.06,x,y,r);gr.addColorStop(0,'rgba('+rgb+','+opacity+')');gr.addColorStop(.55,'rgba('+rgb+','+opacity*.42+')');gr.addColorStop(1,'rgba('+rgb+',0)');ctx.fillStyle=gr;ctx.fillRect(x-r,y-r,r*2,r*2)}
function handwriting(ctx,r,lines=14,start=100){const words=['ветер','сегодня','старый','сад','тихие','облака','записки','север','дорога','помни','ясное','утро','лист','вдалеке','корабль','над рекой','свет','время','встреча','небо'];ctx.save();ctx.translate(28,0);ctx.rotate(-.025);ctx.font='italic 29px "Brush Script MT","Segoe Script",cursive';ctx.fillStyle='rgba(47,79,131,.68)';for(let i=0;i<lines;i++){let x=30+r()*40,y=start+i*55+(r()-.5)*8;let n=4+Math.floor(r()*4);for(let j=0;j<n;j++){let w=words[Math.floor(r()*words.length)];ctx.fillText(w,x,y);x+=ctx.measureText(w).width+12+r()*11;if(x>920)break}if(r()<.18)line(ctx,30,y+6,230+r()*200,y+3,'rgba(47,79,131,.28)',2)}ctx.restore()}
function botanical(ctx,x,y,r){ctx.save();ctx.translate(x,y);ctx.rotate(-.24);ctx.strokeStyle='rgba(66,94,119,.64)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,100);ctx.bezierCurveTo(-20,20,20,-10,10,-125);ctx.stroke();for(let i=0;i<5;i++){let yy=70-i*39,ss=i%2?1:-1;ctx.beginPath();ctx.moveTo(0,yy);ctx.quadraticCurveTo(ss*72,yy-62,ss*63,yy-21);ctx.quadraticCurveTo(ss*23,yy+6,0,yy);ctx.stroke()}ctx.restore()}
function drawing(ctx,x,y,s=1,ink='rgba(47,80,125,.68)'){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.strokeStyle=ink;ctx.lineWidth=3;path(ctx,[[0,30],[36,-12],[130,19],[167,-17],[145,56],[71,75],[0,30]],true);ctx.stroke();path(ctx,[[36,-12],[71,75],[130,19],[145,56],[0,30]]);ctx.stroke();circle(ctx,220,25,20,ink,2);for(let i=0;i<8;i++){let a=i*TAU/8;line(ctx,220+26*Math.cos(a),25+26*Math.sin(a),220+34*Math.cos(a),25+34*Math.sin(a),ink,2)}ctx.restore()}
function engineering(ctx,ink='rgba(60,112,161,.65)'){ctx.strokeStyle=ink;ctx.lineWidth=3;for(let [x,y,r] of [[735,280,156],[250,748,145]]){for(let a of [r,r*.79,r*.36,r*.18])circle(ctx,x,y,a,ink,3);for(let j=0;j<8;j++){let a=j*TAU/8;line(ctx,x+r*.36*Math.cos(a),y+r*.36*Math.sin(a),x+r*.79*Math.cos(a),y+r*.79*Math.sin(a),ink,3)}line(ctx,x-r*1.2,y,x+r*1.2,y,'rgba(60,112,161,.32)',1);line(ctx,x,y-r*1.2,x,y+r*1.2,'rgba(60,112,161,.32)',1)}
 ctx.strokeRect(72,130,275,277);ctx.strokeRect(95,165,228,207);ctx.strokeRect(180,72,65,402);for(let i=0;i<4;i++){let x=90+i*65;line(ctx,x,130,x,407,ink,1)}
 ctx.font='22px monospace';ctx.fillStyle=ink;ctx.fillText('Ø 144  /  A–03',520,502);ctx.fillText('R 65',130,960);ctx.fillText('ДЕТАЛЬ 07   М 1:5',495,880);
 for(let j=0;j<3;j++){let x=510+j*125;line(ctx,x,600,x,824,ink,1);line(ctx,x,600,x+105,600,ink,2);line(ctx,x,824,x+105,824,ink,2);}
}
function airship(ctx,x,y,s=1,old=false){ctx.save();ctx.translate(x,y);ctx.scale(s,s);let ink=old?'rgba(88,102,112,.52)':'rgba(104,94,74,.48)';ctx.fillStyle=ink;ctx.beginPath();ctx.ellipse(0,0,136,45,-.12,0,TAU);ctx.fill();for(let j=0;j<4;j++)ellipse(ctx,0,j*12-18,126,13,-.12,'rgba(239,228,197,.40)',true,2);ctx.fillRect(-29,35,68,14);path(ctx,[[-120,8],[-158,-6],[-144,28]],true);ctx.fill();ctx.restore()}
function printDesign(ctx,kind,r){if(kind==='math-notebook'){metaMathNotebook(ctx,r);return;}const ink='rgba(55,83,127,.60)';if(kind==='grid'||kind==='ruled'||kind==='blueprint'){
 let cell=kind==='grid'?64:kind==='blueprint'?76:76;
 for(let y=0;y<SIZE;y+=cell)line(ctx,0,y,SIZE,y,'rgba(89,144,182,.38)',2);
 if(kind!=='ruled')for(let x=0;x<SIZE;x+=cell)line(ctx,x,0,x,SIZE,'rgba(90,142,178,.38)',2);
 if(kind!=='blueprint')line(ctx,103,0,103,SIZE,'rgba(186,106,116,.5)',3);
}
switch(kind){
 case 'grid': handwriting(ctx,r,12,170);drawing(ctx,165,75,.66);botanical(ctx,840,280,r);drawing(ctx,690,929,.65);break;
 case 'ruled': handwriting(ctx,r,13,94);botanical(ctx,850,790,r);break;
 case 'letter': handwriting(ctx,r,11,210);botanical(ctx,140,128,r);ctx.fillStyle='rgba(184,122,115,.28)';ctx.fillRect(795,44,134,110);ctx.strokeStyle='rgba(174,117,111,.52)';ctx.lineWidth=3;ctx.strokeRect(805,54,114,90);ellipse(ctx,861,100,26,34,0,'rgba(239,222,198,.72)',true,3);for(let j=0;j<4;j++){ctx.strokeStyle='rgba(87,94,112,.45)';ctx.beginPath();ctx.moveTo(594,70+j*18);for(let i=0;i<4;i++)ctx.quadraticCurveTo(620+i*49,49+j*18,643+i*49,70+j*18);ctx.stroke()}break;
 case 'news': {ctx.fillStyle='rgba(85,84,72,.62)';ctx.font='bold 53px Georgia';ctx.textAlign='center';ctx.fillText('ВЕЧЕРНЯЯ  ХРОНИКА',SIZE/2,97);ctx.font='18px Georgia';ctx.fillText('ЛИСТОК СЕВЕРНОГО ГОРОДА • № 14',SIZE/2,131);ctx.textAlign='left';line(ctx,30,147,994,147,'rgba(83,78,66,.43)',3);const text=['Вечером на берегу видели свет. Город','снова проснулся. На станции ожидали','старый поезд, над крышами шёл туман.','Сегодня вышел новый номер. Мастер','показал чертежи и бумажные модели.','На стенах сохранились прежние записи.'];ctx.font='16px Georgia';for(let col=0;col<3;col++){let x=22+col*338;for(let j=0;j<41;j++){if(col===1&&j>4&&j<14)continue;ctx.fillStyle='rgba(74,72,63,'+(.28+r()*.23)+')';ctx.fillText(text[(j+col)%text.length],x,180+j*20,311)}line(ctx,x+318,163,x+318,1010,'rgba(90,81,66,.20)',1)}airship(ctx,514,345,.78);break}
 case 'blueprint': engineering(ctx);break;
 case 'poster': {ctx.save();ctx.translate(512,535);for(let j=0;j<14;j++){ctx.beginPath();ctx.moveTo(0,0);let a=j*TAU/14;ctx.lineTo(Math.cos(a)*1150,Math.sin(a)*1150);ctx.lineTo(Math.cos(a+.24)*1150,Math.sin(a+.24)*1150);ctx.closePath();ctx.fillStyle=j%2?'rgba(166,194,195,.35)':'rgba(219,175,148,.39)';ctx.fill()}ctx.restore();ctx.fillStyle='rgba(191,119,104,.60)';ctx.font='bold 113px Georgia';ctx.textAlign='center';ctx.fillText('ПОЛЁТ',512,195);ctx.font='34px Georgia';ctx.fillText('ВОЗДУШНЫЙ  ФЕСТИВАЛЬ',512,252);airship(ctx,514,480,2.2,true);ctx.fillStyle='rgba(104,124,129,.44)';for(let j=0;j<12;j++){let x=j*91,h=60+r()*104;ctx.fillRect(x,930-h,62,h);for(let i=0;i<3;i++){// no transparency; windows drawn cream
 ctx.fillStyle='rgba(239,226,202,.65)';ctx.fillRect(x+15,940-h+i*23,13,15);ctx.fillStyle='rgba(104,124,129,.44)'}}ctx.textAlign='left';break;}
 case 'receipt': {ctx.fillStyle='rgba(76,81,76,.61)';ctx.font='bold 36px monospace';ctx.fillText('МАСТЕРСКАЯ № 07',185,105);ctx.font='25px monospace';ctx.fillText('-----------------------------',132,150);let items=['БУМАГА','КАРАНДАШ','ЧЕРНИЛА','НИТЬ','КЛЕЙ','ЛИСТ','ПЕРО','НАБОР'];for(let j=0;j<items.length;j++){ctx.fillText(items[j],150,214+j*62);ctx.fillText('........ '+(1+r()*8).toFixed(2),535,214+j*62)}ctx.fillText('-----------------------------',132,755);ctx.font='bold 29px monospace';ctx.fillText('ИТОГО                 26.40',150,815);for(let i=0;i<80;i++){let h=56+r()*8;ctx.fillRect(220+i*7,895,2+r()*3,h)}break}
 case 'ink': engineering(ctx,'rgba(85,98,116,.42)');botanical(ctx,136,145,r);drawing(ctx,690,563,.85);for(let j=0;j<35;j++){let x=105+(r()-.5)*160,y=163+(r()-.5)*170;ellipse(ctx,x,y,2+r()*12,1+r()*6,r()*TAU,'rgba(64,81,128,.27)')}for(let j=0;j<23;j++){ellipse(ctx,850+(r()-.5)*150,800+(r()-.5)*160,1+r()*8,1+r()*6,r()*TAU,'rgba(60,81,128,.3)')}break;
 case 'parchment': handwriting(ctx,r,9,160);botanical(ctx,175,740,r);circle(ctx,745,790,92,'rgba(113,91,67,.43)',3);for(let i=0;i<16;i++){let a=i*TAU/16;line(ctx,745+30*Math.cos(a),790+30*Math.sin(a),745+90*Math.cos(a),790+90*Math.sin(a),'rgba(113,91,67,.45)',2)}break;
 case 'wrap': for(let j=0;j<3;j++){ctx.font='bold 46px monospace';ctx.fillStyle='rgba(103,93,76,.15)';ctx.save();ctx.translate(145+j*330,160+j*250);ctx.rotate(-.23);ctx.fillText('07 · ЛИСТ',0,0);ctx.restore()}break;
 case 'origami': for(let j=0;j<5;j++){let x=j*256;line(ctx,x,0,x,SIZE,'rgba(166,150,127,.28)',2);line(ctx,0,x,SIZE,x,'rgba(166,150,127,.28)',2)}for(let x=0;x<SIZE;x+=256)for(let y=0;y<SIZE;y+=256){line(ctx,x,y,x+256,y+256,'rgba(160,143,121,.28)',2);line(ctx,x+256,y,x,y+256,'rgba(160,143,121,.28)',2)}break;
 }
}
function weather(ctx,bump,kind,r){const N=10,sz=SIZE/N,ps=[];for(let y=0;y<=N;y++)for(let x=0;x<=N;x++)ps.push([x*sz+(x===0||x===N?0:(r()-.5)*sz*.72),y*sz+(y===0||y===N?0:(r()-.5)*sz*.72)]);
 const crumple=kind==='photo-notebook'?.11:kind==='math-notebook'?.17:Math.max(.71,({coffee:1,wet:1,wrap:.8,origami:.72,receipt:.62,parchment:.55,poster:.44,letter:.47,news:.43,grid:.52,ruled:.47,blueprint:.48,ink:.48})[kind]||.55);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let a=y*(N+1)+x,b=a+1,c=a+N+1,d=c+1;for(let ids of ((x+y)%2?[[a,b,c],[b,d,c]]:[[a,b,d],[a,d,c]])){
 let q=ids.map(i=>ps[i]),v=(r()-.5)*.34*crumple;path(ctx,q,true);ctx.fillStyle=v<0?'rgba(92,79,62,'+(-v)+')':'rgba(255,255,252,'+v*1.5+')';ctx.fill();path(bump,q,true);let tone=Math.floor(128+(r()-.5)*75*crumple);bump.fillStyle='rgb('+[tone,tone,tone]+')';bump.fill();
 for(let j=0;j<3;j++){if(r()>.62*crumple)continue;let A=q[j],B=q[(j+1)%3],cc=(r()-.5)*12;let m=[(A[0]+B[0])*.5+cc,(A[1]+B[1])*.5-cc];path(ctx,[A,m,B]);ctx.strokeStyle='rgba(113,98,79,'+(.12+.20*r())*crumple+')';ctx.lineWidth=2+r()*2.2;ctx.stroke();path(ctx,[[A[0]+2,A[1]+2],[m[0]+2,m[1]+2],[B[0]+2,B[1]+2]]);ctx.strokeStyle='rgba(255,254,244,'+(.40+.38*r())*crumple+')';ctx.lineWidth=2+r()*2;ctx.stroke();path(bump,[A,m,B]);bump.strokeStyle='rgba(45,45,45,.52)';bump.lineWidth=2+r()*2;bump.stroke();path(bump,[[A[0]+3,A[1]+3],[m[0]+3,m[1]+3],[B[0]+3,B[1]+3]]);bump.strokeStyle='rgba(231,231,231,.7)';bump.lineWidth=3;bump.stroke();}
 }}
 for(let i=0;i<42;i++){let x=r()*SIZE,y=r()*SIZE,rad=22+r()*133;stain(ctx,x,y,rad,.045+r()*.14,kind==='wet'?'86,129,151':'133,96,55')}
 if(kind==='coffee'||kind==='wrap'||kind==='parchment'){let x=282+r()*425,y=170+r()*270,rx=99+r()*54;for(let j=0;j<6;j++){ctx.beginPath();ctx.ellipse(x+2*r(),y+2*r(),rx+(r()-.5)*8,rx*.85+(r()-.5)*7,.17,0,TAU);ctx.strokeStyle='rgba(151,112,57,'+(.060+r()*.112)+')';ctx.lineWidth=8+r()*8;ctx.stroke()}stain(ctx,x+rx*.55,y+rx*.69,37,.15);}
 if(kind==='wet'){for(let i=0;i<13;i++){stain(ctx,r()*SIZE,r()*SIZE,100+r()*185,.06+r()*.12,'102,148,168')}}
 for(let i=0;i<105;i++){let x=r()*SIZE,y=r()*SIZE,rad=2+r()*10;stain(ctx,x,y,rad,.07+r()*.12,'139,112,77');}
 for(let i=0;i<18;i++){let x=r()*SIZE,y=r()*SIZE;ctx.save();ctx.globalAlpha=.14+r()*.10;ctx.fillStyle='#fff9ec';path(ctx,[[x,y],[x+5+r()*21,y-2],[x+8+r()*19,y+8+r()*13],[x-4,y+5]],true);ctx.fill();ctx.restore()}
 // very fine paper fibers and worn pinpricks
 for(let i=0;i<5200;i++){let x=r()*SIZE,y=r()*SIZE;line(ctx,x,y,x+1+r()*8,y+(r()-.5)*3,r()<.56?'rgba(110,95,72,.07)':'rgba(255,255,250,.20)',.3+r()*.55)}
 for(let i=0;i<190;i++){let x=r()*SIZE,y=r()*SIZE;ellipse(ctx,x,y,.45+r()*2,.4+r()*1.4,r()*TAU,'rgba(117,104,82,.10)')}
}
const cache=new Map();
export function stockMaterial(index,seed=1){let stock=stocks[index],key=index+':'+(seed%17);if(cache.has(key)){const old=cache.get(key);cache.delete(key);cache.set(key,old);return old;}const r=rng((seed%17+1)*3127+index*10721);let c=document.createElement('canvas'),b=document.createElement('canvas');c.width=c.height=b.width=b.height=SIZE;let ctx=c.getContext('2d'),bc=b.getContext('2d'),base=colorToRgb(stock.paper),im=ctx.createImageData(SIZE,SIZE);
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){let i=(y*SIZE+x)*4,v=(r()-.5)*9+Math.sin(x*.037+y*.045)*.85+Math.sin(x*.006+Math.cos(y*.008)*2)*2;im.data[i]=clamp(base[0]+v,0,255);im.data[i+1]=clamp(base[1]+v,0,255);im.data[i+2]=clamp(base[2]+v,0,255);im.data[i+3]=255}ctx.putImageData(im,0,0);bc.fillStyle='#808080';bc.fillRect(0,0,SIZE,SIZE);
 const isPhoto=stock.type==='photo-notebook'&&photoNotebookCanvas(ctx,seed);const isRef=stock.reference&&referenceStockCanvas(stock,ctx,bc,SIZE,seed);
 if(stock.clay)clayStock(ctx,bc,SIZE,r);
 else if(isRef){metaPaperScars(ctx,bc,r);}
 else{if(!isPhoto)printDesign(ctx,stock.type==='photo-notebook'?'math-notebook':stock.type,r);weather(ctx,bc,stock.type,r);metaPaperScars(ctx,bc,r);if(!isPhoto){const marked=ctx.getImageData(0,0,SIZE,SIZE);amplifyPaperMarks(im.data,marked.data,1.5);ctx.putImageData(marked,0,0);}}
 const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.anisotropy=8;
 // Height-derived tangent-space normal: kept by GLTF export (bumpMap is not portable glTF).
 let nc=document.createElement('canvas');nc.width=nc.height=SIZE;let nctx=nc.getContext('2d'),src=bc.getImageData(0,0,SIZE,SIZE).data,ni=nctx.createImageData(SIZE,SIZE),d=ni.data;
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){let i=(y*SIZE+x)*4,dx=(src[(y*SIZE+(x+1)%SIZE)*4]-src[(y*SIZE+(x+SIZE-1)%SIZE)*4])/255*2.6,dy=(src[(((y+1)%SIZE)*SIZE+x)*4]-src[(((y+SIZE-1)%SIZE)*SIZE+x)*4])/255*2.6,l=Math.hypot(dx,dy,1);d[i]=127.5-127.5*dx/l;d[i+1]=127.5+127.5*dy/l;d[i+2]=127.5+127.5/l;d[i+3]=255}
 nctx.putImageData(ni,0,0);const nm=new THREE.CanvasTexture(nc);nm.wrapS=nm.wrapT=THREE.RepeatWrapping;nm.anisotropy=4;nm.colorSpace=THREE.NoColorSpace;
 const material=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:!stock.clay,roughness:stock.clay?.86:.96,metalness:0,map:tx,normalMap:nm,normalScale:new THREE.Vector2(stock.clay?1.25:1.02,stock.clay?1.25:1.02),side:THREE.DoubleSide});material.name=stock.name;material.userData.clay=!!stock.clay;const result={material,canvas:c,bump:b,refs:0};
 cache.set(key,result);
 return result
}

function trimStocks(){while(cache.size>4){const found=[...cache].find(([,v])=>!v.refs);if(!found)break;const [key,v]=found;cache.delete(key);disposeWearMaterial(v.material);v.material.map?.dispose();v.material.normalMap?.dispose();v.material.dispose();}}
export function retainStock(index,seed){const stock=stockMaterial(index,seed);stock.refs++;trimStocks();return stock}
export function releaseStock(stock){if(stock){stock.refs=Math.max(0,stock.refs-1);trimStocks();}}
