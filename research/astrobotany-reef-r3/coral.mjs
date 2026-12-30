import { Rng } from './src/core/rng.js';
import { FORMS, STEMS, softOptions, heads } from './source-softree.mjs';
import { mix } from './src/core/math.js';
import { Brush } from './brush.mjs';
export const LEVELS=[{detail:1,count:1,side:1,tip:1},{detail:.55,count:.55,side:.75,tip:.80},{detail:.30,count:.25,side:.5,tip:.57}];
const paletteData=[{stem:[.36,.095,.14],disc:[.95,.27,.16],thread:[1,.67,.45],tip:[1,.45,.32],rim:[1,.84,.51],throat:[.95,.11,.20],glow:[1,.28,.07],glow2:[1,.64,.19]},{stem:[.08,.20,.29],disc:[.17,.65,.74],thread:[.56,.90,.87],tip:[.49,.93,.77],rim:[.95,.70,.98],throat:[.42,.21,.65],glow:[.06,.45,.65],glow2:[.38,.91,.77]}];
function palFor(k){let p=paletteData[k];const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));return {...p,stemAt:t=>lerp(p.stem,p.disc,t*.37),discAt:t=>lerp(p.disc,p.rim,t),nubAt:t=>lerp(p.stem,p.thread,.3+t*.5)}}
export function build(seed=17,variant=0,lod=0){
 if(!Number.isInteger(seed)||![0,1].includes(variant)||![0,1,2].includes(lod))throw Error('invalid seed/variant/LOD');
 let rng=new Rng('META-REEF:'+seed+'/'+variant),L=LEVELS[lod],height=1.15,plan=variant===0?'carnation':'fan',g={height,girth:.03,coverDensity:.8,tipCount:L.tip,tipSize:1};
 g.soft=softOptions(rng.fork('soft'),g,plan);
 let sk=FORMS.softtree(rng.fork('body'),g),pal=palFor(variant),m=new Brush();
 function context(r){return {g,height,detail:L.detail,pal,rng:r,lit:.62,water:true,genome:{tip:'blossom'},family:{headGap:.95,headSize:.05},once:(key,fn)=>key==='soft'?g.soft:fn(r.fork(key)),sides:n=>Math.max(3,Math.round(n*L.side)),count:n=>Math.max(1,Math.round(n*L.count)),k:(a,b)=>Math.max(2,Math.round(mix(b,a,L.detail))),mark:c=>c,ground:()=>1,fork:k=>context(r.fork(k))}}
 const ctx=context(rng.fork('dress'));STEMS.spicule(ctx,m,sk);let nheads=heads(ctx.fork('heads'),m,sk,{tip:'blossom',gap:.95});
 return {seed,variant,lod,plan,g,sk,m,nheads};
}
