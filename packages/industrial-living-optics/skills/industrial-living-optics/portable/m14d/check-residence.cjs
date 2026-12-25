const assert=require('assert'),{m14dPartition,m14dHouse,m14dGrille}=require('./residence-plan.js');
let checks=0,win=0,door=0,tiles=0,grilles=0,segments=0,minGap=1e6,maxAreaErr=0;
function ok(v){assert(v);checks++;}
for(let k=0;k<7;k++){
 let p=m14dHouse(5.5+.5*Math.sin(k*4),4.3,3.5+(k%3)*.6,k);ok(p.windowCount===15);win+=p.windowCount;door+=p.doorCount;
 for(let f of p.faces){tiles+=f.tiles.length;maxAreaErr=Math.max(maxAreaErr,Math.abs(f.solid+f.removed-f.span*f.height));
  for(let a of f.tiles){ok(a.u0>=-f.span/2-1e-8&&a.u1<=f.span/2+1e-8&&a.y0>=0&&a.y1<=p.h);ok(a.u0<a.u1&&a.y0<a.y1);
   for(let b of f.holes){ok(Math.min(a.u1,b.u1)-Math.max(a.u0,b.u0)<=1e-7||Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)<=1e-7);}
  }
  for(let i=0;i<f.tiles.length;i++)for(let j=0;j<i;j++){let a=f.tiles[i],b=f.tiles[j];ok(Math.min(a.u1,b.u1)-Math.max(a.u0,b.u0)<=1e-7||Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)<=1e-7)}
  for(let a of f.holes)for(let b of f.holes){if(a===b)continue;let gap=Math.max(a.u0-b.u1,b.u0-a.u1,a.y0-b.y1,b.y0-a.y1);ok(gap>=0);minGap=Math.min(minGap,gap)}
  for(let w of f.windows){let hole=f.holes.find(a=>a.kind==='window'&&Math.abs((a.u0+a.u1)/2-w.u)<1e-8&&Math.abs((a.y0+a.y1)/2-w.y)<1e-8);ok(hole);for(let style=0;style<5;style++)for(let state=0;state<6;state++){let g=m14dGrille(w.w,w.h,w.key,w.row,w.j,style,state);if(g.length)grilles++;segments+=g.length;for(let s of g)for(let v of [s.a,s.b])ok(Math.abs(v[0])+s.r<w.w*.5&&Math.abs(v[1])+s.r<w.h*.5&&v[2]+s.r<.13);}}
 }
}
for(let bad of [()=>m14dHouse(NaN,4.3,3.5,0),()=>m14dHouse(5,4.3,3.5,7),()=>m14dPartition(5,3,[{u0:-1,u1:1,y0:1,y1:2},{u0:0,u1:2,y0:1.5,y1:2.2}]),()=>m14dPartition(5,3,[{u0:-4,u1:1,y0:1,y1:2}]),()=>m14dGrille(.3,.8,0,0,0,0,1)]){assert.throws(bad);checks++;}
console.log(JSON.stringify({checks,negative:5,win,door,tiles,grillesAcrossStyleMatrix:grilles,segmentsAcrossStyleMatrix:segments,minGap,maxAreaErr}));
