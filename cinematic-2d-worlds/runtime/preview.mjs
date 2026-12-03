import * as THREE from "three";
import { EffectComposer, RenderPass } from "postprocessing";
import { N8AOPostPass } from "n8ao";
import { installFoundationFX } from "./foundation-effects.mjs";
import { makePuddles } from "./wet-street.mjs";
import { makeStreetArt } from "./street-art.mjs";
import lookModules from "virtual:look";

const canvas = document.querySelector("#view");
const failure = document.querySelector("#failure");
const fail = message => {
  failure.textContent = message;
  failure.hidden = false;
};

async function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#15293b");
  scene.fog = new THREE.FogExp2("#192f43", 0.026);
  scene.add(new THREE.HemisphereLight("#bdd7fa", "#ad7465", 2));
  const art = await makeStreetArt();
  const far = art.far.map(map => new THREE.MeshStandardMaterial({ map, roughness: 0.94 }));
  const near = art.near.map(map => new THREE.MeshStandardMaterial({
    map, roughness: 0.94, emissiveMap: map, emissive: "#ffffff", emissiveIntensity: 0.34
  }));
  const unitBox = new THREE.BoxGeometry();
  const signPlane = new THREE.PlaneGeometry();
  const addMesh = (geometry, material, position, size) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.scale.set(...size);
    scene.add(mesh);
    return mesh;
  };

  const chunk = CINEMATIC_SCENE.chunks[0];
  // Group the existing facade study by material to submit one draw per texture.
  for (const [layer, materials] of [["Far", far], ["Mid", near]]) {
    for (const [index, material] of materials.entries()) {
      const buildings = chunk.assets.filter(asset => asset.layer === layer && asset.material === index);
      const batch = new THREE.InstancedMesh(unitBox, material, buildings.length);
      const transform = new THREE.Object3D();
      buildings.forEach(({ position: [x, y, z], size: [w, h, d] }, instance) => {
        transform.position.set(x + w / 2, y + h / 2, z - d / 2);
        transform.scale.set(w, h, d);
        transform.updateMatrix();
        batch.setMatrixAt(instance, transform.matrix);
      });
      scene.add(batch);
    }
  }
  const street = addMesh(signPlane, new THREE.MeshStandardMaterial({
    map: art.street, color: "#8e9aa7", roughness: 0.26
  }), [0, 0, -2], [150, 20, 1]);
  street.rotation.x = -Math.PI / 2;
  const reflection = makePuddles();
  scene.add(reflection);
  const mist = chunk.ambientEvents.filter(event => event.event === "steam").map(({ position }) => {
    const volume = new THREE.Group();
    volume.position.set(...position);
    const bounds = new THREE.Mesh(unitBox, far[0]);
    bounds.scale.set(6, 5, 2);
    bounds.position.y = 2.5;
    volume.add(bounds);
    const effect = installFoundationFX(THREE, volume, { mist: true, energy: false, shards: false });
    volume.remove(bounds);
    scene.add(volume);
    return effect;
  });
  const lamps = chunk.lights.map(({ position, color, intensity }) => {
    const light = new THREE.PointLight(color, intensity, 11);
    light.position.set(...position);
    scene.add(light);
    const [x, y, z] = position;
    const pole = new THREE.MeshStandardMaterial({ color: "#35424e", roughness: 0.6 });
    addMesh(unitBox, pole, [x, y / 2, z], [0.11, y, 0.11]);
    addMesh(unitBox, new THREE.MeshBasicMaterial({ color }), [x, y, z], [0.45, 0.13, 0.2]);
    return { light, intensity };
  });

  const perspective = new THREE.PerspectiveCamera(54, 1, 0.1, 110);
  const ortho = new THREE.OrthographicCamera(-8, 8, 5, -5, 0.1, 110);
  const composer = new EffectComposer(renderer, { multisampling: 0, frameBufferType: THREE.HalfFloatType });
  const renderPass = new RenderPass(scene, perspective);
  const ao = new N8AOPostPass(scene, perspective);
  ao.setQualityMode("Low");
  ao.configuration.halfRes = true;
  ao.configuration.aoRadius = 1.8;
  ao.configuration.intensity = 3;
  ao.configuration.transparencyAware = false;
  composer.addPass(renderPass);
  composer.addPass(ao);
  // LOOK layer: modules from runtime/look/ (see look/README.md). Old scene stays untouched; modules add layers on top.
  const look = { shared: {}, passes: [], cameraOverride: null, hideRain: false };
  const lookCtx = {
    THREE, scene, renderer, composer, chunk, canvas, look,
    get camera() { return camera; },
    get tier() { return tier; },
    addPass(pass) { composer.addPass(pass); look.passes.push(pass); return pass; }
  };
  const looks = [];
  for (const mod of [...lookModules].sort((a, b) => (a.order ?? 50) - (b.order ?? 50))) {
    try { looks.push({ id: mod.id, api: (await mod.install(lookCtx)) || {} }); }
    catch (error) { console.error(`LOOK ${mod.id} failed`, error); }
  }
  canvas.dataset.look = looks.map(l => l.id).join(",");
  const rain = document.querySelector("#rain");
  const context = rain.getContext("2d");
  const drops = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random(), speed: 0.4 + Math.random() }));
  const profiles = [
    { label: "низкое", resolution: 0.65, drops: 45, ao: false },
    { label: "среднее", resolution: 1, drops: 90, ao: false },
    { label: "высокое", resolution: 1.5, drops: 150, ao: true }
  ];
  const quality = document.querySelector("#quality");
  const projection = document.querySelector("#projection");
  const keys = new Set();
  const held = new Map();
  const rail = chunk.cameraRail;
  const [left, height, depth] = rail[0].position;
  const right = rail.at(-1).position[0];
  let camera = perspective;
  const capable = renderer.extensions.has("EXT_color_buffer_float");
  const maxTier = capable ? 2 : 1;
  let tier = matchMedia("(pointer: coarse)").matches ? 1 : maxTier;
  let target = 0;
  let position = 0;
  let velocity = 0;
  let drag;
  let slow = 0;
  let previous = performance.now();
  let width, screenHeight;

  function resize() {
    width = canvas.clientWidth;
    screenHeight = canvas.clientHeight;
    const aspect = width / Math.max(1, screenHeight);
    const ratio = Math.min(devicePixelRatio || 1, profiles[tier].resolution);
    perspective.fov = aspect < 1 ? 65 : 54;
    perspective.aspect = aspect;
    perspective.updateProjectionMatrix();
    ortho.left = -6 * aspect;
    ortho.right = 6 * aspect;
    ortho.updateProjectionMatrix();
    renderer.setPixelRatio(ratio);
    composer.setSize(width, screenHeight);
    rain.width = Math.max(1, Math.round(width * ratio));
    rain.height = Math.max(1, Math.round(screenHeight * ratio));
    for (const { api } of looks) api.resize?.(width, screenHeight);
  }

  function chooseTier(next) {
    tier = next;
    reflection.visible = tier === 2;
    for (const effect of mist) effect.root.visible = tier > 0;
    slow = 0;
    quality.textContent = ["◇", "◈", "◆"][tier];
    quality.title = `Качество: ${profiles[tier].label}`;
    quality.setAttribute("aria-label", quality.title);
    resize();
  }
  function setProjection() {
    camera = camera === perspective ? ortho : perspective;
    projection.setAttribute("aria-pressed", String(camera === ortho));
    ao.camera = camera;
    renderPass.mainCamera = camera;
  }
  quality.onclick = () => chooseTier((tier + 1) % (maxTier + 1));
  projection.onclick = setProjection;
  addEventListener("resize", resize);
  addEventListener("blur", () => { keys.clear(); held.clear(); drag = undefined; });
  addEventListener("keydown", event => {
    if (["ArrowLeft", "ArrowRight", "KeyA", "KeyD"].includes(event.code)) {
      event.preventDefault();
      keys.add(event.code);
    }
  });
  addEventListener("keyup", event => keys.delete(event.code));
  for (const button of document.querySelectorAll("[data-direction]")) {
    button.addEventListener("pointerdown", event => {
      held.set(event.pointerId, Number(button.dataset.direction));
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener("lostpointercapture", event => held.delete(event.pointerId));
  }
  canvas.addEventListener("pointerdown", event => {
    drag = { x: event.clientX, origin: target, id: event.pointerId };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", event => {
    if (drag?.id === event.pointerId) target = drag.origin - (event.clientX - drag.x) * 0.045;
  });
  canvas.addEventListener("lostpointercapture", event => {
    if (drag?.id === event.pointerId) drag = undefined;
  });

  function drawRain(dt) {
    context.clearRect(0, 0, rain.width, rain.height);
    context.strokeStyle = "#a6d5e638";
    context.beginPath();
    for (let i = 0; i < profiles[tier].drops; i++) {
      const drop = drops[i];
      drop.y = (drop.y + dt * drop.speed * 0.65) % 1;
      drop.x = (drop.x - dt * 0.07 * drop.speed + 1) % 1;
      const x = drop.x * rain.width;
      const y = drop.y * rain.height;
      context.moveTo(x, y);
      context.lineTo(x - 3, y + 13 * drop.speed);
    }
    context.stroke();
  }

  function frame(now) {
    if (renderer.getContext().isContextLost()) return;
    const elapsed = (now - previous) / 1000;
    previous = now;
    const dt = Math.min(elapsed, 0.05);
    slow = elapsed > 1 / 30 ? slow + dt : Math.max(0, slow - dt * 2);
    if (slow > 2 && tier > 0) chooseTier(tier - 1);
    const inputs = [...held.values()];
    const direction = Number(keys.has("ArrowRight") || keys.has("KeyD") || inputs.includes(1))
      - Number(keys.has("ArrowLeft") || keys.has("KeyA") || inputs.includes(-1));
    target = THREE.MathUtils.clamp(target + direction * dt * 8, left, right);
    // Exact critically damped step, carried over from the Canvas environment camera.
    const decay = Math.exp(-5.5 * dt);
    const error = position - target;
    const correction = velocity + 5.5 * error;
    position = target + (error + correction * dt) * decay;
    velocity = (velocity - 5.5 * correction * dt) * decay;
    camera.position.set(position, height, depth);
    camera.lookAt(position, height - 0.8, 0);
    for (const [index, { light, intensity }] of lamps.entries()) {
      light.intensity = intensity * (0.96 + 0.04 * Math.sin(now * 0.0017 + index * 1.9));
    }
    if (tier > 0) for (const effect of mist) effect.update(now / 1000);
    const t = now / 1000;
    for (const { api } of looks) api.update?.(dt, t);
    if (look.cameraOverride) look.cameraOverride(camera, dt, t, position);
    ao.enabled = profiles[tier].ao;
    if (profiles[tier].ao || look.passes.length) composer.render(dt);
    else renderer.render(scene, camera);
    if (look.hideRain) context.clearRect(0, 0, rain.width, rain.height);
    else drawRain(dt);
    canvas.dataset.frame = "ready";
    canvas.dataset.ao = String(profiles[tier].ao);
    canvas.dataset.cameraX = position.toFixed(3);
    requestAnimationFrame(frame);
  }

  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    fail("Рендеринг приостановлен. Восстановление графического контекста…");
  });
  canvas.addEventListener("webglcontextrestored", () => location.reload(), { once: true });
  chooseTier(tier);
  requestAnimationFrame(frame);
}

start().catch(error => {
  console.warn("WebGL2 preview unavailable", error);
  const fallback = document.createElement("iframe");
  fallback.title = "Orbit Street · резервная атмосферная сцена";
  fallback.sandbox = "allow-scripts";
  fallback.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0";
  fallback.srcdoc = CINEMATIC_FALLBACK;
  document.body.append(fallback);
});
