from pathlib import Path
import hashlib
p=Path('upstream/src/stage.js');s=p.read_text()
assert hashlib.sha1(b'blob '+str(len(p.read_bytes())).encode()+b'\0'+p.read_bytes()).hexdigest()=='c70863ca25a65c61003dd258b1b979ee03e2e5f7'
def one(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b,1)
one('  renderer.autoClear = false','  renderer.autoClear = false\n  renderer.info.autoReset=false')
one('  function render(seconds, x = 0, y = 0, force = 0, zoom = 1, focus = false) {','  function render(seconds, x = 0, y = 0, force = 0, zoom = 1, focus = false) {\n    renderer.info.reset()')
one('  let width = 0,','''  // META isolated inspection adapter. Author's normal render path unchanged when inspect is null.
  let inspect = null, pickState = null
  const pickPixel = new Uint8Array(4), pickColor = new T.Color(), pickScissor = new T.Vector4()
  let width = 0,''')
one('  function choose(k) {','''  function choose(k) {
    if(pickState){ for(const row of pickState.rows)row.pick.material.dispose();pickState.rt.dispose();pickState=null; }
    inspect=null;''')
one('    let floor = Infinity','''    camera.position.set(0,0,15)
    if(inspect){
      for(const mesh of [sculpture,details])mesh.updateMatrixWorld(true)
      const center=inspect.local.clone().applyMatrix4(inspect.source.matrixWorld)
      camera.position.x=center.x;camera.position.y=center.y
    }
    camera.updateMatrixWorld(true)
    let floor = Infinity''')
one('      shadow[i].set(wp.x, wp.y + lift + hover, wp.z)\n      floor = Math.min(floor, wp.y)','''      shadow[i].set(wp.x-camera.position.x, wp.y + lift + hover-camera.position.y, wp.z)
      floor = Math.min(floor, wp.y-camera.position.y)''')
one('  return { choose, resize, render, pointer, renderer }','''  // GPU-ID selection uses the exact vertex shaders, same root/trait attributes and authored phase.
  // The original graphics material is untouched; one opaque ID pass with depth test, no fallback guesses.
  function getPickState(){
    if(pickState)return pickState
    const pscene=new T.Scene(),rows=[];let base=1
    for(const [g,kind] of [[sculpture,'SHELL'],[details,'GARDEN']])g.traverse(source=>{
      if(!source.isMesh)return
      const old=source.material,count=source.geometry.attributes.root?.count??1
      const type=kind==='SHELL'?'SHELL':Object.keys(old.defines).find(k=>k!=='STUDY')||'GARDEN'
      const header='uniform float pickBase; varying float vPickId;\\n'
      const code=old.vertexShader
      if(code.split('void main(){').length!==2)throw Error('unexpected source vertex entry')
      const vs=header+code.replace('void main(){','void main(){ vPickId=pickBase+float(gl_InstanceID);')
      const fs='varying float vPickId;\\nvoid main(){float id=floor(vPickId+.5),d=floor(gl_FragCoord.z*65535.+.5);gl_FragColor=vec4(mod(id,256.)/255.,floor(id/256.)/255.,mod(d,256.)/255.,floor(d/256.)/255.);}'
      const mat=new T.ShaderMaterial({uniforms:{...old.uniforms,pickBase:{value:base}},defines:{...old.defines},
        vertexShader:vs,fragmentShader:fs,side:old.side,depthWrite:true,depthTest:true,
        transparent:false,blending:T.NoBlending,toneMapped:false})
      const pick=new T.Mesh(source.geometry,mat);pick.matrixAutoUpdate=false;pick.frustumCulled=false;pscene.add(pick)
      rows.push({source,pick,base,count,type});base+=count;if(base>65535)throw Error('GPU-ID range exceeds 16bit')
    })
    const rt=new T.WebGLRenderTarget(res.x,res.y,{depthBuffer:true,stencilBuffer:false})
    pickState={pscene,rows,rt};return pickState
  }
  function pickAt(u,v){
    if(!Number.isFinite(u)||!Number.isFinite(v)||u<0||v<0||u>=1||v>=1)return null
    const p=getPickState();if(p.rt.width!==res.x||p.rt.height!==res.y)p.rt.setSize(res.x,res.y)
    for(const row of p.rows){row.source.updateWorldMatrix(true,false);row.pick.matrix.copy(row.source.matrixWorld);row.pick.updateMatrixWorld(true)}
    const x=Math.min(res.x-1,Math.floor(u*res.x)),y=Math.min(res.y-1,Math.floor((1-v)*res.y))
    const prevRT=renderer.getRenderTarget(),oldScissorTest=renderer.getScissorTest(),oldAlpha=renderer.getClearAlpha()
    renderer.getClearColor(pickColor);renderer.getScissor(pickScissor)
    renderer.setRenderTarget(p.rt);renderer.setScissor(x,y,1,1);renderer.setScissorTest(true);renderer.setClearColor(0,0)
    renderer.clear(true,true,false);renderer.render(p.pscene,camera)
    renderer.readRenderTargetPixels(p.rt,x,y,1,1,pickPixel)
    renderer.setScissorTest(false);renderer.setRenderTarget(prevRT);renderer.setScissor(pickScissor);renderer.setScissorTest(oldScissorTest);renderer.setClearColor(pickColor,oldAlpha)
    const id=pickPixel[0]+256*pickPixel[1],depth16=pickPixel[2]+256*pickPixel[3];if(!id)return null
    const row=p.rows.find(r=>id>=r.base&&id<r.base+r.count);if(!row)throw Error('unmapped actual GPU object ID')
    const inst=id-row.base,world=new T.Vector3(2*(x+.5)/res.x-1,2*(y+.5)/res.y-1,depth16/65535*2-1).unproject(camera)
    const local=row.source.worldToLocal(world.clone())
    const args=a=>{if(!a)return null;return Array.from(a.array.subarray(inst*a.itemSize,(inst+1)*a.itemSize))}
    return {source:row.source,local,id,type:row.type,instance:inst,root:args(row.source.geometry.attributes.root),traits:args(row.source.geometry.attributes.traits),depth16}
  }
  function setInspect(hit){inspect=hit?{source:hit.source,local:hit.local.clone()}:null}
  function diagnostics(){let rows=[];for(const [g,label]of [[sculpture,'SHELL'],[details,'GARDEN']])g.traverse(o=>{if(!o.isMesh)return;let geo=o.geometry,count=geo.attributes.root?.count??1;rows.push({type:label==='SHELL'?'SHELL':Object.keys(o.material.defines).find(k=>k!=='STUDY'),instances:count,vertices:geo.attributes.position.count,triangles:(geo.index?.count??geo.attributes.position.count)/3,totalTriangles:(geo.index?.count??geo.attributes.position.count)*count/3})});return {index,period:study.period,phase:uniforms.phase?.value,sourceLow:low,drawSize:[res.x,res.y],camera:[camera.position.x,camera.position.y,camera.position.z],span,rows,lookups:path.tex.image.data.length,inspect:!!inspect}}
  return { choose, resize, render, pointer, renderer, pickAt, setInspect, diagnostics }''')
Path('upstream/src/stage-pilot.js').write_text(s)
