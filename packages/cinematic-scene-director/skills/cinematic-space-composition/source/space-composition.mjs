// Extracted from S08; same layout, motion and draw order. Caller supplies the S08 render context.
export function buildOrbitalAssets(gl, vao){
 const V=[];const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function tri(a,b,c,m){let n=cross(sub(b,a),sub(c,a)),l=Math.hypot(...n)||1;n=n.map(v=>v/l);for(const p of [a,b,c])V.push(...p,...n,m)}
 function quad(a,b,c,d,m){tri(a,b,c,m);tri(a,c,d,m)}
 function sector(a,b,r0,r1,z0,z1,m){let p=(t,r,z)=>[Math.cos(t)*r,Math.sin(t)*r,z];let A=p(a,r0,z0),B=p(b,r0,z0),C=p(b,r1,z0),D=p(a,r1,z0),E=p(a,r0,z1),F=p(b,r0,z1),G=p(b,r1,z1),H=p(a,r1,z1);quad(A,D,C,B,m);quad(E,F,G,H,m);quad(A,B,F,E,0);quad(D,H,G,C,2);quad(A,E,H,D,0);quad(B,C,G,F,2);}
 function beam(a,b,r,m){let d=sub(b,a),l=Math.hypot(...d)||1;d=d.map(v=>v/l);let u=cross(d,Math.abs(d[2])>.9?[0,1,0]:[0,0,1]),k=Math.hypot(...u)||1;u=u.map(v=>v/k);let v=cross(d,u);let pt=(x,i)=>x.map((v0,j)=>v0+r*(u[j]*Math.cos(i*Math.PI/2)+v[j]*Math.sin(i*Math.PI/2)));for(let i=0;i<4;i++)quad(pt(a,i),pt(a,i+1),pt(b,i+1),pt(b,i),m)}
 const radial=(a,r,z)=>[r*Math.cos(a),r*Math.sin(a),z];
 // Broken annular docking structure: layered armor, structural voids, radials and trusses.
 for(let i=0;i<52;i++){let a=i*.052+.03,b=a+.049;sector(a,b,3.2,3.38,-.62,.48,2);sector(a,b,4.06,4.32,-.42,.51,1);if(i%8!==3&&i%8!==4){sector(a,b,3.44,4.02,-.42,-.21,0);sector(a+.006,b-.006,3.48,3.97,.28,.44,i%3?2:1)}if(i%3===0){beam(radial(a,3.30,-.48),radial(a,4.24,.48),.067,2);beam(radial(a,3.3,.42),radial(a+.12,4.18,-.35),.048,1)}if(i%5===0){sector(a,b,4.28,4.80+(i%4)*.12,-.2,.18,2);sector(a+.008,b-.009,3.1,3.22,.48,.53,4)} }
 for(let i=0;i<7;i++){let a=.16+i*.34;beam(radial(a,4.2,.12),radial(a+.06,5.25+(i%3)*.4,-.15),.095,0);beam(radial(a,4.2,-.45),radial(a+.06,5.25+(i%3)*.4,-.15),.055,2)}
 const upload=arr=>{let data=new Float32Array(arr),va=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);for(const [i,n,o] of [[0,3,0],[1,3,12],[2,1,24]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,o)}return {va,n:data.length/7}};
 let ring=upload(V);V.length=0;
 for(let j=0;j<8;j++){let a=j*.18,b=a+.155;sector(a,b,1.0,1.28,-.13,.11,j%2?1:2);if(j%2===0)beam(radial(a,1.1,.14),radial(a+.08,1.65,-.13),.035,0)}
 let shard=upload(V);gl.bindVertexArray(vao);return {ring,shard};
}

