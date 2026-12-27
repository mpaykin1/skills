import * as T from 'three'
import {compact,pi,tau,sin,cos,random,paint,vec,at,group,ball,cyl,ring,bead,lathe,batch,shadow} from './form.js'
import {circle,line,sparkle,snowflake} from './surfaces.js'

const rand=random(1967)
export const HEIRLOOMS=['Crimson','Gold','Emerald']
const tints=[0xcb0528,0xe9a332,0x008562,0xac112b,0xfce6b8,0x275f95]
function filigree(style=0){
  const motif=paint(2048,1024,(c,w,h)=>{
    const gold='#fab64b',light='#ffefd2'
    if(style===1){
      for(const y of [216,232,781,800])line(c,0,y,w,y,5,light)
      for(let i=0;i<24;i++){
        sparkle(c,i*w/24,278,27,gold)
        sparkle(c,(i+.5)*w/24,746,29,gold)
      }
      return
    }
    if(style===2){
      for(const y of [351,369,646,665])line(c,0,y,w,y,y===369||y===646?4:2,gold)
      for(let i=0;i<=12;i++){
        const x=i*w/12
        if(i%2===0){
          snowflake(c,x,507,89,light)
          snowflake(c,x,507,66,gold)
          circle(c,x,507,8,light)
        }else{
          sparkle(c,x,505,43,light,4,.26)
          for(const d of [-1,1]){
            sparkle(c,x,507+81*d,16,gold)
            circle(c,x,507+108*d,4,gold)
            line(c,x,507+115*d,x+d*w/12,507,3,gold)
            line(c,x,507-115*d,x+d*w/12,507,3,gold)
          }
        }
        for(const y of [295,725])sparkle(c,x+49,y,13,gold)
      }
      for(let i=0;i<3920;i++)circle(c,rand(0,2048),rand(0,1024),rand(.35,2.41),'#a2ffe880')
      return
    }
    for(const flip of [false,true]){
      c.save()
      if(flip){c.translate(0,h);c.scale(1,-1)}
      for(const [a,d] of [[132,5],[150,13],[179,3],[191,1.7],[235,2],[253,2.4]]){
        line(c,0,a,w,a,d,gold)
        line(c,0,a-1,w,a,1.5,light)
      }
      for(let i=0;i<32;i++){
        const x=i*64
        circle(c,x,211,4.5,light)
        sparkle(c,x+32,211,16,gold,4,.32)
        sparkle(c,x+32,211,8,light,4,.31)
      }
      for(let i=0;i<=12;i++){
        const x=w*i/12
        c.beginPath();c.moveTo(x,252);c.bezierCurveTo(x+45,324,x+126,324,x+w/12,252)
        c.lineWidth=4;c.strokeStyle=gold;c.stroke()
        c.beginPath();c.moveTo(x,256);c.bezierCurveTo(x+44,346,x+128,346,x+w/12,256)
        c.lineWidth=2;c.strokeStyle=light;c.stroke()
        for(let j=0;j<12;j++){
          const a=j/12
          circle(c,x+a*w/12,271+a*(1-a)*278,2.7,gold)
        }
        line(c,x,255,x,346,1.6,light)
        if(i%2)snowflake(c,x,354,39,gold)
        else sparkle(c,x,331,25,light)
        circle(c,x,412,3.8,light)
      }
      c.restore()
    }
    for(let i=0;i<1390;i++)circle(c,rand(0,2048),rand(0,1024),rand(.21,1.14),'#ffe3ab95')
  })
  motif.wrapS=T.RepeatWrapping
  return motif
}

