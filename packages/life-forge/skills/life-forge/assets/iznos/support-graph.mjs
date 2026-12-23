// Quasi-static gravity load graph. Edges point from supported part to lower support.
export class SupportGraph {
 constructor({gravity=9.81}={}){this.gravity=gravity;this.nodes=new Map();this.edges=new Map();}
 addNode(id,{mass,height,body=null,fixed=false}){if(this.nodes.has(id)||!Number.isFinite(mass)||mass<0||!Number.isFinite(height))throw Error('Invalid node');this.nodes.set(id,{id,mass,height,body,fixed,released:false});}
 addSupport(id,upper,lower,{capacity,stiffness=1,onBreak=()=>{}}){const a=this.nodes.get(upper),b=this.nodes.get(lower);if(this.edges.has(id)||!a||!b||a.height<=b.height||!Number.isFinite(capacity)||capacity<=0||!Number.isFinite(stiffness)||stiffness<=0)throw Error('Invalid support');this.edges.set(id,{id,upper,lower,capacity,stiffness,onBreak});}
 solve({onRelease=()=>{}}={}){const order=[...this.nodes.values()].sort((a,b)=>b.height-a.height);const broken=[],released=[];let loads;
 for(let pass=0;pass<=this.edges.size+this.nodes.size+broken.length;pass++){
 const grounded=new Set();const outgoing=new Map();for(const e of this.edges.values()){if(!outgoing.has(e.upper))outgoing.set(e.upper,[]);outgoing.get(e.upper).push(e);}
 for(const n of [...order].reverse()){if(n.fixed||(!n.released&&(outgoing.get(n.id)||[]).some(e=>grounded.has(e.lower))))grounded.add(n.id);}
 for(const n of order){if(!grounded.has(n.id)&&!n.released){n.released=true;n.body?.wakeUp();released.push(n.id);onRelease(n);}}
 loads=new Map(order.map(n=>[n.id,n.released?0:n.mass*this.gravity]));const forces=new Map();
 for(const n of order){if(n.fixed||n.released)continue;const links=(outgoing.get(n.id)||[]).filter(e=>grounded.has(e.lower));const sum=links.reduce((s,e)=>s+e.stiffness,0);for(const e of links){const f=loads.get(n.id)*e.stiffness/sum;forces.set(e.id,f);loads.set(e.lower,loads.get(e.lower)+f);}}
 const failed=[...this.edges.values()].filter(e=>(forces.get(e.id)||0)>e.capacity).sort((a,b)=>forces.get(b.id)/b.capacity-forces.get(a.id)/a.capacity);if(!failed.length)return {broken,released,loads,forces};const e=failed[0];this.edges.delete(e.id);broken.push(e.id);e.onBreak(e,forces.get(e.id));
 }throw Error('Support graph did not converge');}
}
