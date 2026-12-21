// Run the same building recipes as the browser. Only the visual layers are
// streamed; keep collision heights alongside the corresponding map records.
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { parseTerrain, makeHeight } from '../src/data.js';
import { applyGrades } from '../src/grades.js';
import { loadSpecs } from '../src/bldg/index.js';
import { buildBuildings } from '../src/buildings.js';
import { SKIP_IDS } from '../src/landmarks.js';
import { makeCollision } from '../src/collision.js';
import { finish } from '../src/steps.js';
import { basic, facade } from '../src/models.js';

export async function bakeModels(dir, hash) {
  const raw = name => gunzipSync(fs.readFileSync(path.join('data', name)));
  const source = raw('world.json.gz'), world = JSON.parse(source);
  const t = raw('terrain.bin.gz');
  const terrain = parseTerrain(t.buffer.slice(t.byteOffset, t.byteOffset + t.byteLength));
  const height = makeHeight(terrain), specs = await loadSpecs();
  applyGrades(height, terrain, world, specs, true);
  const models = {};
  let size = 0;
  function bake(key, job, detail) {
    const { geometry, middle } = finish(job), { count } = geometry.attributes.position;
    const arrays = Object.keys(detail ? basic : facade).map(k => geometry.attributes[k].array);
    const data = Buffer.concat(arrays.map(a => Buffer.from(a.buffer, a.byteOffset, a.byteLength)));
    const packed = gzipSync(data, { level: 5 }), file = `model-${hash(packed)}.bin`;
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    const bounds = [min.x, min.z, max.x, max.z];
    if (!count || !bounds.every(Number.isFinite) || arrays.some(a => !a.every(Number.isFinite))) throw Error(`Invalid model ${key}`);
    models[key] = { file, count, bytes: data.length, bounds, middle };
    fs.writeFileSync(path.join(dir, file), packed);
    size += packed.length;
  }
  buildBuildings(world, new THREE.Scene(), SKIP_IDS, {
    specs, height, col: makeCollision(height), lawnMaterial: () => new THREE.MeshBasicMaterial(), bake,
  });
  // Grades also edit paths and parking lots. The client must apply those edits exactly once.
  const original = JSON.parse(source);
  original.models = models;
  for (const [i, b] of original.buildings.entries()) {
    if (world.buildings[i].id !== b.id) throw Error('Building order changed');
    b.roofY = world.buildings[i].roofY;
  }
  console.log(`${Object.keys(models).length} streamed models, ${(size/1e6).toFixed(2)} MB across the entire map`);
  return gzipSync(JSON.stringify(original));
}