function reflection(scene,tree){
  const size=compact?144:256
  const portrait=new T.WebGLRenderTarget(size,size,{
    minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,type:T.HalfFloatType
  })
  const camera=new T.PerspectiveCamera(54,1,.042,22)
  camera.layers.set(4)
  const matrix=new T.Matrix4(),center=vec(),direction=vec(),previous=new T.Color()
  const glitter=Array.from({length:14},()=>vec())
  const active={value:0}
  const fir=vec()
  const uniforms={
    portraitMap:{value:portrait.texture},portraitVP:{value:matrix},
    catCenter:{value:center},mirrorAxis:{value:direction},
    litBulbs:{value:glitter},fir:{value:fir},mirrorPower:active
  }
  let cat
  function include(model){
    cat=model
    cat.root.traverse(o=>{if(o.isMesh&&o.layers.isEnabled(0))o.layers.enable(4)})
    scene.traverse(o=>{if(o.isLight)o.layers.enable(4)})
  }
  function draw(renderer,viewer,list,lights){
    fir.copy(tree.branches[0].world).lerp(tree.root.position,.55)
    for(let i=0;i<glitter.length;i++)glitter[i].copy(lights[(i*3+2)%49].v)
    const source=list.find(o=>o.hero&&!o.broken&&!o.loose)
    active.value=0
    if(!source)return
    const radius=source.r*viewer.projectionMatrix.elements[5]/source.position.distanceTo(viewer.position)
    if(radius<(compact?.043:.034))return
    center.set(0,.582,.036).applyMatrix4(cat.head.parent.matrixWorld)
    direction.subVectors(center,source.position)
    const distance=direction.length()
    if(distance<.193)return
    direction.normalize()
    camera.position.copy(source.position)
    camera.fov=Math.atan2(1.919,Math.max(.13,distance-.77))*360/pi
    camera.lookAt(center)
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const target=renderer.getRenderTarget()
    const background=scene.background,alpha=renderer.getClearAlpha()
    renderer.getClearColor(previous)
    scene.background=null
    renderer.setClearColor(0,0)
    try{
      renderer.setRenderTarget(portrait)
      renderer.render(scene,camera)
    }finally{
      renderer.setRenderTarget(target)
      scene.background=background
      renderer.setClearColor(previous,alpha)
    }
    active.value=Math.min(1,(radius-(compact?.043:.034))*64,Math.max(0,(distance-.19)*4))
  }
  return {uniforms,include,draw,release(){portrait.dispose()}}
}

function silver(color,motif,type,origin,mirror) {
  const m=new T.MeshPhysicalMaterial({
    color,metalness:[.857,.94,.748,.815,.692,.804][type],roughness:[.054,.146,.174,.102,.205,.117][type],
    clearcoat:type===0?.63:1,clearcoatRoughness:.037,ior:1.53,specularIntensity:1,envMapIntensity:type===0?1.904:1.79,
    emissive:color,emissiveIntensity:type===0?.072:.032
  })
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mirror.uniforms)
    s.uniforms.gravure={value:motif}
    s.uniforms.probeOrigin={value:origin}
    s.vertexShader='varying vec2 paintedUV;varying vec3 roomPoint;\n'+s.vertexShader.replace('#include <worldpos_vertex>',`
      #include <worldpos_vertex>
      paintedUV=uv;
      roomPoint=worldPosition.xyz;
    `)
    const ibl=T.ShaderChunk.envmap_physical_pars_fragment.replace('envMapRotation * reflectVec','envMapRotation * roomRay(reflectVec)')
      .replace('return envMapColor.rgb * envMapIntensity;', 'return reflectedRoom(envMapColor.rgb,reflectVec,roughness) * envMapIntensity;')
    s.fragmentShader=`
      uniform sampler2D portraitMap;
      uniform mat4 portraitVP;
      uniform vec3 catCenter;
      uniform vec3 mirrorAxis;
      uniform vec3 fir;
      uniform vec3 litBulbs[14];
      uniform float mirrorPower;
      uniform sampler2D gravure;
      uniform vec3 probeOrigin;
      varying vec2 paintedUV;
      varying vec3 roomPoint;
      vec3 roomRay(vec3 dir){
        vec3 wall=mix(vec3(-6.19,0.,-4.45),vec3(6.19,5.37,7.94),step(vec3(0.),dir));
        vec3 spans=(wall-roomPoint)/(dir+vec3(.000001));
        return roomPoint+dir*min(spans.x,min(spans.y,spans.z))-probeOrigin;
      }
      vec3 reflectedRoom(vec3 room,vec3 ray,float roughness){
        vec3 delta=fir-roomPoint;
        float t=clamp(dot(delta,ray),0.,3.4);
        float shade=smoothstep(.22,1.28,length(delta-ray*t));
        vec3 color=mix(room*.26+vec3(.002,.021,.014),room,shade);
        float aim=dot(ray,mirrorAxis);
        if(mirrorPower>.001&&aim>.012){
          float z=dot(catCenter-roomPoint,mirrorAxis)/aim;
          vec4 clip=portraitVP*vec4(roomPoint+z*ray,1.);
          vec2 uv=clip.xy/clip.w*.5+.5;
          if(z>0.&&min(uv.x,uv.y)>.002&&max(uv.x,uv.y)<.998){
            vec4 fur=textureLod(portraitMap,uv,min(5.,roughness*9.));
            float weight=mirrorPower*smoothstep(.0,.12,aim);
            color=color*(1.-weight*fur.a)+fur.rgb*weight*vec3(1.09,1.45,1.668);
          }
        }
        float highlights=0.;
        float cone=.0021+roughness*roughness*.22;
        for(int i=0;i<14;i++){
          vec3 bulb=litBulbs[i]-roomPoint;
          float d2=max(.01,dot(bulb,bulb));
          float d=max(.0,dot(ray,bulb));
          float miss=max(0.,d2-d*d);
          float extent=.00032+d2*cone;
          float spot=extent/(extent+miss);
          highlights+=spot*spot*(.0083/extent);
        }
        return color+vec3(1.,.646,.263)*min(3.2,highlights);
      }
    `+s.fragmentShader.replace('#include <envmap_physical_pars_fragment>',ibl)
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec4 paint=texture2D(gravure,paintedUV);
        diffuseColor.rgb=mix(diffuseColor.rgb,paint.rgb,paint.a);
      `).replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=paint.rgb*paint.a*.245;
      `)
  }
  return m
}

