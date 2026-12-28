import * as T from 'three'
import { makePath, studies, TAU } from './paths.js'
import { common } from './common.js'
import { makeGarden } from './garden.js'
import { makeShell } from './shell.js'

const quad = `
varying vec2 vUv;
void main(){ vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`

const sky =
  common +
  `
varying vec2 vUv;
uniform vec2 floorData;
uniform vec3 shadow[40];
void main(){
 vec2 pos=(vUv-.5)*uSpan*vec2(resolution.x/resolution.y,1.);
 float fall=smoothstep(.11,1.,length(vec2((vUv.x-.49)*1.31,vUv.y-.5)));
 vec3 wall=mix(bg1,bg0,.11+fall*.84+.18*vUv.y);
 float h=pos.y-floorData.x;
 vec3 floorCol=mix(bg2,bg3,.19+.47*exp(-pos.x*pos.x*.054));
 vec3 col=mix(floorCol,wall,smoothstep(-1.79,1.82,h));
 col=mix(col,bg3,.125*exp(-.36*sq(pos.y+1.4)-.06*sq(pos.x)));
 float sum=0.;
 for(int i=0;i<40;i+=2){
   vec2 mark=shadow[i].xy;
   float height=mark.y-floorData.x;
   float f=1./(1.+.61*height);
   sum+=f*f*exp(-sq((pos.x-mark.x)*(.64+.63*f))-sq(h*(2.8+3.3*f)));
 }
 float dim=.72*(1.-exp(-.74*sum))+.114*exp(-.071*pos.x*pos.x-1.32*h*h);
 col*=1.-dim*vec3(1.03,1.15,.87);
 col+=bg2*sum*.088*exp(-33.*h*h);
 gl_FragColor=vec4(col,1.);
}
`

const finish =
  common +
  `
varying vec2 vUv;
uniform sampler2D solids,shell,sd,gd;
uniform vec3 shadow[40];
uniform float powAO;
float depth(vec2 p){
 return min(texture2D(sd,p).x,texture2D(gd,p).x);
}
vec3 read(vec2 p){
 return texture2D(sd,p).x<=texture2D(gd,p).x?texture2D(solids,p).rgb:texture2D(shell,p).rgb;
}
void main(){
 vec2 uv=vUv;
 vec2 px=1./resolution;
 vec3 color=read(uv);
 float d=depth(uv);
 float n=hash(vec3(gl_FragCoord.xy,1.));
 // A small aperture softens subpixel glints and far-side geometry.
 float z=14.-d*30.;
 float coc=min(3.,max(0.,abs(z-.58)-1.16)*.985*resolution.y/950.);
 vec2 ox=vec2(1.+coc,.0)*px,oy=vec2(.0,1.+coc)*px;
 vec3 adj=.25*(read(uv+ox)+read(uv-ox)+read(uv+oy)+read(uv-oy));
 color=mix(color,adj,(d<.99?.261:.147)+smoothstep(.02,1.53,coc)*.25*float(d<.99));
 if(d<.99){
   vec3 world=vec3((uv-.5)*uSpan*vec2(resolution.x/resolution.y,1.),z);
   vec3 key=normalize(vec3(-.55,.77,.58));
   float shade=0.;
   for(int i=0;i<40;i++){
     vec3 occluder=shadow[i]-world;
     float b=dot(occluder,key);
     float lateral=max(.001,dot(occluder,occluder)-b*b);
     shade+=smoothstep(.37,1.21,b)*exp(-lateral/(.211+.083*b*b))/(1.+.26*b*b);
   }
   color*=mix(vec3(1.),vec3(.58,.524,.63),1.-exp(-shade*.86));
   float ao=0.;
   float th=n*TAU;
   vec2 v=vec2(cos(th),sin(th));
   const int taps=16;
   for(int i=0;i<taps;i++){
     v=turn(2.399963)*v;
     float radius=.012+.315*sq((float(i)+n)/float(taps));
     vec2 o=v*(radius*resolution.y/uSpan)*px;
     float delta=(d-depth(uv+o))*30.;
     ao+=smoothstep(radius*.42,radius*2.2,delta)*(1.-smoothstep(.21,.89,delta));
   }
   color*=1.-powAO*ao/float(taps);
 }
 // Integrate a small halo around glints and dampen subpixel shimmer.
 vec3 halo=vec3(0.);
 vec2 stepper=vec2(1.,0.);
 for(int i=0;i<8;i++){
   stepper=turn(2.39996)*stepper;
   vec3 nearby=read(uv+stepper*(1.5+float(i)*1.14)*px);
   halo+=max(nearby-.81,vec3(0.));
 }
 color+=halo*.042;
 #ifdef SEA
 color+=halo*vec3(.02,.16,.128);
 #endif
 color+=.019*(n-.5);
 gl_FragColor=vec4(color,1.);
}
`

