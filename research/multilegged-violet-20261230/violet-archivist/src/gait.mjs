import {footPath, solveIK, attackFoot} from './gait-reference.mjs';
export const cfg={4:{rows:[.27,-.27],width:.205,feet:[.247,.252],height:.52,phases:[[0,.5],[.75,.25]],duty:.79,bodyLen:1.5,head:1.22},6:{rows:[.40,0,-.40],width:.215,feet:[.257,.28,.26],height:.527,phases:[[0,.5],[.5,0],[0,.5]],duty:.68,bodyLen:2.2,head:1.45}};
export const rest={armPlus:[[.205,.245,.005],[.23,.105,.03],[.24,-.075,.04]],armMinus:[[-.176,.245,.01],[-.188,.074,-.025],[-.22,-.086,.025]],legPlus:[[.065,-.24,.02],[.067,-.36,.015],[.06,-.46,.022]],legMinus:[[-.085,-.24,-.01],[-.096,-.36,-.012],[-.09,-.46,.02]]};
export const sourceLeg=(row,side)=>row===0?(side>0?'armPlus':'armMinus'):(side>0?'legPlus':'legMinus');
export const scaleFor=(row,key)=>row===0?[1.27,key==="armMinus"?1.36:1.47,1.3]:[1.25,2.5,1.45];
export const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
export const jumpTiming={duration:1.60,liftOff:.32,land:.78,height:.24,travel:.38};
export function jumpState(cycle){
 const c=jumpTiming,q=((cycle%1)+1)%1,flight=q>c.liftOff+1e-9&&q<c.land-1e-9,u=q<=c.liftOff+1e-9?0:q>=c.land-1e-9?1:Math.max(0,Math.min(1,(q-c.liftOff)/(c.land-c.liftOff))),s=Math.sin(Math.PI*u);
 let compress=0;
 if(q<c.liftOff)compress=.066*Math.sin(Math.PI*q/c.liftOff)**2;
 else if(q>=c.land){let k=(q-c.land)/(1-c.land);compress=.074*Math.sin(Math.PI*k)*Math.exp(-.45*k);}
 const rise=flight?4*c.height*u*(1-u):0,rootZ=Math.floor(cycle)*c.travel+c.travel*u;
 return {q,flight,u,s,rise,compress,rootZ,phase:q<=c.liftOff+1e-9?'launch':flight?'airborne':'land'};
}
export function clipAction(count,action,t,sole={}){
 const p=cfg[count],run=action==='run',attack=action==='attack',idle=action==='idle',jump=action==='jump',cycle=t/(jump?jumpTiming.duration:attack?1.46:run?.76:1.48),q=((cycle%1)+1)%1,stride=run?.19:action==='walk'?.14:0,duty=run?.65:p.duty,lift=run?.086:.054;
 const smooth=(a,b,x)=>{let z=Math.max(0,Math.min(1,(x-a)/(b-a)));return z*z*(3-2*z)}, thrust=attack?smooth(.16,.43,q)*(1-smooth(.57,.90,q)):0;
 const j=jump?jumpState(cycle):null,rootZ=jump?j.rootZ:cycle*stride;
 const body={y:p.height+(jump?j.rise-j.compress:idle?.008*Math.sin(q*Math.PI*2):attack?-.018*thrust:.010*Math.sin(q*Math.PI*4)),z:attack?.048*thrust:0};
 let legs=[];
 for(let row=0;row<p.rows.length;row++)for(let s=0;s<2;s++){
  let side=s?1:-1,key=sourceLeg(row,side),sc=scaleFor(row,key),rs=rest[key].map(v=>v.map((x,i)=>x*sc[i])),soleY=sole[key]??(row===0?.13:.10),path=jump?{z:j.flight?j.s*(row===0?.046:row===p.rows.length-1?-.046:(s?.018:-.018)):0,y:j.rise+(j.flight?j.s*(row===0?.032:row===p.rows.length-1?.063:.049):0),stance:!j.flight}:idle?{z:0,y:0,stance:true}:attack?attackFoot(cycle,row,s,count):footPath(cycle,p.phases[row][s],duty,stride,lift);
  let hip=[side*p.width,body.y,p.rows[row]+body.z],ankle=[side*(p.feet[row]+(path.x||0)),soleY+path.y,p.rows[row]+path.z+(row===0?.022:-.020)],a=distance(rs[0],rs[1]),b=distance(rs[1],rs[2]),pole=[side*.10,.08,row===0?.98:row===p.rows.length-1?-.98:(side*.1+.90)],knee=solveIK(hip,ankle,a,b,pole);
  legs.push({row,s,side,key,rs,sc,hip,knee,ankle,l1:a,l2:b,stance:path.stance,sole:ankle[1]-soleY,rootZ});
 }
 return {body,legs,cycle,rootZ,jump:j};
}