function fluted(){
  const sphere=new T.SphereGeometry(1,compact?100:120,compact?28:40)
  const {position,uv}=sphere.attributes
  const p=vec()
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i)
    const theta=uv.getX(i)*20*tau+sin(uv.getY(i)*pi)*3.9
    p.multiplyScalar(1+.016*cos(theta)*sin(pi*uv.getY(i)))
    position.setXYZ(i,p.x,p.y,p.z)
  }
  sphere.computeVertexNormals()
  return sphere
}

function ornament(p,F,material,r){
  const g=group(p)
  const bauble=ball(g,material,0,0,0,r,r,r,material.userData.fluted?fluted():new T.SphereGeometry(1,72,48))
  bauble.castShadow=false
  const cap=group(g,0,r*.968,0)
  cap.scale.setScalar(r)
  lathe(cap,F.gold,0,0,0,[[.212,0],[.212,.044],[.174,.079],[.182,.211],[.194,.229],[.14,.258],[.015,.266]],24)
  for(let i=0;i<16;i++){
    const a=i*pi/8
    bead(cap,F.darkGold,.179*sin(a),.131,.179*cos(a),.017,.086,.017)
  }
  const eye=ring(cap,F.gold,0,.331,0,.088,.017,20,6)
  eye.rotation.y=.36
  batch(cap)
  return g
}
export function glassware(scene,F,tree){
  const motifs=[filigree(),filigree(1),filigree(2)]
  const origin=tree.root.position.clone().add(vec(.73,2.17,1.368))
  const mirror=reflection(scene,tree)
  const materials=tints.map((color,i)=>silver(color,motifs[i%3],i,origin,mirror))
  materials[1].userData.fluted=true
  const baubles=group(scene)
  const list=[]
  function hang(id,r,length,type,hero=false) {
    const branch=tree.branches[id]
    const node=hero?ornament(baubles,F,materials[type],r):new T.Object3D()
    const thread=hero?cyl(baubles,F.rope,0,0,0,.00245,.00245,1,6):new T.Object3D()
    const b={id:list.length,branch,hero,type,r,length,node,thread,angle:new T.Vector2(),velocity:new T.Vector2(),speed:vec(),position:vec(),last:vec(),previousAnchor:branch.world.clone(),anchorV:vec(),broken:false,loose:false,spot:null,spin:0,turn:0,stress:0,falling:false}
    list.push(b)
    return b
  }
  hang(0,.222,.544,0,true)
  hang(1,.174,.454,1,true)
  hang(8,.191,.47,2,true)
  hang(3,.093,.341,4)
  hang(4,.077,.262,3)
  hang(5,.071,.311,4)
  hang(6,.093,.267,3)
  hang(7,.09,.303,3)
  hang(2,.092,.294,5)
  for(const branch of tree.branches){
    if(branch.id<=9||branch.base.y<.605||branch.id%2===0)continue
    hang(branch.id,rand(.067,.117),rand(.252,.337),Math.floor(rand(0,6)))
  }
  const down=vec(0,-1,0),dir=vec()
  function pose(b){
    const {node,thread,angle,length,branch,r}=b
    if(b.loose){
      node.position.copy(b.position)
      thread.visible=false
      if(!b.spot)b.spot=shadow(baubles,0,.031,0,r*3.1,r*3.1,.64)
      b.spot.visible=b.position.y<r+.49
      b.spot.position.set(b.position.x,.032,b.position.z)
      b.spot.material.opacity=.67*Math.exp(-6.3*Math.max(0,b.position.y-r))
      return
    }
    if(b.spot)b.spot.visible=false
    dir.set(sin(angle.x)*cos(angle.y),-cos(angle.x)*cos(angle.y),sin(angle.y))
    b.last.copy(b.position)
    b.position.copy(branch.world).addScaledVector(dir,length)
    node.position.copy(b.position)
    node.quaternion.setFromUnitVectors(down,dir)
    node.rotateY(b.turn)
    thread.position.copy(branch.world).addScaledVector(dir,(length-1.355*r)*.5)
    thread.scale.y=length-1.355*r
    thread.quaternion.copy(node.quaternion)
    thread.visible=node.visible=!b.broken
  }
  list.forEach(pose)
  const capacity=list.length-3
  const batchMesh=(geo,material)=>{
    const inst=at(baubles,new T.InstancedMesh(geo,material,capacity))
    inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
    inst.frustumCulled=false
    inst.receiveShadow=true
    return inst
  }
  const small=new T.SphereGeometry(1,compact?12:16,compact?9:12)
  const globes=materials.map(material=>batchMesh(small,material))
  const cap=group(new T.Group())
  lathe(cap,F.gold,0,.968,0,[[.217,0],[.212,.044],[.173,.071],[.185,.222],[.146,.26],[.01,.26]],compact?12:18)
  ring(cap,F.gold,0,1.30,0,.089,.018,compact?10:14,compact?4:5).rotation.y=.36
  batch(cap)
  const crown=batchMesh(cap.children[0].geometry,F.gold)
  const thread=batchMesh(new T.CylinderGeometry(.002,.002,1,5),F.rope)
  const batches=[...globes,crown,thread]
  const sphere=new T.Sphere(),clip=new T.Frustum(),matrix=new T.Matrix4(),size=vec(),eye=vec()
  function prepare(camera){
    for(const inst of batches)inst.count=0
    clip.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const b of list){
      if(b.broken)continue
      const depth=-eye.copy(b.position).applyMatrix4(camera.matrixWorldInverse).z
      const clear=depth>camera.near+b.r*1.1
      b.node.visible=clear
      b.thread.visible=clear&&!b.loose
      if(!clear)continue
      if(b.hero)continue
      sphere.center.copy(b.position);sphere.radius=b.length+b.r
      if(!clip.intersectsSphere(sphere))continue
      const ball=globes[b.type]
      matrix.compose(b.position,b.node.quaternion,size.setScalar(b.r))
      ball.setMatrixAt(ball.count++,matrix)
      crown.setMatrixAt(crown.count++,matrix)
      if(!b.loose){
        b.thread.updateMatrix()
        thread.setMatrixAt(thread.count++,b.thread.matrix)
      }
    }
    for(const inst of batches){
      inst.visible=inst.count>0
      if(inst.visible)inst.instanceMatrix.needsUpdate=true
    }
  }
  let environment
  function release(){
    mirror.release()
    environment?.dispose()
    environment=null
    for(const material of materials)material.envMap=null
  }
  function bake(renderer,cat,u){
    mirror.include(cat)
    const size=compact?256:512
    const target=new T.WebGLCubeRenderTarget(size,{type:T.HalfFloatType})
    const camera=new T.CubeCamera(.11,26,target)
    camera.layers.enable(2)
    const pmrem=new T.PMREMGenerator(renderer)
    const height=u.pixels.value
    const hidden=[baubles,tree.root,cat.root,cat.shade]
    try{
      camera.position.copy(origin)
      u.pixels.value=size
      hidden.forEach(o=>o.visible=false)
      scene.updateMatrixWorld(true)
      camera.update(renderer,scene)
      environment?.dispose()
      environment=pmrem.fromCubemap(target.texture)
      for(const m of materials){
        m.envMap=environment.texture
        m.needsUpdate=true
      }
    }finally{
      hidden.forEach(o=>o.visible=true)
      u.pixels.value=height
      target.dispose()
      pmrem.dispose()
    }
  }
  return {list,pose,prepare,bake,baubles,mirror,release,get environment(){return environment}}
}
