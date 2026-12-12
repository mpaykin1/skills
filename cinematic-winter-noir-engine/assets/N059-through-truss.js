// N059 — through-truss superstructure, attached to the existing N058 deck.
function buildNoirTruss(roadCenter,bridgeDeckY){
 const rows=[];const bays=8,a=29,b=60,side=3.96;
 const pos=(z,u,y)=>[roadCenter(z)+u,bridgeDeckY(z)+y,z];
 const beam=(a,b,w,h,kind=0)=>{const d=b.map((v,i)=>v-a[i]),L=Math.hypot(...d);if(L<1e-5)return;const z=d.map(v=>v/L);const ref=Math.abs(z[1])>.95?[1,0,0]:[0,1,0];const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const x=cross(ref,z),n=Math.hypot(...x);for(let i=0;i<3;i++)x[i]/=n;const y=cross(z,x);rows.push({kind,data:[...x.map(v=>v*w),...y.map(v=>v*h),...z.map(v=>v*L),...a]});};
 const zs=Array.from({length:bays+1},(_,i)=>a+(b-a)*i/bays);
 const top=i=>i===0||i===bays?1.02:5.05;
 for(const sign of [-1,1]){const u=sign*side;
  for(let i=0;i<bays;i++){const z=zs[i],zz=zs[i+1];const lo=pos(z,u,.34),lo2=pos(zz,u,.34),hi=pos(z,u,top(i)),hi2=pos(zz,u,top(i+1));
   beam(lo,lo2,.27,.34);beam(hi,hi2,.23,.30);
   if(i>0&&i<bays-1)beam(i%2?lo:hi,i%2?hi2:lo2,.17,.22);
   if(i>0)beam(lo,hi,.19,.23);
   // Gusset plates at structural nodes; non-identical dimensions by position.
   beam(pos(z,u,.19),pos(z,u,.63),.37,.33,1);
   if(i>0)beam(pos(z,u,top(i)-.24),pos(z,u,top(i)+.11),.31,.31,1);
   // Lower diagonal lattice, snow is restricted to outward top ledges.
   beam(pos(z,u,.58),pos(zz,u,.94),.055,.075,1);
  }
 }
 for(let i=1;i<bays;i++){let z=zs[i];beam(pos(z,-side,5.05),pos(z,side,5.05),.24,.32);if(i<bays-1){let zz=zs[i+1];beam(pos(z,-side,5.14),pos(zz,side,5.14),.09,.12,1);beam(pos(z,side,5.14),pos(zz,-side,5.14),.09,.12,1);}}
 return rows;
}
function makeNoirTrussVAOs(gl,rows){
 // Unit profile consists of web and two flanges, not a solid box. Local Z spans 0..1.
 const chunks=[];
 function solid(x0,y0,x1,y1){const v=[[x0,y0,0],[x1,y0,0],[x1,y1,0],[x0,y1,0],[x0,y0,1],[x1,y0,1],[x1,y1,1],[x0,y1,1]];const fs=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]];const ns=[[0,0,-1],[0,0,1],[-1,0,0],[1,0,0],[0,-1,0],[0,1,0]];const out=[];fs.forEach((f,i)=>{for(const j of [0,1,2,0,2,3])out.push(...v[f[j]],...ns[i],89)});return out;}
 for(let kind=0;kind<2;kind++){const geometry=kind===0?[...solid(-.5,-.5,.5,-.31),...solid(-.13,-.31,.13,.31),...solid(-.5,.31,.5,.5)]:solid(-.5,-.5,.5,.5);const data=rows.filter(r=>r.kind===kind).flatMap(r=>r.data);const vao=gl.createVertexArray();gl.bindVertexArray(vao);const mesh=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(geometry),gl.STATIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?1:3,gl.FLOAT,false,28,[0,12,24][i]);}const ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);for(let i=0;i<4;i++){gl.enableVertexAttribArray(3+i);gl.vertexAttribPointer(3+i,3,gl.FLOAT,false,48,i*12);gl.vertexAttribDivisor(3+i,1);}chunks.push({vao,vertices:geometry.length/7,instances:data.length/12});}gl.bindVertexArray(null);return chunks;
}
