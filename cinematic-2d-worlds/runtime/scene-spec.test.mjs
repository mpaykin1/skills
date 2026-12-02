import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { importLdtk } from "./scene-spec.mjs";

const fixture = () => JSON.parse(readFileSync(new URL("./street.ldtk.json", import.meta.url)));

test("the street export retains depth layers, rail limits, lights and steam", () => {
  const { chunks: [street] } = importLdtk(fixture());
  assert.equal(street.assets.length, 39);
  assert.deepEqual([...new Set(street.assets.map(asset => asset.layer))], ["Far", "Mid"]);
  assert.deepEqual(street.cameraRail.map(node => node.position), [[-34, 4.1875, 14], [34, 4.1875, 14]]);
  assert.equal(street.lights.length, 7);
  assert.equal(street.ambientEvents.filter(event => event.event === "steam").length, 3);
});

test("entity position uses level origin, layer offsets, pivot and Y-up coordinates", () => {
  const project = fixture();
  const level = project.levels[0];
  const layer = level.layerInstances[0];
  layer.__pxTotalOffsetX = 16;
  layer.__pxTotalOffsetY = 32;
  layer.entityInstances[0].__pivot = [0.5, 0.5];
  assert.deepEqual(importLdtk(project).chunks[0].cameraRail[0].position, [-33.5, 1.6875, 14]);
});

test("unresolved portal destinations and missing external levels fail the build", () => {
  const project = fixture();
  const level = project.levels[0];
  const portal = level.layerInstances[0].entityInstances[0];
  portal.__identifier = "Portal";
  portal.fieldInstances.push({ __identifier: "Destination", __value: "Missing" });
  assert.throws(() => importLdtk(project), /Unknown portal destination Missing/);
  level.layerInstances = null;
  assert.throws(() => importLdtk(project), /Embed LDtk level OrbitStreet/);
});
