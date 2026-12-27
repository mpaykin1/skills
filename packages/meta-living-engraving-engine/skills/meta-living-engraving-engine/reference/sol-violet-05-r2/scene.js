(() => {
  'use strict';
  const T = THREE;
  const canvas = document.querySelector('canvas');
  const output = document.querySelector('output');
  const parameters = new URLSearchParams(location.search);
  const compact = Boolean(window.VIOLET_COMPACT);
  const seed = (Number(parameters.get('seed') ?? 45173) || 0) >>> 0;
  const world = VioletForest.generate(seed, DONORS);
  const renderer = new T.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer:true, powerPreference: 'high-performance'});
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(54, 1, .06, 180);
  const vector = (x,y,z) => new T.Vector3(x,y,z);
  const target = vector(0,4.1,-.4);
  const orbit = new T.Spherical().setFromVector3(vector(1.8,2.45,13).sub(target));
  const dark = new T.Color('#0c0a1c');
  const key = vector(-.53,.35,-.77).normalize();
  const time = {value:0}, mask = {value:0}, audit={value:0}, auditId={value:1};
  scene.background = dark;

  const noise = `
    float hash(vec3 p){p=fract(p*.3183099+vec3(.11,.41,.19));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float noise(vec3 p){
      vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
    }
    vec3 atmosphere(vec3 d) {
      float halo=pow(max(dot(d,normalize(vec3(-.18,.12,-1.))),0.),10.);
      float blue=pow(max(dot(d,normalize(vec3(.73,.31,-.5))),0.),7.);
      float sky=pow(max(d.y,0.),.5);
      return mix(vec3(.055,.039,.115),vec3(.019,.019,.064),sky)
        + vec3(.46,.249,.74)*halo + vec3(.064,.17,.38)*blue;
    }`;
  const bend = `
    vec3 wind(vec3 f,float t){
      if(f.z>.5){
        t*=.87;
        float lag=.31*sin(f.y*1.73), gust=.73+.17*sin(.36*t-lag)+.10*sin(.57*t+lag);
        float a=t*(.64+.11*sin(f.y))+f.y+.22*sin(.41*t+lag);
        return f.x*gust*vec3(.115*sin(a),.038*sin(a*.83+1.1),.054*cos(a*.71+f.y*.4));
      }
      float a=t*1.32+f.y;
      return f.x*vec3(.077*sin(a),0.,.035*cos(a*.72+f.y*.4));
    }`;

  function surface(type) {
    return new T.ShaderMaterial({
      side: type === 1 ? T.DoubleSide : T.FrontSide,
      uniforms: {time, mask, audit, auditId, type: {value:type}, sun: {value:key}},
      vertexShader: `
        attribute vec3 grain,flow;
        uniform float time;
        varying vec3 p,n,g; varying float cut;
        ${bend}
        void main(){
          vec3 pos=position+wind(flow,time);
          p=(modelMatrix*vec4(pos,1.)).xyz; n=normalize(mat3(modelMatrix)*normal);
          g=grain; cut=flow.z*.5; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader: `
        uniform float type, mask, audit, auditId;
        uniform vec3 sun;
        varying vec3 p,n,g; varying float cut;
        ${noise}
        vec3 relief(vec3 N,float h,float strength){
          vec3 dx=dFdx(p),dy=dFdy(p);
          vec3 a=cross(dy,N),b=cross(N,dx);
          float d=dot(dx,a);
          vec3 grad=sign(d)*(a*dFdx(h)+b*dFdy(h))/max(abs(d),.0000001);
          return normalize(N-clamp(grad,vec3(-2.),vec3(2.))*strength);
        }
        void main(){
          if(audit==1.){
            float d=floor(gl_FragCoord.z*65535.+.5);
            gl_FragColor=vec4(floor(d/256.)/255.,mod(d,256.)/255.,auditId/255.,1.);return;
          }
          if(mask>.5){gl_FragColor=vec4(1.);return;}
          vec3 N=normalize(gl_FrontFacing?n:-n), ray=p-cameraPosition;
          float dist=length(ray), rock=noise(p*vec3(1.9,.68,1.9));
          float damp=(1.-smoothstep(.15,2.75,p.y)) * smoothstep(.35,.69,noise(p*vec3(.84,.68,.84)));
          float shade=1.-smoothstep(.24,.79,dot(N,sun));
          vec3 color;
          float rough=.72;
          if(type==0.){
            vec3 q=g*vec3(4.1,4.1,.47);
            q.xy+=.39*vec2(noise(q*.67),noise(q*.8+7.));
            float plates=noise(q), pits=noise(q*vec3(2.7,2.7,2.1));
            float crack=1.-smoothstep(.022,.092,abs(plates-.48));
            vec3 fine=q*vec3(5.8,5.8,3.8);
            float aa=1.-smoothstep(.12,.8,max(length(dFdx(fine)),length(dFdy(fine))));
            float fiber=(noise(fine)-.5)*aa;
            float h=.047*plates-.034*crack+.023*pits+.022*fiber;
            float fresh=smoothstep(.78,.99,cut);
            float age=(1.-fresh)*mix(.70,1.,noise(p*.19));
            float humidity=damp*(1.-fresh);
            float recess=smoothstep(.24,.68,crack)*smoothstep(.29,.68,pits);
            float moss=smoothstep(.025,.23, humidity*shade*recess*age);
            if(audit==2.){gl_FragColor=vec4(humidity,shade,recess,age);return;}
            if(audit==3.){gl_FragColor=vec4(moss,fresh,age,1.);return;}
            color=mix(vec3(.105,.067,.083),vec3(.30,.213,.239),plates*.69+pits*.31);
            color*=1.-.51*crack;
            color=mix(color,vec3(.13,.27,.104)*(.62+.85*pits+.25*fiber),moss);
            float growth=.5+.5*sin(length(g.xy-vec2(floor(g.x+.5),0.))*176.+2.5*pits);
            color=mix(color,mix(vec3(.39,.235,.141),vec3(.65,.439,.251),growth),fresh);
            h+=moss*(.019*pits+.018*fiber);
            rough=mix(.83,.46,damp*.54+pits*.24);
            N=relief(N,h,.81);
          }else if(type==1.){
            float vein=1.-smoothstep(.009,.038,abs(g.y));
            float mottling=noise(p*9.);
            color=mix(vec3(.056,.079,.089),vec3(.204,.254,.304),mottling*.68+vein*.26);
          }else{
            float tread=1.-smoothstep(.6,2.6,abs(p.x+.63*sin(p.z*.37)));
            float gravel=noise(p*13.), chips=noise(p*5.1);
            float aa=1.-smoothstep(.2,1.,max(length(dFdx(p)),length(dFdy(p)))*13.);
            float h=.22*rock+.084*chips+.029*gravel*aa;
            color=mix(vec3(.062,.065,.091),vec3(.132,.116,.144),chips*.72+rock*.28);
            color=mix(color,vec3(.151,.123,.14)*(.66+.48*rock),tread*.81);
            color=mix(color,vec3(.081,.132,.10),damp*.46*(1.-tread));
            N=relief(N,h,.64);
          }
          float rim=pow(1.-abs(dot(N,normalize(ray))),2.8);
          float light=max(0.,dot(N,sun));
          vec3 fill=vec3(.69,.76,1.)*(.61+.22*N.y)+vec3(.55,.35,.78)*light;
          float glint=pow(max(0.,dot(N,normalize(sun-normalize(ray)))),28.)*(1.-rough);
          vec3 lit=color*fill + vec3(.027,.024,.047)*max(0.,dot(N,normalize(vec3(.45,.5,1.)))) + vec3(.18,.13,.34)*rim*(.23+.68*light) + glint*vec3(.19,.12,.30);
          vec3 fog=atmosphere(normalize(ray));
          float scatter=1.-exp(-dist*.034*(.67+.69*exp(-max(p.y,0.)*.22)));
          gl_FragColor=vec4(mix(lit,fog,scatter*.86),1.);
        }`
    });
  }

  const sky = new T.Mesh(new T.SphereGeometry(115,36,20), new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false,
    vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      uniform float mask;varying vec3 ray;${noise}
      void main(){
        vec3 d=normalize(ray), haze=atmosphere(d);
        float clouds=noise(d*8.+vec3(1.7,4.2,0.))*.7+noise(d*18.)*.3;
        haze*=.74+.33*clouds;
        gl_FragColor=vec4(mask>.5?vec3(0.):haze,1.);
      }`, uniforms:{mask}
  }));
  sky.renderOrder = -10;
  scene.add(sky);
  const wood = surface(0), leaf = surface(1), earth = surface(2);
  const ground = new T.PlaneGeometry(100,100,100,100).rotateX(-Math.PI/2);
  const terrain = ground.attributes.position;
  for (let j = 0; j < terrain.count; j++) {
    terrain.setY(j,VioletForest.terrainVertex(Math.round(terrain.getX(j)),Math.round(terrain.getZ(j))));
  }
  ground.computeVertexNormals();
  const terrainMesh = new T.Mesh(ground,earth);
  scene.add(terrainMesh);
  const selectable = [];
  function add(batch, material) {
    const mesh = new T.Mesh(VioletForest.geometry(batch, compact),material);
    selectable.push(mesh);
    scene.add(mesh);
    return mesh;
  }
  world.grove.forEach(tree => { tree.mesh=add(tree.wood,wood); });
  const arch = add(world.arch,wood), foliage = add(world.leaves,leaf);
  const vineSurface = VioletForest.geometry(world.vines,compact);
  const vineGroups = VioletForest.vineLod(world.vines,vineSurface);
  const vines = new T.Group();
  for (const group of vineGroups) {
    const mesh = new T.Mesh(group.buffer,wood);
    selectable.push(mesh);
    vines.add(mesh);
  }
  scene.add(vines);

  function positionCamera() {
    camera.position.setFromSpherical(orbit).add(target);
    camera.lookAt(target);
  }
  function resize() {
    const w=innerWidth, h=innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.4));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize',resize);
  resize();
  positionCamera();

  const pointers = new Map();
  const pointer = event => new T.Vector2(event.clientX,event.clientY);
  const constrain = () => {
    orbit.phi=T.MathUtils.clamp(orbit.phi,.06,Math.PI-.08);
    orbit.radius=T.MathUtils.clamp(orbit.radius,.55,74);
  };
  canvas.addEventListener('pointerdown', event => {
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId,pointer(event));
  });
  canvas.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId)) return;
    const now=pointer(event), before=pointers.get(event.pointerId);
    if (pointers.size===2) {
      const other=[...pointers].find(([id])=>id!==event.pointerId)[1];
      orbit.radius*=Math.max(1,before.distanceTo(other))/Math.max(1,now.distanceTo(other));
    } else if (pointers.size===1) {
      orbit.theta-=.007*(now.x-before.x);
      orbit.phi-=.007*(now.y-before.y);
    }
    pointers.set(event.pointerId,now);
    constrain();
    positionCamera();
  });
  for (const evt of ['pointerup','pointercancel','lostpointercapture']) {
    canvas.addEventListener(evt,event=>pointers.delete(event.pointerId));
  }
  canvas.addEventListener('wheel',event=>{
    event.preventDefault();
    orbit.radius*=Math.exp(Math.sign(event.deltaY)*Math.min(Math.abs(event.deltaY),180)*.0025);
    constrain();
    positionCamera();
  },{passive:false});
  const raycaster=new T.Raycaster();
  canvas.addEventListener('dblclick',event=>{
    raycaster.setFromCamera(new T.Vector2(event.clientX/innerWidth*2-1,1-event.clientY/innerHeight*2),camera);
    const hit=raycaster.intersectObjects(selectable,false)[0];
    if (hit) {
      const eye=camera.position.clone().sub(hit.point);
      target.copy(hit.point);
      orbit.setFromVector3(eye);
      orbit.radius=Math.min(orbit.radius,3);
      constrain();
      positionCamera();
    }
  });

  let frozen=parameters.has('probe'), lost=false, frames=0;
  const start=performance.now();
  function draw(t) {
    time.value=t;
    for (const group of vineGroups) {
      const distance=group.bounds.distanceToPoint(camera.position);
      const threshold=group.buffer.index===group.far?16:18;
      group.buffer.setIndex(compact&&distance>threshold?group.far:group.near);
    }
    sky.position.copy(camera.position);
    renderer.render(scene,camera);
    frames++;
  }
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    lost=true;
    output.textContent='Восстанавливается 3D‑контекст…';
    output.hidden=false;
  });
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;output.hidden=true;});
  renderer.setAnimationLoop(now=>{if(!frozen&&!lost)draw((now-start)/1000);});

  window.violetForest = {
    seed, compact, world, camera, renderer, terrainMesh, arch, vines, foliage, selectable, vineGroups,
    diagnostics(mode,id=1){audit.value=mode;auditId.value=id;sky.visible=mode===0;
      terrainMesh.visible=mode===0;scene.background=mode===0?dark:new T.Color(0);
    },
    get frames(){return frames;},
    height:VioletForest.height,
    freeze(){frozen=true;},
    look(eye, center){target.fromArray(center);orbit.setFromVector3(vector(...eye).sub(target));positionCamera();},
    draw,
    mask(on){mask.value=Number(on);},
    isolate(id){
      world.grove.forEach(tree=>{tree.mesh.visible=id===undefined||id===tree.id;});
      arch.visible=id===undefined||id==='arch';
      vines.visible=foliage.visible=id===undefined;
      terrainMesh.visible=id===undefined;
    }
  };
  draw(0);
})();
