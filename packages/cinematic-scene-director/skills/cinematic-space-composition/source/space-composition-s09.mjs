// S09 exact composition, camera-relative. Requires S08 orbital buffers + S09 cargo buffers.
export {buildOrbitalAssets} from "./space-composition.mjs";
export function createSpaceCompositionS09(getState){
return {
 // Coordinates are normalized to frame, depth is true perspective distance.
 // A diagonal megastructure, irregular fleet, free focal corridor, near edge framing.
 fleet:[ [.08,.67,74,.38,-.91,.24], [.37,.85,80,.40,-1.01,-.12], [.85,.79,86,.42,-.91,.29], [.38,.48,85,.27,-.83,.19], [.76,.39,90,.25,-1.13,.11], [-.16,.80,85,.24,-.78,.30] ],
 cargo:[ [.64,.29,31,.78,.37], [.72,.57,44,.57,.35], [.25,.52,55,.43,.38] ],
 pose(x,y,z,size,parallax=1){const {c,zoom,yaw,pitch,t}=getState();const a=c.width/Math.min(c.width,c.height),b=c.height/Math.min(c.width,c.height),d=z*zoom;const px=x+yaw*.10*parallax+Math.sin(t*.19)*.035*parallax,py=y-pitch*.09*parallax+Math.sin(t*.14+.8)*.022*parallax;return [px*d*a/2.15,py*d*b/2.15,50-d,size]},
 draw(){const {c,gl,t,scale,yaw,pitch,zoom,prog,vao,hullProgram,hullU,hullLevels,shipProgram,shipU,shipLevels,orbitalAssets,cargoProgram,cargoU,cargoLevels}=getState();const portrait=c.height>c.width;gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);const D=50;
 const prep=(p,u)=>{gl.useProgram(p);gl.uniform2f(u.res,c.width,c.height);gl.uniform1f(u.time,t);gl.uniform1f(u.dist,D);gl.uniform1f(u.quality,scale);gl.uniform1f(u.composed,1)};
 const set=(u,x,y,z,k,rx,ry,rz,par)=>{gl.uniform4fv(u.placement,this.pose(x,y,z,k,par));gl.uniform3f(u.attitude,rx,ry+yaw*.13,rz+pitch*.05)};
 const mesh=m=>{gl.bindVertexArray(m.va);gl.drawArrays(gl.TRIANGLES,0,m.n)};
 prep(hullProgram,hullU);
 // Fleet uses the original mesh and material. Rust tint differentiates its silhouettes.
 for(let i=0;i<this.fleet.length;i++){let [x,y,z,k,r,phase]=this.fleet[i];if(portrait){x=x*.83+.03;y=y*.72+.11;}gl.uniform3f(hullU.tint,.94,.73+i%2*.12,.67+i%3*.08);set(hullU,x+Math.sin(t*.09+i)*.025,y+Math.cos(t*.075+i)*.021,z,k,.3,.55+phase,r,.37);mesh(hullLevels[1]);}
 // S08 cargo convoy: shared course, three independent phase offsets, preserved old fleet above.
 prep(cargoProgram,cargoU);gl.uniform3f(cargoU.tint,1.,.93,.90);
 for(let i=0;i<this.cargo.length;i++){let [x,y,z,k,r]=this.cargo[i];if(portrait){x=x*.80+.04;y=y*.73+.07;k*=.90;}let phase=t*.15+i*1.5;set(cargoU,x+.032*Math.sin(phase),y+.025*Math.cos(phase*.8),z,k,.46,.43+.045*Math.sin(phase),r+.025*Math.sin(phase),.60);mesh(cargoLevels[i===0&&scale>.60?0:1]);}
 prep(hullProgram,hullU);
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
