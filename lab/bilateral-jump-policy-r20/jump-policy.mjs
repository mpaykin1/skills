// In source-model units: constant gravity during flight, supported compression
// and symmetric deceleration at landing. No claim that model units are SI.
export function makeJumpPolicy({depth:D,gravity:G,height:H,load:A,recover:R,bend:B,ankle:K}){
 if(![D,G,H,A,R,B,K].every(Number.isFinite)||[D,G,H,A,R].some(v=>v<=0)||B<0||K<0||6*D/(A*A)>G||6*D/(R*R)>G)throw Error('invalid contact or gravity');
 const V=Math.sqrt(2*G*H),P=2*D/V,F=2*V/G,T=A+P+F+P+R;
 const jumpPolicy=t=>{
 if(!Number.isFinite(t)||t<0||t>T)throw Error('jump time out of range');
 const S=x=>x*x*(3-2*x);
 let y,v,a,depth=0,angle=0,bend=0,air=0,stage;
 if(t<A){let u=t/A;depth=D*S(u);y=-depth;v=-D*6*u*(1-u)/A;a=-D*6*(1-2*u)/(A*A);bend=B*S(u);stage='load'}
 else if(t<A+P){let x=t-A,ap=V/P;y=-D+.5*ap*x*x;depth=Math.max(0,-y);v=ap*x;a=ap;bend=B*(depth/D);stage='push'}
 else if(t<A+P+F){let x=t-A-P,u=x/F;y=V*x-.5*G*x*x;air=Math.max(0,y);v=V-G*x;a=-G;angle=K*Math.sin(Math.PI*u)**2;bend=B*Math.sin(Math.PI*u)**2;stage='flight'}
 else if(t<A+P+F+P){let x=t-A-P-F,ap=V/P;y=-V*x+.5*ap*x*x;depth=Math.max(0,-y);v=-V+ap*x;a=ap;bend=B*depth/D;stage='land'}
 else {let u=Math.min(1,(t-A-P-F-P)/R);depth=D*(1-S(u));y=-depth;v=D*6*u*(1-u)/R;a=D*6*(1-2*u)/(R*R);bend=B*(1-S(u));stage='recover'}
 return {t,T,A,P,F,R,y,v,a,depth,air,angle,bend,stage,normalForcePerMass:stage==='flight'?0:a+G}
};
 return Object.freeze({sample:jumpPolicy,duration:T});
}