const toRGB = (c) => new T.Vector3(...[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255))
function target() {
  let rt = new T.WebGLRenderTarget(4, 4, { depthBuffer: true })
  rt.depthTexture = new T.DepthTexture(4, 4)
  return rt
}
function dispose(group) {
  group.traverse((child) => {
    if (child.geometry) child.geometry.dispose()
    if (child.material) child.material.dispose()
  })
}
export function stage(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
  })
  renderer.autoClear = false
  const camera = new T.OrthographicCamera(-5, 5, 5, -5, 1, 31)
  camera.position.z = 15
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const sceneRT = target(),
    shellRT = target()
  const low = matchMedia('(max-width: 700px)').matches
  const uniforms = {}
  const set = (name, value) => {
    if (uniforms[name]) uniforms[name].value = value
    else uniforms[name] = { value }
  }
  const shape = new T.PlaneGeometry(2, 2)
  const fullscreen = (frag, defs = {}) =>
    new T.Mesh(
      shape,
      new T.ShaderMaterial({
        uniforms,
        vertexShader: quad,
        fragmentShader: frag,
        depthWrite: false,
        depthTest: false,
        defines: defs,
      }),
    )
  const res = new T.Vector2(),
    shadow = Array.from({ length: 40 }, () => new T.Vector3())
  const plane = fullscreen(sky)
  const post = fullscreen(finish)
  const pointer = new T.Vector2(-8, -8)
  const floorData = new T.Vector2()
  set('resolution', res)
  set('pointer', pointer)
  set('energy', 0)
  set('shadow', shadow)
  set('floorData', floorData)
  set('solids', sceneRT.texture)
  set('shell', shellRT.texture)
  set('sd', sceneRT.depthTexture)
  set('gd', shellRT.depthTexture)
  set('under', sceneRT.texture)
  let path,
    sculpture,
    details,
    study,
    index = 0
  let width = 0,
    height = 0,
    span = 8,
    top = 0,
    bottom = 0
  const angle = new T.Euler(),
    wp = new T.Vector3(),
    axisX = new T.Vector3(1, 0, 0)
  function resize(w, h, dpr, margins = {}) {
    top = margins.top ?? 0
    bottom = margins.bottom ?? 0
    width = w
    height = h
    const factor = Math.min(
      dpr ?? Math.max(devicePixelRatio, 1.48),
      low ? 2.2 : 2,
      Math.sqrt((low ? 1550000 : 3800000) / (w * h)),
    )
    res.set(Math.round(width * factor), Math.round(height * factor))
    renderer.setSize(res.x, res.y, false)
    sceneRT.setSize(res.x, res.y)
    shellRT.setSize(res.x, res.y)
  }
  function choose(k) {
    if (path) {
      dispose(sculpture)
      dispose(details)
      path.tex.dispose()
    }
    index = k
    study = studies[k]
    path = makePath(k)
    set('frames', path.tex)
    study.bg.forEach((c, i) => set('bg' + i, toRGB(c)))
    set('powAO', k === 1 ? 0.66 : 1.03)
    post.material.defines = k === 1 ? { SEA: 1 } : {}
    post.material.needsUpdate = true
    details = makeGarden(k, uniforms, low)
    sculpture = makeShell(k, uniforms, low)
  }
  function render(seconds, x = 0, y = 0, force = 0, zoom = 1, focus = false) {
    const ratio = width / height
    const phase = (seconds / study.period) % 1
    const wave = phase * TAU
    const m = study.rotation,
      g = study.sway
    angle.set(
      m[0] + g[0] * Math.sin(wave * 2) + y,
      m[1] + g[1] * Math.sin(wave) + x,
      m[2] + g[2] * Math.sin(wave * 2),
    )
    const hover = Math.sin(wave * 3) * 0.069
    const visible = Math.max(height * 0.41, height - top - bottom)
    const frameHeight = study.span * (focus ? 1.055 : height / visible)
    const frameWidth = [8.91, 10.09, 8.49, 8.43, 9.12][index]
    span = Math.max(frameHeight, frameWidth / ratio) / zoom
    camera.top = span / 2
    camera.bottom = -span / 2
    camera.right = (span * ratio) / 2
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    const lift = focus ? 0.12 : (span * (bottom - top)) / (2 * height) + 0.11
    for (const mesh of [sculpture, details]) {
      mesh.rotation.copy(angle)
      mesh.position.set(0, lift + hover, 0)
    }
    let floor = Infinity
    for (let i = 0; i < 40; i++) {
      const u = i / 40,
        t = u * TAU
      wp.copy(path.centers[Math.round(u * 1024)])
      if (index === 0 || index === 3)
        wp.multiplyScalar(1 + (index === 0 ? 0.016 : 0.042) * Math.sin(t * 3 + 2 * wave))
      if (index === 1) wp.y += 0.21 * Math.sin(t * 3 - wave * 2)
      if (index === 4) wp.applyAxisAngle(axisX, (u < 0.5 ? 1 : -1) * 0.31 * Math.sin(wave))
      wp.applyEuler(angle)
      shadow[i].set(wp.x, wp.y + lift + hover, wp.z)
      floor = Math.min(floor, wp.y)
    }
    floorData.set(floor + lift - [1.1, 1.44, 1.31, 1.03, 1.11][index], 0)
    set('uSpan', span)
    set('phase', phase)
    set('energy', force)
    renderer.setRenderTarget(sceneRT)
    renderer.clear()
    renderer.render(plane, screen)
    renderer.render(details, camera)
    renderer.setRenderTarget(shellRT)
    renderer.clear()
    renderer.render(sculpture, camera)
    renderer.setRenderTarget(null)
    renderer.render(post, screen)
  }
  return { choose, resize, render, pointer, renderer }
}
