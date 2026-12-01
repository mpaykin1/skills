import assert from 'node:assert/strict';
import * as THREE from 'three';
import { BatchedRenderer } from 'three.quarks';
import RAPIER from '@dimforge/rapier3d-compat';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { MaxRectsPacker } from 'maxrects-packer';
import { init, NavMeshQuery } from 'recast-navigation';
import { generateSoloNavMesh } from 'recast-navigation/generators';
import { Document, NodeIO } from '@gltf-transform/core';
import { validateBytes } from 'gltf-validator';
import sharp from 'sharp';

assert.equal(THREE.REVISION, '180');
const scene = new THREE.Scene();
const batch = new BatchedRenderer();
scene.add(batch);
batch.update(1 / 60);
assert.equal(batch.parent, scene);

const plane = new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2);
const positions = plane.attributes.position.array;
const triangles = plane.index.array;
await init();
const nav = generateSoloNavMesh(positions, triangles);
assert.equal(nav.success, true, nav.error);
const query = new NavMeshQuery(nav.navMesh);
const route = query.computePath({ x: -2, y: 0, z: 0 }, { x: 2, y: 0, z: 0 });
assert.equal(route.success, true, route.error?.name);
assert.ok(route.path.length >= 2);
query.destroy();
nav.navMesh.destroy();

await RAPIER.init();
const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
world.createCollider(RAPIER.ColliderDesc.trimesh(positions, Uint32Array.from(triangles)));
const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 2, 0));
world.createCollider(RAPIER.ColliderDesc.ball(0.5), body);
for (let frame = 0; frame < 120; frame++) world.step();
assert.ok(Math.abs(body.translation().y - 0.5) < 0.02);
world.free();

const geometry = new Uint8Array(positions.buffer);
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const compressed = MeshoptEncoder.encodeVertexBuffer(geometry, 4, 12);
const decoded = new Uint8Array(geometry.length);
MeshoptDecoder.decodeVertexBuffer(decoded, 4, 12, compressed);
assert.deepEqual(decoded, geometry);

const atlas = new MaxRectsPacker(64, 64, 1);
atlas.add(16, 16, {});
atlas.add(32, 32, {});
assert.equal(atlas.bins.length, 1);
assert.equal(atlas.bins[0].rects.length, 2);

const doc = new Document();
const buffer = doc.createBuffer();
const position = doc.createAccessor().setType('VEC3').setArray(positions).setBuffer(buffer);
const index = doc.createAccessor().setType('SCALAR').setArray(triangles).setBuffer(buffer);
const primitive = doc.createPrimitive().setAttribute('POSITION', position).setIndices(index);
const mesh = doc.createMesh().addPrimitive(primitive);
doc.createScene().addChild(doc.createNode().setMesh(mesh));
const report = await validateBytes(await new NodeIO().writeBinary(doc));
assert.equal(report.issues.numErrors, 0, JSON.stringify(report.issues));
const pixel = await sharp({ create: { width: 1, height: 1, channels: 3, background: '#07a' } }).png().toBuffer();
assert.equal((await sharp(pixel).metadata()).format, 'png');
console.log('OK: Three r180 + Quarks batch, shared Three topology in Recast and Rapier, meshoptimizer round trip, atlas packing, GLB validation and sharp.');
