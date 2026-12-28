import fs from "node:fs";
import crypto from "node:crypto";
import zlib from "node:zlib";
import RAPIER from "./vendor/rapier.mjs";
import JoltInit from "./vendor/jolt.mjs";
const args=process.argv.slice(2);
const fixture=args[0]??"fixture-floor.json.gz";
const sha=p=>crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const data=JSON.parse(zlib.gunzipSync(fs.readFileSync(fixture)).toString("utf8"));
if(data.sourceSha!=="e794a693200b2f0fa295f5a5b161894e48c3b674eb656ec52190b583f8db103b"||data.milledSha!=="7328d47b7dfa4f9120106449c04058ffa0891b92cfd06a2b47d3795e60c89186")throw Error("unexpected source fixture");
const mesh=data.mesh;
const vertices=[],indices=[];for(const o of mesh){const offset=vertices.length/3;vertices.push(...o.p.flat());indices.push(...o.ix.map(i=>i+offset))}
const verts=Float32Array.from(vertices), ix=Uint32Array.from(indices);
const oracle=(x,z)=>{let y=-Infinity; for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,ax=verts[a],az=verts[a+2],bx=verts[b],bz=verts[b+2],cx=verts[c],cz=verts[c+2];const d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(d)<1e-10)continue;const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d,w=1-u-v;if(Math.min(u,v,w)>=-1e-8)y=Math.max(y,u*verts[a+1]+v*verts[b+1]+w*verts[c+1])}return Number.isFinite(y)?y:null}
await RAPIER.init();const J=await JoltInit();
const r3=(x,y,z)=>({x,y,z}); const grav=r3(0,0,0);
const rWorld=new RAPIER.World(grav);rWorld.timestep=1/60;
rWorld.createCollider(RAPIER.ColliderDesc.trimesh(verts,ix));rWorld.step();
function jworld(){const pairs=new J.ObjectLayerPairFilterTable(2);pairs.EnableCollision(0,1);pairs.EnableCollision(1,1);const bp=new J.BroadPhaseLayerInterfaceTable(2,2);bp.MapObjectToBroadPhaseLayer(0,new J.BroadPhaseLayer(0));bp.MapObjectToBroadPhaseLayer(1,new J.BroadPhaseLayer(1));const f=new J.ObjectVsBroadPhaseLayerFilterTable(bp,2,pairs,2);const settings=new J.JoltSettings();settings.mObjectLayerPairFilter=pairs;settings.mBroadPhaseLayerInterface=bp;settings.mObjectVsBroadPhaseLayerFilter=f;settings.mMaxBodies=2048;settings.mMaxBodyPairs=4096;settings.mMaxContactConstraints=4096;const iface=new J.JoltInterface(settings);J.destroy(settings);const sys=iface.GetPhysicsSystem();sys.SetGravity(new J.Vec3(0,0,0));return{iface,sys,bi:sys.GetBodyInterface()}}
const jW=jworld();const list=new J.TriangleList();list.reserve(ix.length/3);for(let i=0;i<ix.length;i+=3){const p=[0,1,2].map(k=>new J.Vec3(...verts.slice(ix[i+k]*3,ix[i+k]*3+3)));const t=new J.Triangle(...p,0,0);list.push_back(t);J.destroy(t);for(const v of p)J.destroy(v)}
const ms=new J.MeshShapeSettings(list);const result=ms.Create();if(!result.IsValid())throw Error("mesh rejected");const shape=result.Get();
const bs=new J.BodyCreationSettings(shape,new J.RVec3(0,0,0),new J.Quat(0,0,0,1),J.EMotionType_Static,0);
jW.bi.CreateAndAddBody(bs,J.EActivation_DontActivate);J.destroy(bs);jW.sys.OptimizeBroadPhase();
const qs=new J.RayCastSettings();qs.SetBackFaceMode(J.EBackFaceMode_CollideWithBackFaces);const bpf=new J.BroadPhaseLayerFilter(), olf=new J.ObjectLayerFilter(),bodyf=new J.BodyFilter(),shf=new J.ShapeFilter(),col=new J.CastRayClosestHitCollisionCollector();
const points=[];for(let i=0;i<20;i++)for(let k=0;k<20;k++)points.push([-5.98+i*.618+0.019*Math.sin(i+k),-23.8+k*2.052+.022*Math.cos(i-2*k)]);
for(let i=0;i<25;i++)points.push([8+i*.19,0]);
const out=[];for(const [x,z] of points){const expect=oracle(x,z);const hit=rWorld.castRay(new RAPIER.Ray(r3(x,2,z),r3(0,-1,0)),5,true);const r=hit?2-hit.timeOfImpact:null;col.Reset();const origin=new J.RVec3(x,2,z),dir=new J.Vec3(0,-5,0),ray=new J.RRayCast(origin,dir);jW.sys.GetNarrowPhaseQuery().CastRay(ray,qs,col,bpf,olf,bodyf,shf);const j=col.HadHit()?2-5*col.mHit.mFraction:null;J.destroy(ray);J.destroy(origin);J.destroy(dir);out.push({x,z,expect,r,j})}
function score(key){const good=out.filter(o=>o.expect!==null&&o[key]!==null);const errors=good.map(o=>Math.abs(o.expect-o[key]));return {samples:out.length,matched:out.filter(o=>(o.expect===null)===(o[key]===null)).length,hitCount:good.length,missCount:out.filter(o=>(o.expect===null)!==(o[key]===null)).length,maxErrorM:Math.max(...errors),meanErrorM:errors.reduce((a,b)=>a+b,0)/errors.length}}
const trials=out.filter(o=>o.expect!==null&&o.expect>.02).filter((_,i)=>i%17===0).slice(0,12);
const rccd=[],jccd=[];const radius=.035;
for(const pt of trials)for(const enabled of [false,true]){
 const body=rWorld.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pt.x,pt.expect+1,pt.z).setLinvel(0,-180,0).setCcdEnabled(enabled));rWorld.createCollider(RAPIER.ColliderDesc.ball(radius),body);rWorld.step();const y=body.translation().y;rccd.push({x:pt.x,z:pt.z,enabled,ground:pt.expect,y,passed:y>=pt.expect});rWorld.removeRigidBody(body);
 const js=new J.BodyCreationSettings(new J.SphereShape(radius),new J.RVec3(pt.x,pt.expect+1,pt.z),new J.Quat(0,0,0,1),J.EMotionType_Dynamic,1);js.mMotionQuality=enabled?J.EMotionQuality_LinearCast:J.EMotionQuality_Discrete;js.mLinearVelocity=new J.Vec3(0,-180,0);js.mLinearDamping=0;js.mAllowSleeping=false;const id=jW.bi.CreateAndAddBody(js,J.EActivation_Activate);J.destroy(js);jW.iface.Step(1/60,1);const jy=jW.bi.GetPosition(id).GetY();jccd.push({x:pt.x,z:pt.z,enabled,ground:pt.expect,y:jy,passed:jy>=pt.expect});jW.bi.RemoveBody(id);jW.bi.DestroyBody(id);
}
const summary=arr=>[false,true].map(enabled=>{const a=arr.filter(o=>o.enabled===enabled);return {enabled,samples:a.length,passed:a.filter(o=>o.passed).length,tunnel:a.filter(o=>!o.passed).length,minBottomClearanceM:Math.min(...a.map(o=>o.y-radius-o.ground))}})
const fileSize=p=>{const b=fs.readFileSync(p);return {bytes:b.length,gzipBytes:zlib.gzipSync(b,{level:9}).length,sha256:sha(p)}};
const report={fixture:{sourceSha:data.sourceSha,milledSha:data.milledSha,packedSha:sha(fixture),actualObjects:mesh.length,vertices:verts.length/3,triangles:ix.length/3,replaced:data.replaced},ray:{rapier:score("r"),jolt:score("j"),rows:out},ccd:{rapier:summary(rccd),jolt:summary(jccd),trials:trials.length,rapierRows:rccd,joltRows:jccd,thresholdDescription:"sphere radius .035m; post-step center below initial surface counts tunneling; bottom penetration separately measured; does not establish exact surface clearance"},runtime:{rapier:fileSize("vendor/rapier.mjs"),jolt:fileSize("vendor/jolt.mjs")},scope:"Node actual WASM CPU test of exact A02 floor mesh and falling inspection probes. Not full world, FPS, GPU or Safari validation. Do not infer full static containment from ray parity."};
fs.writeFileSync("report.json",JSON.stringify(report,null,2));
if(report.ray.rapier.missCount||report.ray.jolt.missCount||report.ray.rapier.maxErrorM>5e-5||report.ray.jolt.maxErrorM>5e-5||trials.length!==12||report.ccd.rapier[1].tunnel||report.ccd.jolt[1].tunnel||report.ccd.jolt[0].tunnel!==12)throw Error("physical audit failed; do not publish a PASS");console.log(JSON.stringify({...report,ray:{rapier:report.ray.rapier,jolt:report.ray.jolt},ccd:{rapier:report.ccd.rapier,jolt:report.ccd.jolt,trials:report.ccd.trials}},null,2));
