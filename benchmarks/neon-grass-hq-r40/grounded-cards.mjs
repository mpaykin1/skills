// Original source-neutral two extra card placement policy. Caller supplies actual ray queries.
export function groundedExtraCards(P,{random,height,trace}){
 if(!P||!Array.isArray(P.root)||P.root.length!==3||!P.root.every(Number.isFinite)||![P.width,P.height,P.angle,P.phase,P.color].every(Number.isFinite)||P.width<=0||P.height<=0||typeof random?.range!=='function'||typeof height!=='function'||typeof trace!=='function')throw Error('invalid grass source');
 let cards=[],attempts=0,rootSamples=0,maxRootGap=0,clearance=0;
 for(let j=0;j<2;j++){attempts++;const az=P.angle+Math.PI*(.25+.5*j)+random.range(-.095,.095),dx=Math.cos(az),dz=Math.sin(az),sx=-dz,sz=dx,offset=random.range(.055,.13)*(j?1:-1),x=P.root[0]+sx*offset,z=P.root[2]+sz*offset,w=P.width*random.range(.71,.90),B=P.height*random.range(.77,1.05),bend=random.range(.075,.15)*(j?1:-1),upper=[sx*bend,0,sz*bend];
 const ends=[];let ok=true;for(const t of [-1,1]){let X=x+dx*w*.5*t,Z=z+dz*w*.5*t,Y=height([X,P.root[1],Z]);if(!Number.isFinite(Y)){ok=false;break}ends.push([X,Y+.006,Z])}if(!ok)continue;
 for(let k=0;k<=4;k++){let t=k/4,p=ends[0].map((a,i)=>a+(ends[1][i]-a)*t),Y=height(p);rootSamples++;if(!Number.isFinite(Y)||Math.abs(p[1]-.006-Y)>.022){ok=false;break}maxRootGap=Math.max(maxRootGap,Math.abs(p[1]-.006-Y));const start=[p[0],p[1]+.012,p[2]],dir=[upper[0],B+.032,upper[2]],len=Math.hypot(...dir),hit=trace(start,dir.map(x=>x/len));clearance++;if(hit&&(!Number.isFinite(hit.distance)||hit.distance<len+.05)){ok=false;break}}
 if(ok)cards.push({ends,height:B,upper,phase:P.phase+random.range(.31,1.21),color:P.color*random.range(.88,1.10),angle:az,offset});
 }
 return {cards,attempts,rootSamples,maxRootGap,clearance};
}
