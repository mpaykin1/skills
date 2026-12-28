// Independent local WebGL views. The route camera, scene lights and rain are not modified.
export function makeSolDetailProof(T, renderer, root, vegetation, samples, zones, sources, waterLevel) {
  const photo = new T.Scene();
  photo.background = new T.Color(0x171b20);
  const hemi = new T.HemisphereLight(0xffffff,0x777777,1.15);
  const key = new T.DirectionalLight(0xfff8ef,2.1);
  const fill = new T.DirectionalLight(0xe7efff,.54);
  const camera = new T.PerspectiveCamera(40,1,.025,12);
  const objects = new T.Group();
  photo.add(hemi,key,fill,objects);
  const offscreen = new T.WebGLRenderTarget(320,320);
  const rgba = new Uint8Array(320 * 320 * 4);
  const proofCanvas = document.createElement('canvas');
  proofCanvas.width = proofCanvas.height = 320;
  const context = proofCanvas.getContext('2d');
  const image = context.createImageData(320,320);
  const factorMaterial = new T.PointsMaterial({size:.017,vertexColors:true,depthTest:false});
  const factorGeometry = new T.BufferGeometry();
  const factors = new T.Points(factorGeometry,factorMaterial);
  factors.renderOrder = 1;
  photo.add(factors);

  const target = (point, normal, size) => ({point,normal,size});
  const pick = (filter, rank) => samples.filter(filter).sort((a,b) => rank(b) - rank(a))[0];
  const soil = pick(q => !q.fresh && q.recess > .28 && q.moisture > .23 && q.surfaceNormal[1] >= -.15,
    q => q.recess*q.moisture*q.shade);
  const growth = pick(q => q.accepted, q => q.score + (q.zone === 'arcade pier 1' ? .55 : 0));
  const dry = pick(q => !q.accepted && q.moisture < .22, q => q.recess - q.shade*.5);
  const fresh = pick(q => q.fresh, q => q.exposureM);
  const open = pick(q => !q.accepted && !q.fresh && q.shade < .75, q => q.moisture);
  const wood = pick(q => q.zone === 'flooded ticket kiosk', q => q.moisture);
  const stone = pick(q => q.zone === 'arcade pier 1', q => q.moisture);
  const views = {};
  for (const [name, q] of Object.entries({growth,dry,fresh,open,wood,stone,soil})) {
    if (q) views[name] = target(q.point,q.surfaceNormal,name === 'growth' ? .35 : .49);
  }
  for (const [i, zone] of zones.filter(q => q.mounts?.length).entries()) {
    const [x,y,z] = zone.mounts[0].point;
    views['anchor-'+i] = target([x,y-.17,z], [x < 0 ? 1 : -1,.20,.16], .86);
  }
  const mount = zones.find(q => q.name.endsWith('cluster 1'))?.mounts?.[1];
  if (mount) views.wind = target([mount.point[0],mount.point[1]-.95,mount.point[2]+.15],[1,.02,.18],1.55);
  const candidates = sources.filter(q => q.receiver.startsWith('Broken') && q.surfaceNormal[1] > .95);
  for (const [i,source] of candidates.entries()) {
    const view = target(source.point,[.12,.98,.14],.43);
    view.receiver = source.receiver;
    views['runoff-'+i] = view;
  }
  if (candidates.length) views.runoff = views['runoff-2'] ?? views['runoff-0'];

  function factorLayer(view, field) {
    const p = new T.Vector3().fromArray(view.point);
    const positions = [];
    const colors = [];
    for (const row of samples) {
      const q = new T.Vector3().fromArray(row.point);
      if (q.distanceToSquared(p) > view.size ** 2) continue;
      const value = field === 'accepted' ? +row.accepted : +row[field];
      if (!Number.isFinite(value)) continue;
      positions.push(...q.toArray());
      colors.push(.12 + .88 * value,.16 + .55 * (1 - Math.abs(value - .5)*2),.18 + .82 * (1 - value));
    }
    factorGeometry.setAttribute('position', new T.Float32BufferAttribute(positions,3));
    factorGeometry.setAttribute('color', new T.Float32BufferAttribute(colors,3));
    factorGeometry.computeBoundingSphere();
    return positions.length/3;
  }

  function capture(name, {factor, organicsOnly = false, receiverOnly = false, orbit = 0} = {}) {
    const view = views[name];
    if (!view) throw Error('Missing SOL local view: '+name);
    const position = new T.Vector3().fromArray(view.point);
    const normal = new T.Vector3().fromArray(view.normal).normalize().applyAxisAngle(camera.up,orbit);
    camera.position.copy(position).addScaledVector(normal,view.size / .68);
    camera.far = view.size * 4.2;
    camera.lookAt(position);
    camera.updateProjectionMatrix();
    key.position.copy(position).addScaledVector(normal,3).add(new T.Vector3(.36,1.8,.18));
    key.target.position.copy(position);
    key.target.updateMatrixWorld();
    fill.position.copy(position).add(new T.Vector3(-.7,.25,.8));
    fill.target.position.copy(position);
    fill.target.updateMatrixWorld();
    const bounds = new T.Box3().setFromCenterAndSize(position,new T.Vector3().setScalar(view.size * 3));
    root.updateMatrixWorld(true);
    root.traverseVisible(source => {
      if (!source.isMesh || source.isInstancedMesh || source.material?.isShaderMaterial ||
          source.material?.transparent || source.material?.isMeshBasicMaterial ||
          (organicsOnly && source.parent !== vegetation) ||
          (receiverOnly && view.receiver && source.name !== view.receiver)) return;
      if (!new T.Box3().setFromObject(source).intersectsBox(bounds)) return;
      const copy = new T.Mesh(source.geometry,source.material);
      copy.matrix.copy(source.matrixWorld);
      copy.matrixAutoUpdate = false;
      objects.add(copy);
    });
    factors.visible = !!factor;
    const factorSamples = factor ? factorLayer(view,factor) : 0;
    const previousTarget = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(offscreen);
      renderer.clear();
      renderer.render(photo,camera);
      renderer.readRenderTargetPixels(offscreen,0,0,320,320,rgba);
    } finally {
      renderer.setRenderTarget(previousTarget);
      objects.clear();
    }
    for (let y=0;y<320;y++) image.data.set(rgba.subarray((319-y)*1280,(320-y)*1280),y*1280);
    context.putImageData(image,0,0);
    const metersPerPixel = (2 * camera.position.distanceTo(position) * Math.tan(camera.fov*Math.PI/360))/320;
    return {image:proofCanvas.toDataURL('image/png').split(',')[1], point:view.point, camera:camera.position.toArray(),
      metersPerPixel, factorSamples, waterLevel};
  }
  return {capture, names:() => Object.keys(views)};
}
