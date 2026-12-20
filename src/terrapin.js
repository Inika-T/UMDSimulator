// The bronze at McKeldin, facing local +Z. References: UMD's close-up
// (umd.edu/about/landmarks), Richard Miller's photos of the pedestal and plaque
// (hmdb.org/m.asp?m=64887), and the rear view in Commons' UMD_Testudo_McKeldin.jpg.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { architecturalColor, litMaterial } from './gfx.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const bronze = '#614639', dark = '#362923', green = '#45605a', gold = '#c39354';
export const NOSE = new THREE.Vector3(0, 1.422, 1.036);

// Join successive closed sections, preserving smooth normals across the seam.
function sections(rows, count, point) {
  const pos = [], colors = [], indices = [];
  for (const [i, row] of rows.entries()) for (let j = 0; j < count; j++) {
    const [x, y, z, color] = point(row, j * TAU / count);
    pos.push(x, y, z);
    colors.push(...new THREE.Color(color).toArray());
    if (i) {
      const a = (i - 1) * count + j, b = (i - 1) * count + (j + 1) % count;
      indices.push(a, a + count, b, b, a + count, b + count);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

// Scutes are drawn in plan and projected onto the curved casting. Nested
// contours follow each plate, including the narrow ones around the flared lip.
function shellRelief() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1024;
  const ctx = cv.getContext('2d');
  ctx.translate(512, 512);
  ctx.scale(500, 500);
  ctx.fillStyle = '#888';
  ctx.fillRect(-1.1, -1.1, 2.2, 2.2);
  const polar = (a, r) => [r * Math.sin(a), r * Math.cos(a)];
  function plate(points, rings) {
    const cx = points.reduce((sum, p) => sum + p[0], 0) / points.length;
    const cz = points.reduce((sum, p) => sum + p[1], 0) / points.length;
    for (let i = 0; i < rings; i++) {
      const scale = 1 - i / rings;
      const ps = points.map(([x, z]) => [cx + (x - cx) * scale, cz + (z - cz) * scale]);
      const [x0, z0] = ps.at(-1);
      ctx.beginPath();
      ctx.moveTo((ps[0][0] + x0) / 2, (ps[0][1] + z0) / 2);
      for (const [j, [x, z]] of ps.entries()) {
        const [nx, nz] = ps[(j + 1) % ps.length];
        ctx.arcTo(x, z, nx, nz, (0.015 + i * 0.007) * scale);
        ctx.lineTo((x + nx) / 2, (z + nz) / 2);
      }
      ctx.closePath();
      ctx.lineWidth = i ? 0.009 : 0.02;
      ctx.strokeStyle = i ? '#383838' : '#111';
      ctx.stroke();
      ctx.translate(0.006, 0.007);
      ctx.lineWidth = i ? 0.005 : 0.006;
      ctx.strokeStyle = i ? '#ccc' : '#eee';
      ctx.stroke();
      ctx.translate(-0.006, -0.007);
    }
  }
  for (let i = 0; i < 24; i++) {
    const a = TAU * i / 24, b = TAU * (i + 1) / 24;
    plate([polar(a, 0.86), polar(b, 0.86), polar(b, 1), polar(a, 1)], 3);
  }
  const spine = [[0, .86], [.25, .52], [.24, .18], [.24, -.18], [.25, -.52], [0, -.86]];
  const rim = [0, 3, 5, 7, 9, 12];
  for (let i = 0; i < 5; i++) {
    const a = spine[i], b = spine[i + 1], m = [i === 0 || i === 4 ? .29 : .38, (a[1] + b[1]) / 2];
    const mirror = ([x, z]) => [-x, z];
    plate([a, m, b, ...(b[0] ? [mirror(b)] : []), mirror(m), ...(a[0] ? [mirror(a)] : [])], 6);
    const arc = [];
    for (let j = rim[i]; j <= rim[i + 1]; j++) arc.push(polar(j * TAU / 24, .86));
    const side = [m, ...(i ? [a] : []), ...arc, ...(i < 4 ? [b] : [])];
    plate(side, 7);
    plate(side.map(mirror), 7);
  }
  const map = new THREE.CanvasTexture(cv);
  map.flipY = false;
  map.anisotropy = 4;
  return map;
}

function metal(relief) {
  return litMaterial({
    vertexColors: true,
    uniforms: relief ? { uRelief: { value: relief } } : {},
    vPars: 'varying vec3 vLocal;',
    vMain: 'vLocal = position;',
    fPars: 'varying vec3 vLocal;' + (relief ? 'uniform sampler2D uRelief;' : ''),
    fPre: `
      vec2 p = vLocal.xz + vLocal.y * vec2(0.63, 0.87);
      float grain = fbm2(p * 42.0);
      float relief = 1.0;
      ${relief ? `
        vec2 st = (vLocal.xz + vec2(0.0, 0.14)) / vec2(0.61, 0.79);
        relief = 0.12 + texture2D(uRelief, 0.5 + st * (500.0 / 1024.0)).r * 1.65;
      ` : ''}
      vec3 viewDir = normalize(cameraPosition - vWorld);
      float edge = pow(clamp(1.0 - dot(viewDir, n), 0.0, 1.0), 3.0);
      float glint = max(0.0, dot(n, normalize(viewDir + uSunDir)));
    `,
    albedo: 'vCol * (0.74 + 0.46 * grain) * relief',
    fPost: `
      vec3 sky = vec3(0.37, 0.44, 0.52) * smoothstep(-0.25, 0.85, reflect(-viewDir, n).y);
      vec3 shine = uSunTint * (0.18 * pow(glint, 12.0) + 0.55 * pow(glint, 90.0)) * shadow;
      col += (sky * (0.065 + edge * 0.42) + shine) * relief * (0.5 + grain) * (1.0 - uNight * 0.92);
    `,
  });
}

function casting() {
  const k = new Kit(architecturalColor);
  k.sphere(1, green, 0, 1.055, -.14, .49, .158, .734, 24, 12);
  k.cone(.072, .32, 10, green, 0, .973, -.91, 0, -Math.PI / 2);
  // A single rising profile from the folded neck to the burnished snout.
  // Each row is distance forward, centre height, half width, half height, finish.
  const head = sections([
    [.35, 1.06, .204, .126, dark], [.54, 1.09, .173, .145, green],
    [.61, 1.125, .15, .159, dark], [.67, 1.15, .151, .16, green],
    [.735, 1.19, .147, .166, '#544639'], [.82, 1.252, .166, .172, bronze],
    [.91, 1.32, .157, .149, '#88603d'], [.987, 1.373, .122, .113, '#b0834d'],
    [1.037, 1.404, .083, .078, gold], [1.071, 1.421, .047, .046, '#e3bc78'],
    [1.083, 1.426, 0, 0, '#eed297'],
  ], 32, ([z, y, w, h, color], a) => [w * Math.sin(a), y + h * Math.cos(a), z, color]);
  for (let i = 0; i < 6; i++) {
    const fold = new THREE.TorusGeometry(.15, .009, 6, 36);
    const p = fold.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const a = Math.atan2(p.getY(j), p.getX(j));
      p.setZ(j, p.getZ(j) + .005 * Math.sin(9 * a + i) + .003 * Math.cos(17 * a));
    }
    fold.computeVertexNormals();
    k.geo(fold.scale(1, 1.07, 1), i & 1 ? '#44605a' : '#433a31', 0, 1.109 + i * .017, .586 + i * .028);
  }
  for (const s of [-1, 1]) {
    // Raised eyelids, beak, nostrils and the lower edge of the jaw.
    for (const [r, dx, color] of [[.048, 0, dark], [.039, .007, gold], [.028, .013, bronze], [.022, .017, '#ae814b']]) {
      const eye = new THREE.SphereGeometry(r, 16, 9).scale(.31, .81, 1.24).rotateZ(s * .45).rotateY(-s * .43);
      k.geo(eye, color, s * (.123 + dx), 1.402 + dx * .45, .94 + dx * .46);
    }
    k.sphere(.008, dark, s * .031, 1.453, 1.072, 1, .75, .6, 8, 5);
    const lip = new THREE.CatmullRomCurve3([[0, 1.381, 1.077], [.049, 1.378, 1.06], [.082, 1.354, 1.026],
      [.114, 1.323, .989], [.145, 1.275, .916], [.163, 1.228, .844]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z)));
    k.add(new THREE.TubeGeometry(lip, 22, .0045, 6), dark);
    // Bent forelegs and hind legs rest on the stone. The toes spread outwards.
    for (const front of [true, false]) {
      const z = front ? .328 : -.62, dir = front ? 1 : -1;
      const lateral = x => s * x * (front ? .91 : .76);
      const rows = [
        [.28, 1.03, 0, 0], [.39, 1.046, .115, .118], [.51, 1.045, .135, .143],
        [.59, 1.02, .118, .122], [.65, .986, .083, .098], [.71, .96, .045, .061], [.73, .95, 0, 0],
      ];
      k.parts.push(sections(rows, 16, ([x, y, h, w], a) => [lateral(x), y + h * Math.cos(a), z + dir * (x - .4) * .32 - s * w * Math.sin(a), Math.cos(a) > .3 ? '#544c42' : green]));
      for (let i = -2; i <= 2; i++) {
        const x = lateral(.607 + .044 * i), f = z + dir * (.186 - .006 * i * i);
        k.sphere(.055, '#4e5951', x, .945, f, .54, .83, 1.38, 10, 6);
        k.sphere(.027, '#81684c', x, .925, f + dir * .058, .73, .9, 1.25, 8, 5);
      }
      for (let i = 1; i <= 4; i++) for (const t of [0, .5]) {
        const [x, y, h, w] = rows[i].map((v, j) => v + t * (rows[i + 1][j] - v));
        for (let j = -3; j <= 3; j++) {
          const ang = (j + t) * .38;
          const scale = new THREE.SphereGeometry(.027, 6, 4).scale(.95, .4, 1).rotateX(ang * dir);
          k.geo(scale, j % 2 ? '#4f5b52' : '#586059', lateral(x), y + h * Math.cos(ang), z + dir * ((x - .4) * .32 + w * Math.sin(ang)));
        }
      }
    }
  }
  const mesh = new THREE.Mesh(mergeGeometries([head, ...k.parts]), metal());
  const dome = sections([
    [0, 1.51, bronze], [.15, 1.505, bronze], [.33, 1.487, bronze], [.5, 1.454, '#62483a'],
    [.66, 1.402, '#5d4336'], [.77, 1.333, bronze], [.86, 1.239, '#51433b'],
    [.94, 1.188, '#544039'], [1, 1.17, '#705b49'], [.997, 1.146, dark], [.94, 1.096, dark],
    [.86, 1.008, '#423c32'], [.62, .928, dark], [0, .902, dark],
  ], 64, ([r, y, color], a) => {
    const z = r * Math.cos(a);
    const arch = Math.exp(-(((Math.abs(z) - .64) / .21) ** 2));
    return [.61 * r * Math.sin(a), y + .071 * z * z + .047 * arch * r, -.14 + .79 * z, color];
  });
  mesh.add(new THREE.Mesh(dome, metal(shellRelief())));
  return mesh;
}

