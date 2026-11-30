// Authoring-only Paper.js bridge: approved vector paths -> SVG + RGBA canvas -> Pixi.
// No tracing, auto-warp, physics ownership, or per-frame Paper renderer.
const finite=Number.isFinite;
const point=(p)=>Array.isArray(p)&&p.length===2&&p.every(finite);
const colour=(s)=>typeof s==='string'&&/^#[\da-f]{6}([\da-f]{2})?$/i.test(s);
export function validateVectorArt(art){
 if(!art||typeof art.sourceId!=='string'||!art.sourceId.trim()||art.approved!==true||!['environment','prop','new-vector-rig'].includes(art.kind))throw new Error('Approved vector source required; protected raster cels are excluded');
 if(![art.width,art.height].every(n=>Number.isInteger(n)&&n>0&&n<=4096)||art.width*art.height>16777216||!point(art.pivot))throw new Error('Invalid canvas or pivot');
 if(!Array.isArray(art.paths)||!art.paths.length||art.paths.length>2048)throw new Error('Invalid vector paths');
 for(const p of art.paths){
  if(!Array.isArray(p.commands)||p.commands.length<2||p.commands.length>4096||p.commands[0][0]!=='M')throw new Error('Invalid path');
  if(p.fill!=null&&!colour(p.fill)||p.stroke!=null&&!colour(p.stroke)||p.fill==null&&p.stroke==null)throw new Error('Use explicit approved hex colours');
  if(p.stroke!=null&&(!finite(p.strokeWidth)||p.strokeWidth<=0))throw new Error('Invalid stroke width');
  if(p.opacity!=null&&(!finite(p.opacity)||p.opacity<0||p.opacity>1))throw new Error('Invalid opacity');
  let closed=false;
  for(const [i,c] of p.commands.entries()){
   if(!Array.isArray(c)||closed)throw new Error('Malformed path command');
   const arity={M:2,L:2,C:6,Q:4,Z:0}[c[0]];
   if(arity===undefined||c.length!==arity+1||!c.slice(1).every(finite)||(c[0]==='M'&&i!==0))throw new Error('Unsupported path command');
   closed=c[0]==='Z';
  }
 }
 return art;
}
export async function bakeVectorArt(art){
 validateVectorArt(art);
 if(typeof document==='undefined')throw new Error('Browser canvas required');
 const {default:paper}=await import('paper');
 if(typeof paper?.PaperScope!=='function')throw new Error('PaperScope unavailable');
 const canvas=document.createElement('canvas');canvas.width=art.width;canvas.height=art.height;
 const scope=new paper.PaperScope();scope.setup(canvas);
 try{
  for(const spec of art.paths){
   const path=new scope.Path();
   for(const [cmd,...v] of spec.commands){
    const P=(i)=>new scope.Point(v[i],v[i+1]);
    switch(cmd){case 'M':path.moveTo(P(0));break;case 'L':path.lineTo(P(0));break;case 'C':path.cubicCurveTo(P(0),P(2),P(4));break;case 'Q':path.quadraticCurveTo(P(0),P(2));break;case 'Z':path.closed=true;break;}
   }
   if(spec.fill!=null)path.fillColor=new scope.Color(spec.fill);
   if(spec.stroke!=null){path.strokeColor=new scope.Color(spec.stroke);path.strokeWidth=spec.strokeWidth;path.strokeCap='round';path.strokeJoin='round';}
   path.opacity=spec.opacity??1;
  }
  scope.view.update();
  const svg=scope.project.exportSVG({asString:true,bounds:'view',precision:5});
  const rgba=document.createElement('canvas');rgba.width=art.width;rgba.height=art.height;
  const ctx=rgba.getContext('2d');if(!ctx)throw new Error('Canvas 2D unavailable');ctx.drawImage(canvas,0,0);
  return {sourceId:art.sourceId,kind:art.kind,canvas:rgba,svg,pivotX:art.pivot[0],pivotY:art.pivot[1]};
 }finally{scope.project.remove();}
}
export async function vectorPixiFrame(baked,{duration=1,angles}={}){
 if(!baked?.canvas||!finite(baked.pivotX)||!finite(baked.pivotY)||!finite(duration)||duration<=0)throw new Error('Invalid baked art');
 const {Texture}=await import('pixi.js');
 const texture=Texture.from(baked.canvas);
 return {texture,pivotX:baked.pivotX,pivotY:baked.pivotY,duration,angles,sourceId:baked.sourceId,dispose:()=>texture.destroy(true)};
}
// For a new vector rig only: use the actual body transform, not a competing IK position.
export function syncVectorBody(scene,node,snapshot,bodyId){
 const body=snapshot?.bodies?.[bodyId];if(!body)throw new Error('Missing Rapier body '+bodyId);
 scene.transform(node,body);
}
