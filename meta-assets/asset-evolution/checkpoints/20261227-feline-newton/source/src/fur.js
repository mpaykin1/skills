import * as T from 'three'
import {pi,tau,cos,sin,random,vec,mesh,at,clamp,smooth,mix,mat,paint,repeat} from './form.js'
import {line} from './surfaces.js'

const rand=random(1219)
function tint(c,x,y,rx,ry,col,power=.72) {
  c.save()
  c.translate(x,y);c.scale(rx,ry)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,col);g.addColorStop(power,col);g.addColorStop(1,col+'00')
  c.fillStyle=g;c.fillRect(-1,-1,2,2)
  c.restore()
}
function swash(c,x,y,dx,dy,w,bend,col) {
  const d=Math.hypot(dx,dy),nx=-dy/d,ny=dx/d
  c.fillStyle=col
  c.beginPath()
  c.moveTo(x,y)
  c.bezierCurveTo(x+.13*dx+nx*w,y+.13*dy+ny*w,x+.54*dx+nx*(w*.64+bend),y+.54*dy+ny*(w*.64+bend),x+dx,y+dy)
  c.bezierCurveTo(x+.61*dx+nx*(-w*.64+bend),y+.61*dy+ny*(-w*.64+bend),x+.36*dx-nx*w,y+.36*dy-ny*w,x,y)
  c.fill()
}
function furLines(c,w,h,count,face=false){
  const skin=c.getImageData(0,0,w,h)
  const pixels=skin.data
  const base=new Uint32Array(pixels.buffer.slice(0))
  const out=new Uint32Array(pixels.buffer)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=sin(y*.036+x*.026)+.53*cos(y*.083-x*.061)
    const b=cos(x*.069+y*.013)+.46*sin(x*.164+y*.097)
    const u=(x+w+Math.round(4.5*a+1.6*b+rand(-1.6,1.6)))%w
    const v=clamp(y+Math.round(4.1*b+2.6*a+rand(-1.4,1.4)),0,h-1)
    out[y*w+x]=base[v*w+u]
  }
  const coat=pixels.slice()
  for(let i=0;i<count;i++){
    const x=rand(0,w),y=rand(0,h)
    const flow=face?Math.atan2(y-h*.534,(x-w*.5)*1.13):pi*.5+sin(x*tau/w)*.68
    const a=flow+.176*sin(x*.042+y*.019)+.089*cos(y*.056+x*.093)+rand(-.182,.182)
    const l=rand(5,face?21:27),dx=cos(a),dy=sin(a)
    const src=(Math.floor(y)*w+Math.floor(x))*4
    const value=rand(.633,1.331),specular=i%12===0?37:0
    const r=coat[src]*value+specular,g=coat[src+1]*value+specular,b=coat[src+2]*value+specular*.867
    for(let j=0;j<l;j++){
      const u=(Math.round(x+j*dx)+w)%w,v=Math.round(y+j*dy)
      if(v<0||v>=h)break
      const k=(v*w+u)*4
      const t=j/l,f=.673-.459*t*t
      pixels[k]+=(r-pixels[k])*f
      pixels[k+1]+=(g-pixels[k+1])*f
      pixels[k+2]+=(b-pixels[k+2])*f
    }
  }
  c.putImageData(skin,0,0)
}
function streak(c,x,y,dx,dy,w,bend,col='#792808'){
  c.save()
  c.globalAlpha=.39;swash(c,x,y,dx,dy,w*1.6,bend,col)
  c.globalAlpha=.82;swash(c,x,y,dx,dy,w,bend,col)
  c.globalAlpha=.42;swash(c,x,y,dx*.81,dy*.794,w*.67,bend*.87,'#521a0a')
  c.restore()
}
function faceTexture() {
  return paint(2048,1024,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#a64415');g.addColorStop(.21,'#c8641f');g.addColorStop(.42,'#ed933e');g.addColorStop(.64,'#df761f');g.addColorStop(1,'#edb57c')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let i=0;i<38;i++){
      const x=rand(0,w)
      if(Math.abs(x-w/2)<312)continue
      streak(c,x,-38,rand(-83,75),rand(304,770),rand(14,32),rand(-81,75),'#973516')
    }
    const cx=1024
    tint(c,cx,889,423,273,'#ffdea4')
    tint(c,cx,666,314,137,'#fff0c9',.44)
    tint(c,cx,568,53,129,'#fed89f',.36)
    tint(c,cx,544,39,103,'#c76124',.17)
    for(const d of [-1,1]){
      c.save();c.translate(cx,0);c.scale(d,1)
      for(let j=0;j<4;j++)streak(c,527,412+j*89,-321+j*21,96-j*33,rand(18,33),-26,'#983009')
      tint(c,141,512,118,98,'#ffefc0',.72)
      tint(c,142,443,118,78,'#8e3c18',.57)
      tint(c,147,466,96,63,'#532011',.37)
      tint(c,137,374,114,39,'#ffcf76',.4)
      tint(c,99,665,117,131,'#fff1c8',.59)
      streak(c,475,346,-269,99,21,-24)
      streak(c,446,458,-244,21,17,-37)
      streak(c,376,519,-195,28,12,-11,'#aa3812')
      streak(c,213,233,-29,133,18,16,'#a64a1a')
      streak(c,176,112,-51,255,28,57)
      streak(c,74,-14,-8,348,30,31)
      streak(c,52,268,48,119,15,12)
      streak(c,39,281,-36,101,12,16)
      streak(c,79,422,-14,99,11,16,'#b55727')
      swash(c,174,352,-91,48,14,-26,'#ffe9ae')
      swash(c,72,525,165,36,19,-21,'#fff9d8')
      c.restore()
    }
    streak(c,cx,-26,-2,318,27,-4)
    furLines(c,w,h,246000,true)
  })
}
function banded(kind){
  return paint(1024,1024,(c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,w,0)
    for(const [a,col] of [[0,'#b8511d'],[.219,'#df7621'],[.353,'#f1ab58'],[.493,'#f9d49b'],[.664,'#f1a74e'],[.777,'#df7621'],[1,'#b8511d']])gradient.addColorStop(a,col)
    c.fillStyle=kind==='coat'?gradient:'#e98936';c.fillRect(0,0,w,h)
    if(kind==='tail'){
      for(let i=0;i<9;i++){
        c.beginPath()
        const y=i*131-49
        for(let x=0;x<=w;x+=8)c.lineTo(x,y+14*sin(x*tau/w+i))
        for(let x=w;x>=0;x-=8)c.lineTo(x,y+49+11*sin(x*tau/w+i)+5*cos(x*.044))
        c.closePath();c.fillStyle='#873214';c.fill()
      }
      tint(c,512,-12,1330,97,'#ffe9b8',.58)
    }
    if(kind==='coat'){
      tint(c,512,512,203,783,'#ffe6b4',.38)
      tint(c,512,132,264,177,'#fff2dc',.59)
      for(const d of [-1,1]){
        c.save();c.translate(512,0);c.scale(d,1)
        for(let i=0;i<9;i++){
          const y=i*117-65+rand(-18,17)
          const stroke=rand(292,402),dy=rand(5,132)
          const bend=rand(-88,46)
          streak(c,543,y,-stroke,dy,rand(27,42),bend,'#893210')
          if(i%3!==1)streak(c,495,y+44,-rand(199,267),dy*.73,rand(13,23),bend*.53,'#9b3811')
          if(i%2===0)streak(c,308,y+dy*.61,-153,44,16,-24,'#ae511d')
        }
        for(let i=0;i<19;i++){
          const x=rand(61,188),y=rand(191,919)
          tint(c,x,y,rand(7,24),rand(7,15),'#c9702c',.4)
        }
        c.restore()
      }
    }
    if(kind==='leg'){
      for(let i=0;i<5;i++){
        const y=178+i*149
        for(const x of [0,512,1024]) {
          tint(c,x,y,308,46,'#b84815',.51)
          streak(c,x-253,y+7,495,-31,31,5+i*4,'#a54113')
        }
      }
      tint(c,512,1068,1513,247,'#fff0d6')
    }
    furLines(c,w,h,122000)
  })
}
function furMaterial(color,map,noise,warmth) {
  const m=new T.MeshPhysicalMaterial({
    color,map,roughness:.902,sheen:.254,sheenRoughness:.78,sheenColor:new T.Color(color).lerp(new T.Color(0xff9555),.37),
    bumpMap:noise,bumpScale:.00202
  })
  m.onBeforeCompile=s=>{
    s.uniforms.silk={value:warmth}
    s.fragmentShader='uniform float silk;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 worldN=transformNormalByInverseViewMatrix(normal,viewMatrix);
      float rim=pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),2.32);
      float keyRim=clamp(dot(worldN,normalize(vec3(-.75,.28,-.7)))*.63+.5,0.,1.);
      outgoingLight+=rim*mix(vec3(.169,.243,.443),vec3(2.31,.953,.307),keyRim)*silk;
      outgoingLight+=rim*vec3(.143,.24,.453)*max(.0,worldN.y+.32)*silk;
      float scatter=smoothstep(-.5,.9,dot(worldN,normalize(vec3(.29,.64,-.79))));
      float fibre=texture2D(bumpMap,vBumpMapUv*.41,-.59).r;
      outgoingLight*=mix(.91,1.119,fibre);
      outgoingLight+=diffuseColor.rgb*vec3(.067,.029,.012)*silk;
      outgoingLight+=vec3(.542,.131,.037)*scatter*(.038+rim*silk)*(.62+fibre);
      outgoingLight/=1.+.293*max(.0,max(outgoingLight.r,outgoingLight.g)-.61);
      outgoingLight=pow(max(outgoingLight,vec3(.0001)),vec3(1.045,1.086,1.105));
      #include <opaque_fragment>
    `)
  }
  return m
}

export function furKit(){
  const furNoise=paint(512,512,(c,w,h)=>{
    c.fillStyle='#000';c.fillRect(0,0,w,h)
    for(let i=0;i<30400;i++){
      const x=rand(0,w),y=rand(0,h),v=Math.floor(rand(47,255))
      line(c,x,y,x+rand(-.84,.85),y+rand(1.8,5.4),rand(.52,1.27),'rgb('+v+','+v+','+v+')')
    }
  },false)
  const noise=repeat(furNoise,4,2)
  const face=faceTexture(),coat=banded('coat'),tail=banded('tail'),leg=banded('leg')
  const mats={
    face:furMaterial(0xffffff,face,noise,.69),
    coat:furMaterial(0xffffff,coat,noise,.65),
    tail:furMaterial(0xffffff,tail,noise,.71),
    leg:furMaterial(0xffffff,leg,noise,.63),
    haunch:furMaterial(0xffead9,leg,noise,.59),
    cream:furMaterial(0xffe6bf,null,noise,.69),
    creamLight:furMaterial(0xffeed4,null,noise,.52),
    honey:furMaterial(0xea7629,null,noise,.83),
    russet:furMaterial(0xa63614,null,noise,.69),
    pink:furMaterial(0xed846b,null,noise,.51)
  }
  const shellCache=new Map()
  function shells(base,length=.023,layers=4) {
    const key=base.material.uuid+'_'+length+'_'+layers
    let m=shellCache.get(key)
    if(!m){
      m=new T.ShaderMaterial({
        uniforms:{
          noiseMap:{value:noise},coatMap:{value:base.material.map||noise},
          tinted:{value:base.material.color},hasTexture:{value:!!base.material.map},
          shellLength:{value:length},shellCount:{value:layers}
        },
        transparent:true,depthWrite:false,
        vertexShader:`
          uniform float shellCount;
          uniform float shellLength;
          varying vec2 tex;
          varying float hair;
          varying vec3 normalView;
          varying vec3 view;
          varying vec3 worldNormal;
          void main(){
            hair=(float(gl_InstanceID)+1.)/shellCount;
            tex=uv;
            vec3 displaced=position+normal*shellLength*hair;
            displaced.y-=hair*hair*shellLength*.46;
            vec4 p=modelViewMatrix*vec4(displaced,1.);
            normalView=normalize(normalMatrix*normal);
            worldNormal=normalize(mat3(modelMatrix)*normal);
            view=-p.xyz;
            gl_Position=projectionMatrix*p;
          }`,
        fragmentShader:`
          uniform sampler2D noiseMap;
          uniform sampler2D coatMap;
          uniform vec3 tinted;
          uniform bool hasTexture;
          varying vec2 tex;
          varying float hair;
          varying vec3 normalView;
          varying vec3 view;
          varying vec3 worldNormal;
          void main(){
            vec3 n=normalize(worldNormal);
            float rim=pow(clamp(1.-abs(dot(normalize(normalView),normalize(view))),0.,1.),1.84);
            float noise=texture2D(noiseMap,tex*vec2(2.1,1.48)+hair*vec2(.00027,.00082),-1.23).r;
            float density=smoothstep(.094,.59,noise+.076-.299*hair*hair);
            vec3 color=tinted;
            if(hasTexture) color*=texture2D(coatMap,tex).rgb;
            float key=max(0.,dot(n,normalize(vec3(-.8,1.,.51))));
            vec3 fiber=color*mix(vec3(.34,.317,.324),vec3(1.04,.92,.79),key);
            fiber*=.716+noise*.694;
            fiber+=mix(vec3(.115,.227,.493),vec3(1.58,.663,.153),key)*rim;
            gl_FragColor=vec4(fiber,density*mix(.194,.793,rim)*(.91-.41*hair));
          }`
      })
      shellCache.set(key,m)
    }
    const shell=at(base,new T.InstancedMesh(base.geometry,m,layers))
    shell.frustumCulled=false
    shell.layers.set(1)
    shell.renderOrder=3
    return base
  }
  return {...mats,shells}
}

export function fibers(p,fn,m,amount,len=.028){
  const vertices=[],uvs=[],normals=[],tints=[]
  const a=vec(),b=vec(),c=vec(),normal=vec(),side=vec(),tangent=vec()
  for(let i=0;i<amount;i++) {
    const u=rand(.002,.997),v=rand(.059,.968)
    fn(u,v,a);fn(u+.0001,v,b);fn(u,v+.0001,c)
    side.subVectors(b,a).normalize()
    tangent.subVectors(c,a).normalize()
    normal.crossVectors(side,tangent).normalize()
    const ux=Math.abs(u-.5)
    const muzzle=smooth(.018,.117,ux)+smooth(.048,.264,Math.abs(v-.515))
    const fluff=clamp(muzzle,.365,1.18)
    const l=rand(.43,1.36)*len*fluff,w=rand(.00091,.00214)
    const cheek=smooth(.035,.26,ux)
    const slick=Math.sign(u-.5)*(.84+.46*cheek)*sin(pi*v)
    const comb=smooth(.316,.725,v)*1.63-.997
    b.copy(a).addScaledVector(normal,l*.713).addScaledVector(side,(slick+rand(-.384,.384))*l)
    b.addScaledVector(tangent,(comb+rand(-.39,.39))*l)
    const tint=rand(.712,1.306)
    for(const coef of [1,-1,0]){
      const root=coef!==0
      const x=root?a:b
      vertices.push(x.x+w*coef*side.x,x.y+w*coef*side.y,x.z+w*coef*side.z)
      normals.push(normal.x,normal.y,normal.z)
      uvs.push(u,v)
      tints.push(tint,root?.37:1.,root?.89:1.19)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  const material=new T.ShaderMaterial({
    uniforms:{tex:{value:m.map}},vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertexShader:`
    varying vec2 v;varying vec3 light;varying vec4 fuzz;
    void main(){
      v=uv;
      vec4 mv=modelViewMatrix*vec4(position,1.);
      vec3 n=normalize(normalMatrix*normal);
      float rim=pow(clamp(1.-abs(dot(n,normalize(-mv.xyz))),0.,1.),1.79);
      vec3 worldN=normalize(mat3(modelMatrix)*normal);
      float key=clamp(.5+dot(worldN,normalize(vec3(-.7,.61,.41)))*.56,0.,1.);
      light=color.x*color.z*mix(vec3(.266,.217,.227),vec3(1.08,.903,.738),key);
      float moon=smoothstep(-.4,.74,worldN.x+worldN.y*.524);
      vec3 back=mix(vec3(.846,.34,.089),vec3(.25,.312,.57),moon);
      fuzz=vec4(back*rim*color.z,(.366+.533*rim)*color.y);
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader:`
    uniform sampler2D tex;varying vec2 v;varying vec3 light;varying vec4 fuzz;
    void main(){gl_FragColor=vec4(texture2D(tex,v).rgb*light+fuzz.rgb,fuzz.a);}`
  })
  const fuzz=mesh(p,geo,material)
  fuzz.renderOrder=4
  fuzz.layers.set(1)
  fuzz.castShadow=false
  return fuzz
}
