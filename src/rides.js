// Shared by parking racks, parked rentals and both local and remote riders.
// Metres, facing +Z. Tubes run between joints so the forks meet the axles.
import * as THREE from 'three';
import { Kit, kitMaterial } from './kit.js';
import { architecturalColor } from './gfx.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

const green = '#00cc9b', darkGreen = '#008f73', black = '#171c20', graphite = '#343c42';
const rubber = '#101417', alloy = '#9faeb0', lamp = '#fff6d6', tail = '#f04438';
const models = new Map();

function tube(kit, a, b, radius, color) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const axis = end.clone().sub(start);
  const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.clone().normalize());
  const geo = new THREE.CylinderGeometry(radius, radius, axis.length() + 0.008, 8);
  geo.applyQuaternion(rotation);
  kit.add(geo, color, new THREE.Matrix4().setPosition(start.lerp(end, 0.5)));
}

function handlebars(k, y, z) {
  tube(k, [-0.29, y, z], [0.29, y, z], 0.019, black);
  for (const s of [-1, 1]) {
    tube(k, [s * 0.17, y, z], [s * 0.30, y, z], 0.028, rubber);
    tube(k, [s * 0.155, y, z], [s * 0.26, y - 0.04, z + 0.05], 0.009, graphite);
  }
  k.box(0.115, 0.083, 0.094, black, 0, y, z);
  k.box(0.078, 0.035, 0.014, lamp, 0, y, z + 0.05);
}

function scooterFrame(k) {
  k.box(0.21, 0.085, 0.61, green, 0, 0.111, -0.015);
  k.box(0.182, 0.014, 0.57, graphite, 0, 0.156, -0.015);
  k.box(0.16, 0.028, 0.57, darkGreen, 0, 0.066, -0.025);
  const neck = [0, 0.32, 0.45], collar = [0, 0.54, 0.44], bar = [0, 1.21, 0.425];
  tube(k, [0, 0.11, 0.185], [0, 0.325, 0.34], 0.057, green);
  tube(k, [0, 0.325, 0.34], neck, 0.057, green);
  tube(k, neck, collar, 0.052, green);
  tube(k, collar, bar, 0.038, black);
  k.cyl(0.052, 0.061, 0.062, 12, graphite, ...collar);
  handlebars(k, bar[1], bar[2]);
  for (const s of [-1, 1]) {
    const x = s * 0.055;
    tube(k, [x, 0.13, 0.47], [x, 0.305, 0.45], 0.022, graphite);
    tube(k, [x, 0.13, -0.47], [x, 0.112, -0.29], 0.026, green);
    tube(k, [x, 0.13, -0.47], [x, 0.278, -0.47], 0.014, graphite);
  }
  tube(k, [-0.055, 0.305, 0.45], [0.055, 0.305, 0.45], 0.033, black);
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.31;
    k.box(0.126, 0.021, 0.053, black, 0, 0.13 + 0.152 * Math.cos(a), -0.47 + 0.152 * Math.sin(a), 0, a);
  }
  k.box(0.082, 0.024, 0.016, tail, 0, 0.221, -0.602, 0, -0.93);
}

