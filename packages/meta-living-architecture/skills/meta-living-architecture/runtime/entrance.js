/* META Living Architecture — shared geometry/clearance contract for a level house. */
(function(root){'use strict';
function createEntrance({id,x,y,z,w,d,h,base=.38,wall=.16,doorWidth=1.12,doorHeight=1.78,radius=.28,actorHeight=1.55}){
 const nums=[x,y,z,w,d,h,base,wall,doorWidth,doorHeight,radius,actorHeight];
 if(typeof id!=='string'||!id||!nums.every(Number.isFinite)||wall<=0||base<=0||radius<=0||actorHeight<=0||doorWidth<=2*radius||doorHeight<=actorHeight||w<=doorWidth+2*wall||d<=2*wall||h<=base+doorHeight)throw Error('invalid entrance dimensions');
 const front=z+d/2,back=z-d/2,floor=y+base,top=y+h,side=(w-doorWidth)/2;
 const box=(name,cx,b,cz,width,height,depth)=>Object.freeze({id:id+':'+name,x:cx,y:b,z:cz,w:width,h:height,d:depth});
 const walls=[box('left',x-w/2+wall/2,floor,z,wall,h-base,d),box('right',x+w/2-wall/2,floor,z,wall,h-base,d),box('back',x,floor,back+wall/2,w-2*wall,h-base,wall),box('front-left',x-(doorWidth+side)/2,floor,front-wall/2,side,h-base,wall),box('front-right',x+(doorWidth+side)/2,floor,front-wall/2,side,h-base,wall),box('lintel',x,floor+doorHeight,front-wall/2,doorWidth,h-base-doorHeight,wall)];
 const platforms=[box('floor',x,y,z,w,base,d),box('upper-step',x,y,front+.14,doorWidth+.16,base*2/3,.28),box('lower-step',x,y,front+.42,doorWidth+.28,base/3,.28)];
 const leaf=box('open-door',x+doorWidth/2+.09,floor,front+.30,.09,doorHeight-.10,.55);
 const inside=(b,px,pz,pad=0)=>Math.abs(px-b.x)<=b.w/2+pad+1e-7&&Math.abs(pz-b.z)<=b.d/2+pad+1e-7;
 function support(px,pz,ground){if(![px,pz,ground].every(Number.isFinite))return null;let foot=ground;for(const p of platforms)if(inside(p,px,pz))foot=Math.max(foot,p.y+p.h);for(const b of [...walls,leaf])if(inside(b,px,pz,radius)&&foot+actorHeight>b.y+1e-6&&foot<b.y+b.h-1e-6)return null;return foot;}
 function reserved(px,pz){return inside(platforms[0],px,pz,radius)||platforms.slice(1).some(p=>inside(p,px,pz,radius));}
 const route=Object.freeze([[x,front+.8],[x,z],[x,front+.8]].map(p=>Object.freeze(p)));
 return Object.freeze({id,x,y,z,w,d,h,floor,front,doorWidth,doorHeight,walls:Object.freeze(walls),leaf,platforms:Object.freeze(platforms),support,reserved,route});
}
root.MetaArchitectureEntrance=Object.freeze({createEntrance});})(globalThis);