export function createSpaceComposition(getState){
return {
 // Coordinates are normalized to frame, depth is true perspective distance.
 // A diagonal megastructure, irregular fleet, free focal corridor, near edge framing.
 fleet:[ [.26,.57,39,.42,-.91,.24], [.55,.66,47,.58,-1.01,-.12], [.81,.53,35,.55,-.91,.29], [.38,.26,55,.26,-.83,.19], [.76,.12,60,.23,-1.13,.11], [-.06,.71,58,.22,-.78,.30] ],
 pose(x,y,z,size,parallax=1){const {c,zoom,yaw,pitch,t}=getState();const a=c.width/Math.min(c.width,c.height),b=c.height/Math.min(c.width,c.height),d=z*zoom;const px=x+yaw*.10*parallax+Math.sin(t*.19)*.035*parallax,py=y-pitch*.09*parallax+Math.sin(t*.14+.8)*.022*parallax;return [px*d*a/2.15,py*d*b/2.15,50-d,size]},
 draw(){const {c,gl,t,scale,yaw,pitch,zoom,prog,vao,hullProgram,hullU,hullLevels,shipProgram,shipU,shipLevels,orbitalAssets}=getState();const portrait=c.height>c.width;gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);const D=50;
 const prep=(p,u)=>{gl.useProgram(p);gl.uniform2f(u.res,c.width,c.height);gl.uniform1f(u.time,t);gl.uniform1f(u.dist,D);gl.uniform1f(u.quality,scale);gl.uniform1f(u.composed,1)};
 const set=(u,x,y,z,k,rx,ry,rz,par)=>{gl.uniform4fv(u.placement,this.pose(x,y,z,k,par));gl.uniform3f(u.attitude,rx,ry+yaw*.13,rz+pitch*.05)};
 const mesh=m=>{gl.bindVertexArray(m.va);gl.drawArrays(gl.TRIANGLES,0,m.n)};
 prep(hullProgram,hullU);
 // Fleet uses the original mesh and material. Rust tint differentiates its silhouettes.
 for(let i=0;i<this.fleet.length;i++){let [x,y,z,k,r,phase]=this.fleet[i];if(portrait){x=x*.83+.03;y=y*.72+.11;}gl.uniform3f(hullU.tint,.94,.73+i%2*.12,.67+i%3*.08);set(hullU,x+Math.sin(t*.09+i)*.025,y+Math.cos(t*.075+i)*.021,z,k,.3,.55+phase,r,.37);mesh(hullLevels[1]);}
 // Large capital ship: deliberately exits the frame to signal scale.
 gl.uniform3f(hullU.tint,.90,.98,1.06);set(hullU,portrait?-.72:-.70,portrait?.55:.57,18,portrait?.95:1.02,.56,.26,portrait?.94:.68,1.25);mesh(hullLevels[0]);
 // Irregular debris in three depth bands, each with independent slow rigid-body rotation.
 for(let i=0;i<22;i++){let a=i*2.399963,phase=t*(.08+i%5*.016)+a;let x=Math.sin(a)*(.42+(i%6)*.12)+.08,y=-.16+Math.cos(a*1.31)*.67;let z=12+(i%7)*5;let k=.10+(i%5)*.038;gl.uniform3f(hullU.tint,.80,.91,1.02);set(hullU,x+.055*Math.sin(phase),y+.055*Math.cos(phase*.7),z,k,phase*.3,phase*.37,a+phase*.12,1.3);mesh(orbitalAssets.shard)}
 // Foreground fractured ring: camera moves relative to the solid hull, not mesh deformation.
 gl.uniform3f(hullU.tint,.84,.94,1.06);set(hullU,portrait?.72:1.01,portrait?-.88:-1.26,12,portrait?.98:1.12,-.48,.24,-.18,1.65);mesh(orbitalAssets.ring);
 set(hullU,portrait?-.76:-.79,portrait?-1.21:-1.59,16,.92,.60,-.24,.19,1.3);mesh(orbitalAssets.ring);
 // Focal fighter: gentle banking on a continuous path with original animated nozzle exhaust.
 prep(shipProgram,shipU);gl.uniform1f(shipU.combined,1);let x=(portrait?.22:.19)+.15*Math.sin(t*.32),y=(portrait?-.12:-.09)-.10*Math.sin(t*.32+.7);set(shipU,x,y,16.8,portrait?.73:.89,.27+.13*Math.sin(t*.38),.95+.14*Math.cos(t*.32),-.55+.14*Math.sin(t*.32),.92);const l=shipLevels[0];mesh(l.mesh);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);mesh(l.exhaust);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.useProgram(prog);gl.bindVertexArray(vao);
 }
};
}
