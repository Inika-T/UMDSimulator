// Hand-written builders for the mckeldin-mall zone, used by specs with features: [{ type: 'custom', name }].
// Each export: (ctx) => void. See src/bldg/index.js for ctx.

// axis-aligned box from x0..x1, y0..y1, z0..z1 (game metres)
const abox = (kit, x0, x1, y0, y1, z0, z1, hex) => kit.box(x1 - x0, y1 - y0, z1 - z0, hex, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0);
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export default {
  // ESJ west entrance (photos: FAC 226, esj.umd.edu ESJ-Image10/14, the massing model ESJ-Image07). The west facade
  // is one plane (x = fx). From north to south: the brick gable wing with an upper terrace on a limestone plinth in
  // front of it; the limestone portal (4 tall square piers, 3 glazed bays, a solid attic carrying the name) standing
  // on the plinth; then the glass atrium (spec glassBox) and Holzapfel's west wing. The plinth face is a storey high
  // over the sunken court, with the glass vestibule of the lower entrance projecting from it under the portal. A
  // stair runs down from the terrace into the court along the plinth (stainless rails); a short flight on the
  // terrace's west side meets the plaza lawn.
  esjWest(ctx) {
    const { kit, height: H, addSolid, addSurface, feature: f } = ctx;
    const LIME = '#e6e1d6', LIME2 = '#d9d3c6', GLASS = '#a9c0c9', MULL = '#eef0f0', RAIL = '#c3c8cc', DOOR = '#5d6a70';
    const fx = f.fx ?? -34.5;                       // facade plane
    const [pz0, pz1] = f.portal ?? [-143, -130.4];  // portal span (north, south)
    const plinthZ1 = f.plinthTo ?? -121;            // plinth runs on under the atrium
    const top = f.plinthTop ?? 7.8;                 // upper (terrace / portal floor) level, absolute y
    const px = fx - (f.ledge ?? 2.2);               // plinth face
    const low = Math.min(H(px - 1, pz0), H(px - 1, plinthZ1), ctx.base) - 0.6;
    const rail = (x0, x1, z0, z1, y) => { // stainless rail: top bar + posts, with collision
      abox(kit, x0, x1, y + 0.98, y + 1.06, z0, z1, RAIL);
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.6));
      for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; kit.box(0.06, 1.0, 0.06, RAIL, x, y + 0.5, z, 0); }
      addSolid({ ring: rect(Math.min(x0, x1) - 0.06, Math.max(x0, x1) + 0.06, Math.min(z0, z1) - 0.06, Math.max(z0, z1) + 0.06), base: y, top: y + 1.06, bottomY: y - 0.2 });
    };

    // 1. limestone plinth under the portal and atrium, with a walkable ledge and rail on top
    abox(kit, px, fx + 0.3, low, top, pz0, plinthZ1, LIME2);
    abox(kit, px - 0.15, fx, top - 0.25, top, pz0, plinthZ1, LIME); // coping
    addSolid({ ring: rect(px, fx + 0.3, pz0, plinthZ1), base: low, top, bottomY: low });
    rail(px + 0.15, px + 0.15, pz0 + 0.2, plinthZ1 - 0.2, top);

    // 2. the portal: 4 square piers on the plinth, glazed bays between them, solid attic with the name (spec sign)
    const pierTop = top + (f.pierH ?? 9.2), atticTop = pierTop + (f.atticH ?? 2.6), pd = 1.2, pw = 1.1, n = 4;
    const xF = fx - pd;                                // pier front face
    for (let i = 0; i < n; i++) {
      const zc = pz0 + pw / 2 + (i * (pz1 - pz0 - pw)) / (n - 1);
      abox(kit, xF, fx, top, pierTop, zc - pw / 2, zc + pw / 2, LIME);
      addSolid({ ring: rect(xF, fx, zc - pw / 2, zc + pw / 2), base: top, top: pierTop, bottomY: top });
    }
    abox(kit, xF - 0.15, fx, pierTop, atticTop, pz0 - 0.1, pz1 + 0.1, LIME);
    abox(kit, xF - 0.3, fx, atticTop - 0.25, atticTop, pz0 - 0.25, pz1 + 0.25, MULL); // cornice
    // glazing in the three bays, set just in front of the facade, with white mullions and floor transoms
    const gx = fx - 0.25;
    abox(kit, gx - 0.05, gx, top, pierTop, pz0 + pw, pz1 - pw, GLASS);
    for (let i = 0; i < n - 1; i++) {
      const za = pz0 + pw + (i * (pz1 - pz0 - pw)) / (n - 1), zb = za + (pz1 - pz0 - pw) / (n - 1) - pw;
      for (const t of [1 / 3, 2 / 3]) abox(kit, gx - 0.12, gx, top, pierTop, za + (zb - za) * t - 0.06, za + (zb - za) * t + 0.06, MULL);
    }
    for (const y of [top + 0.15, top + 4.6, top + 7.0]) abox(kit, gx - 0.12, gx, y - 0.08, y + 0.08, pz0 + pw, pz1 - pw, MULL);
    abox(kit, gx - 0.12, gx, top + 0.05, top + 2.9, (pz0 + pz1) / 2 - 1.0, (pz0 + pz1) / 2 + 1.0, DOOR); // upper doors

    // 3. glass vestibule of the lower (court-level) entrance, projecting from the plinth under the portal
    const vz = f.vestibuleZ ?? pz1 - 1.5, vw = 7, vd = 3.2;
    const vg = H(px - vd / 2, vz), vTop = Math.min(vg + 3.3, top - 0.4);
    abox(kit, px - vd, px, vg - 0.3, vTop - 0.3, vz - vw / 2, vz + vw / 2, GLASS);
    abox(kit, px - vd - 0.2, px, vTop - 0.3, vTop, vz - vw / 2 - 0.2, vz + vw / 2 + 0.2, MULL);       // roof slab
    for (const s of [-0.5, -0.17, 0.17, 0.5]) abox(kit, px - vd - 0.06, px - vd + 0.06, vg, vTop - 0.3, vz + s * vw - 0.07, vz + s * vw + 0.07, MULL);
    abox(kit, px - vd - 0.08, px - vd, vg, vg + 2.5, vz - 1.4, vz + 1.4, DOOR);                             // doors
    abox(kit, px - vd - 2.5, px - vd, vg - 0.3, vg + 0.04, vz - 3, vz + 3, LIME);                           // court paving
    addSolid({ ring: rect(px - vd, px, vz - vw / 2, vz + vw / 2), base: vg - 0.3, top: vTop, bottomY: vg - 0.3 });

    // 4. upper terrace in front of the brick gable wing (limestone walls, paved, walkable)
    const [tz0, tz1] = f.terraceZ ?? [-157, pz0], tx = fx - (f.terraceDepth ?? 11);
    const tLow = Math.min(H(tx, tz0), H(tx, tz1), H(fx, tz1)) - 0.6;
    abox(kit, tx, fx, tLow, top - 0.2, tz0, tz1, LIME2);
    abox(kit, tx - 0.15, fx, top - 0.2, top, tz0 - 0.15, tz1 + 0.15, LIME);
    addSolid({ ring: rect(tx, fx, tz0, tz1), base: tLow, top, bottomY: tLow });

    // 5. stair from the terrace down into the court, along the plinth (runs south), with rails
    // the stair runs just west of the vestibule so its foot lands in the open court
    const sw = 3.6, sx1 = px - vd - 0.4, sx0 = sx1 - sw, gC = H((sx0 + sx1) / 2, tz1 + 6);
    const ns = Math.max(2, Math.ceil((top - gC) / 0.17)), rise = (top - gC) / ns, run = 0.32, steps = [];
    for (let k = 0; k < ns; k++) {
      const y = top - rise * (k + 1), z0 = tz1 + run * k;
      abox(kit, sx0, sx1, Math.min(gC, y) - 0.6, y, z0, z0 + run, k % 2 ? LIME : LIME2);
      steps.push({ z0, z1: z0 + run, y });
    }
    const sEnd = tz1 + run * ns;
    addSurface({ bb: [sx0, tz1, sx1, sEnd], at: (x, z) => { if (x < sx0 || x > sx1) return null; for (const s of steps) if (z >= s.z0 && z <= s.z1) return s.y; return null; } });
    rail(sx0 - 0.05, sx0 - 0.05, tz1 + 0.1, sEnd, gC + 0.1);
    abox(kit, sx1, px, top - 0.25, top, tz1, tz1 + 0.6, LIME); // landing lip between stair and plinth
    // terrace rails: south edge west of the stair, and the west edge either side of the plaza flight
    rail(tx + 0.1, sx0 - 0.1, tz1 - 0.1, tz1 - 0.1, top);
    const wz = (tz0 + tz1) / 2, ww = 6;
    rail(tx + 0.1, tx + 0.1, tz0 + 0.2, wz - ww / 2, top); rail(tx + 0.1, tx + 0.1, wz + ww / 2, tz1 - 0.2, top);

    // 6. short flight from the terrace's west edge down to the plaza lawn
    const gW = H(tx - 2, wz);
    if (top - gW > 0.2) {
      const nw = Math.ceil((top - gW) / 0.17), rw = (top - gW) / nw, lv = [];
      for (let k = 0; k < nw; k++) { const y = top - rw * (k + 1), x1 = tx - run * k; abox(kit, x1 - run, x1, Math.min(gW, y) - 0.6, y, wz - ww / 2, wz + ww / 2, k % 2 ? LIME : LIME2); lv.push({ x0: x1 - run, x1, y }); }
      addSurface({ bb: [tx - run * nw, wz - ww / 2, tx, wz + ww / 2], at: (x, z) => { if (Math.abs(z - wz) > ww / 2) return null; for (const s of lv) if (x >= s.x0 && x <= s.x1) return s.y; return null; } });
    }
  },
};