// Inset lettering on the front and the dedication plate facing the library.
function inscription(lines, width, height, y, z, plaque = false) {
  const cv = document.createElement('canvas');
  cv.width = 768;
  cv.height = Math.round(cv.width * height / width);
  const c = cv.getContext('2d');
  c.fillStyle = plaque ? '#392a24' : '#c1b29e';
  c.fillRect(0, 0, cv.width, cv.height);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const step = cv.height / lines.length;
  for (const [i, text] of lines.entries()) {
    c.font = `${step * (plaque ? .62 : .83)}px Georgia,serif`;
    const cy = (i + .55) * step;
    c.fillStyle = plaque ? '#d7b280' : '#ede2ce';
    c.fillText(text, 384, cy + 2, 706);
    if (!plaque) { c.fillStyle = '#978772'; c.fillText(text, 384, cy - 2, 706); }
  }
  const map = new THREE.CanvasTexture(cv);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), litMaterial({
    uniforms: { uText: { value: map } }, vPars: 'varying vec2 vUv;', vMain: 'vUv = uv;',
    fPars: 'uniform sampler2D uText; varying vec2 vUv;', albedo: 'pow(texture2D(uText, vUv).rgb, vec3(2.2))',
  }));
  panel.rotation.y = z < 0 ? Math.PI : 0;
  panel.position.set(0, y, z);
  return panel;
}

