import * as THREE from 'three';
import {atlasData,foldData} from './reference-data.js';
// Rectangles are interior portions of each source sheet, not an image of the entire collage.
export const referenceStocks=[
 ['Исписанная клетка','grid','#e9e6d9',[8,4,211,344]],
 ['Тетрадь в линейку','ruled','#f0eadb',[247,4,185,326]],
 ['Чертёж карандашом','blueprint','#e9e5da',[495,15,221,329]],
 ['Формулы','math-notebook','#eee9dc',[751,7,226,341]],
 ['Детская акварель','watercolor','#f1e8d7',[1006,19,205,321]],
 ['Детская гуашь','gouache','#f0e8d4',[1249,7,189,335]],
 ['Иероглифы и чернила','ink','#eee5d5',[8,376,210,318]],
 ['Мятая белая, кофе','coffee','#eee9dc',[245,385,159,301]],
 ['Старая газета','news','#e9dec5',[421,379,309,320]],
 ['Рукописное письмо','letter','#eee1c7',[751,379,211,309]],
 ['Грязная белая упаковка','wrap','#ede7da',[1000,389,217,303]],
 ['Светлый ветхий пергамент','parchment','#efe1c6',[1254,399,180,287]],
 ['Синий инженерный чертёж','blueprint','#e5e9e6',[0,741,208,333]],
 ['Выцветшая афиша','poster','#f0e4cd',[261,740,183,333]],
 ['Письмо с разводами воды','wet','#e8dfcc',[483,739,217,318]],
 ['Рисунки ручкой и кляксы','ink','#ede4d3',[737,736,210,337]],
 ['Выцветший кассовый чек','receipt','#eee7d8',[1004,735,190,329]],
 ['Белая бумага · ветхие сгибы','origami','#f1ede4',null],
].map(([name,type,paper,rect])=>({name,type,paper,rect,reference:true}));
let atlas=null,fold=null,foldTexture=null;
function load(url){return new Promise(resolve=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>resolve(null);i.src=url})}
export async function preparePaperReferences(){[atlas,fold]=await Promise.all([load(atlasData),load(foldData)]);if(fold){const t=new THREE.Texture(fold);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;foldTexture=t;}return !!(atlas&&fold)}
export const referenceReady=()=>!!(atlas&&fold);
export const creasePhoto=()=>foldTexture;
export function referenceStockCanvas(stock,ctx,height,size,seed){
 const img=stock.rect?atlas:fold;if(!img)return false;
 const rect=stock.rect??[0,12,img.width,img.height-12];
 const [x,y,w,h]=rect;
 // An almost-square crop preserves marks; use a large vertical region and slight stretch instead of mirrored writing.
 const hh=Math.min(h,w*1.48),yy=y+Math.max(0,(h-hh)*(.18+(Math.abs(seed)%7)*.10));
 ctx.drawImage(img,x,yy,w,hh,0,0,size,size);
 // Elevate visible marks by 50% relative to the local paper white (not global exposure).
 const im=ctx.getImageData(0,0,size,size),d=im.data,bin=new Uint32Array(256);
 for(let i=0;i<d.length;i+=16)bin[Math.round(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])]++;
 let n=0,white=234;for(let j=255;j>=0;j--){n+=bin[j];if(n>=d.length/16*.24){white=j;break}}
 white=Math.max(215,white);
 for(let i=0;i<d.length;i+=4){const l=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2],mark=Math.max(0,white-l),gain=1+.50*Math.min(1,mark/18);const target=Math.max(stock.type==='poster'?75:52,white-mark*gain),add=(target-l)*.75;for(let c=0;c<3;c++)d[i+c]=Math.max(0,Math.min(255,d[i+c]+add));}
 ctx.putImageData(im,0,0);
 // Real folded-paper height cues, separate from ink. Do not emboss handwriting.
 if(fold){height.save();height.globalAlpha=.48;height.filter='grayscale(1) blur(1.3px)';height.drawImage(fold,0,8,fold.width,fold.height-8,0,0,size,size);height.restore()}
 return true
}
