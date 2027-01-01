import * as THREE from 'three';
const clamp=THREE.MathUtils.clamp;
function quantile(a,p){if(!a.length)return 0;let s=a.slice().sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.floor(p*(s.length-1)))]}
export async function analyzeSketch(file,family){
 const url=URL.createObjectURL(file);let img=new Image();try{await new Promise((ok,fail)=>{img.onload=ok;img.onerror=fail;img.src=url});const S=288,c=document.createElement('canvas');c.width=c.height=S;let ctx=c.getContext('2d',{willReadFrequently:true}),r=Math.min((S-12)/img.naturalWidth,(S-12)/img.naturalHeight),w=Math.round(img.naturalWidth*r),h=Math.round(img.naturalHeight*r),ox=Math.round((S-w)/2),oy=Math.round((S-h)/2);ctx.fillStyle='#faf9f5';ctx.fillRect(0,0,S,S);ctx.drawImage(img,ox,oy,w,h);
 let d=ctx.getImageData(0,0,S,S).data,gray=new Float32Array(S*S),border=[];for(let y=0;y<S;y++)for(let x=0;x<S;x++){let i=(y*S+x)*4,g=d[i]*.299+d[i+1]*.587+d[i+2]*.114;gray[y*S+x]=g;if(x<ox+5||y<oy+5||x>ox+w-5||y>oy+h-5)border.push(g)}
 const bg=quantile(border,.62),mask=new Uint8Array(S*S);for(let y=oy+1;y<oy+h-1;y++)for(let x=ox+1;x<ox+w-1;x++){let i=y*S+x,k=i*4,contrast=bg-gray[i],chroma=Math.max(d[k],d[k+1],d[k+2])-Math.min(d[k],d[k+1],d[k+2]);if(contrast>Math.max(18,bg*.12)||(contrast>7&&chroma>45))mask[i]=1}
 // close small breaks in drawn contour, then fill enclosed regions with a flood fill
 let dil=new Uint8Array(S*S);for(let y=1;y<S-1;y++)for(let x=1;x<S-1;x++){let i=y*S+x;dil[i]=mask[i]||mask[i-1]||mask[i+1]||mask[i-S]||mask[i+S]?1:0}
 let closed=new Uint8Array(S*S);for(let y=1;y<S-1;y++)for(let x=1;x<S-1;x++){let i=y*S+x;closed[i]=dil[i]&&dil[i-1]&&dil[i+1]&&dil[i-S]&&dil[i+S]?1:0}
 let outside=new Uint8Array(S*S),q=new Int32Array(S*S),a=0,b=1;q[0]=0;outside[0]=1;while(a<b){let i=q[a++],x=i%S,y=(i/S)|0;for(let j of [x>0?i-1:-1,x<S-1?i+1:-1,y>0?i-S:-1,y<S-1?i+S:-1])if(j>=0&&!outside[j]&&!closed[j]){outside[j]=1;q[b++]=j}}
 let rows=[],xs=[],ys=[];for(let y=2;y<S-2;y++){let rr=[];for(let x=2;x<S-2;x++){let i=y*S+x;if(closed[i]||!outside[i]){rr.push(x);xs.push(x);ys.push(y)}}rows.push(rr)}
 if(xs.length<150)throw Error('Силуэт не обнаружен. Нужен контрастный эскиз героя на светлом фоне.');
 let x0=quantile(xs,.012),x1=quantile(xs,.988),y0=quantile(ys,.012),y1=quantile(ys,.988),H=y1-y0,W=x1-x0;if(W<12||H<24)throw Error('Недостаточно читаемый силуэт.');
 function band(lo,hi){let widths=[];for(let y=Math.floor(y0+lo*H);y<Math.floor(y0+hi*H);y++){let r=rows[y-2]||[];if(r.length>2)widths.push(quantile(r,.96)-quantile(r,.04))}return quantile(widths,.70)||W*.4}
 let head=band(.03,.23),shoulders=band(.25,.43),torso=band(.43,.62),hips=band(.55,.69),lower=band(.73,.94);
 let minX=Math.max(1,Math.min(...xs)-3),maxX=Math.min(S-2,Math.max(...xs)+3),minY=Math.max(1,Math.min(...ys)-3),maxY=Math.min(S-2,Math.max(...ys)+3),vw=maxX-minX+1,vh=maxY-minY+1,vm=new Uint8Array(vw*vh);
 for(let y=0;y<vh;y++)for(let x=0;x<vw;x++){let i=(y+minY)*S+x+minX;vm[y*vw+x]=closed[i]||!outside[i]?1:0}
 let profile={volume:{mask:vm,width:vw,height:vh},image: c.toDataURL('image/png'),aspect:W/H,head:head/W,shoulder:shoulders/W,torso:torso/W,hip:hips/W,legWidth:lower/W,coverage:xs.length/(S*S),family};
 if(family===3){profile.width=clamp(W/H/.59,.72,1.38);profile.headScale=clamp(profile.head/.43,.72,1.40);profile.shoulderScale=clamp(profile.shoulder/.80,.76,1.34);profile.torsoScale=clamp(profile.torso/.66,.76,1.27);profile.legScale=clamp(1.07+(profile.hip-.65)*.25,.86,1.19);profile.armScale=clamp(1+(profile.shoulder-profile.torso)*.38,.88,1.20);}
 else{profile.width=clamp(W/H/(family===2?1.02:1.42),.75,1.38);profile.headScale=clamp(profile.head/(family===2?.29:.58),.75,1.35);profile.shoulderScale=clamp(profile.shoulder/.82,.82,1.28);profile.torsoScale=clamp(profile.torso/.78,.78,1.29);profile.legScale=clamp(1+(1-profile.legWidth)*.12,.86,1.16);profile.armScale=1;}
 return profile;
 }finally{URL.revokeObjectURL(url)}
}
export function applySketchFit(a,p){
 if(!p)return;
 const body=a.body,ls=p.legScale;
 // Length changes preserve hierarchy and update both the actual geometry and IK segment lengths.
 let delta=0;
 for(let l of a.legs){let old=l.L1+l.L2;l.L1*=ls;l.L2*=ls;let dd=(l.L1+l.L2)-old;delta+=dd/a.legs.length;l.hip.position.y+=dd;l.hip.position.x*=p.shoulderScale;l.hip.position.z*=a.type===3?1:p.width;l.lo.position.y=-l.L1;l.foot.position.y=-l.L2;
  for(let o of l.hip.children)if(o.isMesh){o.scale.z*=ls;o.scale.x*=p.torsoScale;o.scale.y*=p.torsoScale}
  for(let o of l.lo.children)if(o.isMesh){o.scale.z*=ls;o.scale.x*=p.torsoScale;o.scale.y*=p.torsoScale}
  l.restHip=l.hip.position.clone();
 }
 if(body){body.position.y+=delta;for(let o of body.children){if(o.isMesh){o.scale.x*=p.torsoScale*(a.type===3?1:p.width);if(a.type!==3)o.scale.z*=p.width;}else if(o.isGroup){o.position.x*=p.shoulderScale;o.position.z*=a.type===3?1:p.width;}}}
 if(a.head)a.head.scale.multiplyScalar(p.headScale);
 if(a.arms){for(let arm of a.arms){let factor=p.armScale;let lowerOffset=arm.lower.position.y;arm.lower.position.y*=factor;for(let o of arm.upper.children)if(o.isMesh)o.scale.z*=factor;
   for(let o of arm.lower.children){if(o.isMesh)o.scale.z*=factor;else if(o.isGroup&&o.name.startsWith('wrist'))o.position.y*=factor;}}
 }
 if(a.tail.length&&a.type!==3)a.tail[0].scale.setScalar(clamp(p.width,.83,1.24));
 if(a.wings.length)for(let w of a.wings){let sign=w.side;w.w.scale.x=sign*clamp(p.width,.88,1.24);}
 a.bodyRest=body?.position.clone();
}