export function libraryStatue() {
  const k = new Kit(architecturalColor);
  k.box(1.72, .15, 2.31, '#b5a691', 0, .075, 0);
  k.box(1.64, .056, 2.23, '#cabca8', 0, .178, 0);
  k.box(1.41, .523, 1.98, '#877969', 0, .466, 0);
  for (const y of [.335, .596]) k.box(1.45, .253, 2.02, '#b8ab99', 0, y, 0);
  k.box(.66, .52, 2.045, '#c1b29e', 0, .467, 0);
  k.box(1.47, .52, .96, '#b6a590', 0, .467, 0);
  k.box(1.6, .174, 2.18, '#cdbfa9', 0, .813, 0);
  for (const s of [-1, 1]) {
    for (const z of [-.73, 0, .73]) {
      k.box(.012, .13, .664, '#948571', s * .804, .812, z);
      k.box(.012, .116, .65, '#bcae99', s * .812, .812, z);
    }
  }
  k.box(1.46, .138, .012, '#8c7d6a', 0, .812, 1.094);
  k.box(.458, .477, .022, '#9f8157', 0, .467, -1.035);
  const base = k.mesh('McKeldin pedestal');
  base.add(casting(), inscription(['T E S T U D O'], 1.44, .123, .812, 1.102),
    inscription(['M'], .5, .49, .467, 1.026),
    inscription(['THE TERRAPIN MEMORIAL', 'GIFT OF THE CLASS OF 1933', '', 'OFFICIAL MASCOT OF THE',
      'UNIVERSITY OF MARYLAND', 'AT COLLEGE PARK', '', 'PRESENTED ON CLASS DAY, MAY 1933',
      '', 'ARISTIDE B. CIANFARANI, SCULPTOR', 'GORHAM MANUFACTURING COMPANY, CASTING',
      'HOWARD W. CUTLER, AIA, BASE DESIGN', '', 'REDEDICATED OCTOBER 16, 1993'], .444, .462, .467, -1.048, true));
  base.traverse(m => { m.castShadow = m.receiveShadow = true; });
  return base;
}