function bikeFrame(k) {
  const crank = [0, 0.32, -0.045], seat = [0, 0.84, -0.145], head = [0, 0.78, 0.40];
  tube(k, crank, seat, 0.04, black);
  tube(k, crank, [0, 0.62, -0.105], 0.061, green);
  tube(k, crank, [0, 0.35, 0.052], 0.065, green);
  tube(k, [0, 0.35, 0.052], head, 0.066, green);
  tube(k, head, [0, 1.09, 0.37], 0.034, black);
  handlebars(k, 1.09, 0.37);
  k.box(0.19, 0.078, 0.26, black, ...seat);
  k.box(0.142, 0.09, 0.42, green, 0, 0.741, -0.335);
  k.box(0.082, 0.04, 0.018, tail, 0, 0.743, -0.549);
  tube(k, [-0.12, 0.32, -0.045], [0.12, 0.32, -0.045], 0.034, graphite);
  for (const s of [-1, 1]) {
    const x = s * 0.064;
    tube(k, [x, 0.34, 0.52], [x, 0.77, 0.40], 0.024, black);
    tube(k, [x, 0.34, -0.52], [x, 0.32, -0.045], 0.027, green);
    tube(k, [x, 0.34, -0.52], [x, 0.72, -0.40], 0.018, graphite);
  }
  // Open carrier with a solid floor and slatted sides.
  k.box(0.365, 0.032, 0.30, graphite, 0, 0.801, 0.548);
  for (const s of [-1, 1]) {
    k.box(0.018, 0.026, 0.30, black, s * 0.174, 0.971, 0.548);
    k.box(0.365, 0.026, 0.018, black, 0, 0.971, 0.548 + s * 0.141);
    for (let i = -2; i <= 2; i++) {
      k.box(0.014, 0.17, 0.024, black, s * 0.174, 0.89, 0.548 + i * 0.066);
      k.box(0.024, 0.17, 0.014, black, i * 0.081, 0.89, 0.548 + s * 0.141);
    }
  }
}

function makeCranks() {
  const k = new Kit(architecturalColor);
  for (const s of [-1, 1]) {
    tube(k, [s * 0.1, 0, 0], [s * 0.1, 0, s * 0.135], 0.016, graphite);
    k.box(0.095, 0.028, 0.078, black, s * 0.135, 0, s * 0.135);
  }
  return k.mesh('cranks').geometry;
}

function makeWheel(radius, bike) {
  const k = new Kit(architecturalColor);
  const disc = (r, w, color) => k.cyl(r, r, w, 16, color, 0, 0, 0, 0, 0, Math.PI / 2);
  if (bike) {
    k.add(new THREE.TorusGeometry(radius - 0.039, 0.039, 6, 20).rotateY(Math.PI / 2), rubber);
    for (let i = 0; i < 6; i++) k.box(0.014, radius * 1.86, 0.022, graphite, 0, 0, 0, 0, i * Math.PI / 6);
    disc(0.088, 0.098, graphite);
  } else {
    disc(radius, 0.078, rubber);
    disc(0.084, 0.088, graphite);
  }
  disc(0.049, 0.102, darkGreen);
  disc(0.024, 0.155, alloy);
  return k.mesh('wheel').geometry;
}

// Parked instances use one merged mesh. Ridden wheels rotate about their axles.
export function rideModel(kind) {
  if (models.has(kind)) return models.get(kind);
  const bike = kind === 'bike', radius = bike ? 0.34 : 0.13, axle = bike ? 0.52 : 0.47;
  const k = new Kit(architecturalColor);
  if (bike) bikeFrame(k);
  else scooterFrame(k);
  const frame = k.mesh(kind).geometry, wheel = makeWheel(radius, bike);
  const parts = [frame, wheel.clone().translate(0, radius, axle), wheel.clone().translate(0, radius, -axle)];
  const cranks = bike ? makeCranks() : null;
  if (cranks) parts.push(cranks.clone().translate(0, 0.32, -0.045));
  const model = { frame, wheel, parked: mergeGeometries(parts), radius, axle, cranks };
  models.set(kind, model);
  return model;
}

export function riddenVehicle(kind) {
  const { frame, wheel, radius, axle, cranks } = rideModel(kind);
  const group = new THREE.Group();
  group.name = kind;
  group.add(new THREE.Mesh(frame, kitMaterial()));
  group.wheels = [axle, -axle].map(z => {
    const mesh = new THREE.Mesh(wheel, kitMaterial());
    mesh.position.set(0, radius, z);
    return mesh;
  });
  group.add(...group.wheels);
  if (cranks) {
    group.cranks = new THREE.Mesh(cranks, kitMaterial());
    group.cranks.position.set(0, 0.32, -0.045);
    group.add(group.cranks);
  }
  for (const mesh of group.children) mesh.castShadow = mesh.receiveShadow = true;
  return group;
}
