// Coordinates along a facade run left to right as seen from outside.
function facade(ctx, direction, at = 0.5, part) {
  const edge = ctx.edge(direction, part);
  const [ox, oz] = edge.at(at);
  const point = (s, out) => [ox + s * edge.rx + out * edge.nx, oz + s * edge.rz + out * edge.nz];
  const yaw = Math.atan2(edge.nx, edge.nz);
  function box(s, out, y, w, d, h, color) {
    const [x, z] = point(s, out);
    ctx.kit.box(w, h, d, color, x, y, z, yaw);
  }
  return { point, box, edge };
}

export default {
  stampEntrances(ctx) {
    const front = facade(ctx, 'facing:-263,-120', 0.45);
    const ground = Math.max(ctx.base, ctx.height(...front.point(0, 0.4)), ctx.height(...front.point(0, 7.48)));
    const entryFloor = ground + 7 * 0.17;
    // Three glazed double doors between the columns.
    for (const s of [-3.5, 0, 3.5]) {
      front.box(s, 0.18, entryFloor + 1.55, 2.25, 0.14, 3.1, '#e1e2dc');
      for (const side of [-1, 1]) {
        front.box(s + side * 0.54, 0.27, entryFloor + 1.26, 0.92, 0.05, 2.35, '#425b63');
        front.box(s + side * 0.11, 0.31, entryFloor + 1.1, 0.045, 0.08, 0.42, '#deded7');
      }
      front.box(s, 0.27, entryFloor + 2.81, 2.05, 0.05, 0.42, '#647c82');
    }
    // Slender black rails divide the broad flight into three sections.
    const stepsEnd = 4.5 + 7 * 0.34;
    const endGround = ctx.height(...front.point(0, stepsEnd + 0.6));
    const angle = Math.atan2(entryFloor - endGround, stepsEnd - 4.5);
    const yaw = Math.atan2(front.edge.nx, front.edge.nz);
    for (const side of [-5.55, -1.85, 1.85, 5.55]) {
      for (const t of [0, 0.5, 1]) {
        const out = 4.5 + (stepsEnd - 4.5) * t, y = entryFloor + (endGround - entryFloor) * t;
        front.box(side, out, y + 0.5, 0.055, 0.055, 1, '#202629');
      }
      const [x, z] = front.point(side, (4.5 + stepsEnd) / 2);
      ctx.kit.box(0.055, 0.055, Math.hypot(stepsEnd - 4.5, entryFloor - endGround),
        '#202629', x, (entryFloor + endGround) / 2 + 1, z, yaw, angle);
    }
    // Bollards run alongside the seats at the edge of the brick paving.
    for (const side of [-1, 1]) for (const z of [-185.4, -182.5, -179.6, -176.7]) {
      const x = side < 0 ? -266.5 : -256.8, y = ctx.height(x, z);
      ctx.kit.cyl(0.09, 0.11, 0.85, 10, '#202629', x, y + 0.425, z);
      ctx.kit.sphere(0.09, '#202629', x, y + 0.85, z);
      ctx.addCircle(x, z, 0.13, y + 0.94, y - 0.1);
    }
    const deck = entryFloor + 9.6 + 0.9;
    ctx.sign('ADELE H. STAMP STUDENT UNION', 'facing:-263,-120',
      { at: 0.45, y: deck - 0.45 - ctx.base, width: 10, offset: 4.74, color: '#353b3e' });
    front.box(0, 4.5, deck + 0.75, 11.7, 0.32, 0.2, ctx.trim);
    for (let i = -10; i <= 10; i++) {
      const pier = i % 5 === 0;
      front.box(i * 0.55, 4.5, deck + 0.36, pier ? 0.48 : 0.15, pier ? 0.48 : 0.15, 0.72, ctx.trim);
    }
    const north = facade(ctx, 'N');
    const northFloor = ctx.height(...north.point(0, 0.5));
    north.box(0, 0.1, northFloor + 4.7, 14, 0.22, 9.4, '#6b949f');
    for (let i = -3; i <= 3; i++) north.box(i * 2.1, 0.26, northFloor + 4.7, 0.12, 0.12, 9.4, '#b8c4c3');
    for (const h of [3.1, 6.2, 9.3]) north.box(0, 0.26, northFloor + h, 14, 0.12, 0.13, '#cdd1c8');
    for (const side of [-1, 1]) north.box(side * 2.15, 0.42, northFloor + 1.8, 0.4, 0.65, 3.6, '#bd2035');
    north.box(0, 0.42, northFloor + 3.5, 4.7, 0.65, 0.35, '#bd2035');
    north.box(0, 0.38, northFloor + 1.55, 3.75, 0.16, 3.05, '#94aeb0');
    north.box(0, 0.50, northFloor + 1.55, 0.12, 0.12, 3.05, '#d2d6d3');
  },

  clariceEntrance(ctx) {
    const { edge, at, part } = ctx.feature;
    const front = facade(ctx, edge, at, part);
    const landing = ctx.col.surfaceAt(...front.point(0, 0.7));
    for (const s of [-2.4, -0.8, 0.8, 2.4]) {
      front.box(s, 0.23, landing + 2, 1.6, 0.12, 4, '#e2e7e5');
      front.box(s, 0.32, landing + 1.37, 1.44, 0.08, 2.4, '#7994a1');
      front.box(s, 0.32, landing + 3.3, 1.44, 0.08, 1.12, '#91a9b1');
    }
    const roof = Math.max(ctx.base, ctx.height(...front.point(0, 0.5))) + 5.2;
    front.box(0, 2.2, roof, 12, 4.5, 0.3, '#5b666b');
    ctx.addSolid({ ring: [front.point(-6, -0.05), front.point(6, -0.05), front.point(6, 4.45), front.point(-6, 4.45)],
      base: roof - 0.12, bottomY: roof - 0.12, top: roof + 0.12, name: ctx.name, id: ctx.b.id });
    for (const side of [-1, 1]) {
      for (const out of [1.2, 4]) {
        const s = side * 5.5, [x, z] = front.point(s, out);
        const floor = ctx.height(x, z) - 0.12;
        front.box(s, out, (floor + roof) / 2, 0.9, 0.9, roof - floor, '#a0583f');
        ctx.addCircle(x, z, 0.56, roof, floor - 0.6);
      }
    }
    for (let i = -3; i <= 3; i++) front.box(i * 2, 2.2, roof + 0.23, 0.13, 4.5, 0.16, '#5b666b');
    front.box(0, 0.14, roof + 1.4, 11.3, 0.22, 2.5, '#9fb7c4');
    for (let i = -2; i <= 2; i++) front.box(i * 2.76, 0.29, roof + 1.4, 0.13, 0.12, 2.5, '#e2e7e5');
    front.box(0, 0.24, roof + 2.7, 11.4, 0.34, 0.22, '#e2e7e5');
    // tall white-framed glass slot at the corner of the lettered wall, east of the lobby
    const slot = facade(ctx, edge, at, part);
    slot.box(9.5, 0.2, ctx.base + 4.8, 3, 0.3, 9, '#9fb7c4');
    for (const s of [8, 11]) slot.box(s, 0.38, ctx.base + 4.8, 0.2, 0.15, 9, '#f2f2ee');
    slot.box(9.5, 0.38, ctx.base + 9.4, 3.2, 0.15, 0.2, '#f2f2ee');

    // Set the music-wing stair glazing directly on its exterior wall.
    const stair = facade(ctx, 'facing:-665,-455', 0.72, 9);
    stair.box(0, 0.12, ctx.base + 6.5, 4.8, 0.2, 9.2, '#91adb9');
    for (const s of [-2.35, 0, 2.35]) stair.box(s, 0.26, ctx.base + 6.5, 0.13, 0.12, 9.2, '#e2e7e5');
    for (const y of [2, 5, 8, 11]) stair.box(0, 0.26, ctx.base + y, 4.8, 0.12, 0.12, '#e2e7e5');
    // Four vertical lights articulate the concert hall's long east elevation above the lower music wing.
    const concert = facade(ctx, 'E', 0.5, 2);
    for (const t of [-0.31, -0.105, 0.105, 0.31]) {
      const s = t * concert.edge.L;
      concert.box(s, 0.13, ctx.base + 15.4, 2.8, 0.3, 7.1, '#f0e9dc');
      concert.box(s, 0.31, ctx.base + 16.1, 1.95, 0.13, 4.5, '#657d86');
      concert.box(s, 0.4, ctx.base + 16.1, 0.12, 0.09, 4.5, '#dddace');
    }
  },

  coleDoors(ctx) {
    // Five-bay portico: four white double doors in the dark recess between the piers.
    const front = facade(ctx, 'facing:-425,-110', 0.5);
    front.box(0, 0.05, ctx.base + 2.2, 22, 0.1, 4.4, '#3b3f42');
    for (const s of [-8.25, -2.75, 2.75, 8.25]) front.box(s, 0.15, ctx.base + 1.9, 2.4, 0.1, 3.6, '#f1eee6');
  },

  riggsLoggia(ctx) {
    // Glazed wall with white mullions behind the colonnade, under a shallow grey metal shed roof.
    const f = facade(ctx, 'E', 0.5, 1);
    f.box(0, 0.12, ctx.base + 1.75, 40, 0.2, 3.5, '#3d4a52');
    for (let i = -6; i <= 6; i++) f.box(i * 3.1, 0.24, ctx.base + 1.75, 0.12, 0.1, 3.5, '#f4f1ea');
    f.box(0, 1.1, ctx.base + 3.7, 40.4, 2.5, 0.2, '#9a9fa3');
  },

  bioScreens(ctx) {
    // Dark patterned screens fill the bays between the limestone piers above the doors.
    const f = facade(ctx, 'S', 0.5);
    for (const s of [-4.33, 0, 4.33]) f.box(s, 0.5, ctx.base + 8.5, 3.2, 0.3, 10, '#3a3d40');
    // chunky limestone piers and a heavy lettered entablature over the screens
    for (const s of [-6.5, -2.17, 2.17, 6.5]) f.box(s, 2.4, ctx.base + 6.1, 1.4, 1.4, 12.2, '#e6e0d2');
    f.box(0, 1.7, ctx.base + 13.4, 14.4, 3.2, 2.5, '#e6e0d2');
  },

  coleEndWall(ctx) {
    const end = facade(ctx, 'N', 0.5, 1);
    // Each vertical lite follows the underside of the existing barrel vault.
    const count = 23, pitch = end.edge.L / count;
    for (let i = 0; i < count; i++) {
      const s = (i + 0.5 - count / 2) * pitch;
      const top = Math.min(...[-0.48, 0.48].map(t => ctx.roofAt(...end.point(s + t * pitch, -0.4)))) - 0.25;
      const sill = ctx.base + 3.2;
      if (top <= sill) continue;
      end.box(s, 0.12, (sill + top) / 2, pitch - 0.1, 0.24, top - sill, '#7897a6');
      for (let y = sill + 2.7; y < top; y += 2.7) end.box(s, 0.28, y, pitch, 0.10, 0.12, '#47565d');
    }
  },

  gossettCourt(ctx) {
    // These four consecutive walls face the circular drive and trace the concave entry.
    const corners = [[-360.3,-412.2],[-367.2,-411.6],[-374.6,-405.7],[-377.6,-398.3],[-375.4,-391]];
    for (let i = 1; i < corners.length; i++) {
      const [ax, az] = corners[i - 1], [bx, bz] = corners[i];
      const len = Math.hypot(bx - ax, bz - az), nx = (bz - az) / len, nz = -(bx - ax) / len;
      const yaw = Math.atan2(nx, nz), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      ctx.kit.box(len + 0.5, 1.4, 2.65, '#e7e0d3', mx + nx * 1.3, ctx.base + 5.2, mz + nz * 1.3, yaw);
      ctx.kit.box(len + 0.7, 0.18, 2.9, '#cbc4b5', mx + nx * 1.3, ctx.base + 5.94, mz + nz * 1.3, yaw);
      // dark glass doors under the deep soffit
      ctx.kit.box(len * 0.7, 3.4, 0.2, '#2d3438', mx + nx * 0.1, ctx.base + 2.0, mz + nz * 0.1, yaw);
      const x = mx + nx * 2.05, z = mz + nz * 2.05, ground = ctx.height(x, z);
      const top = ctx.base + 4.56;
      if (top > ground) {
        ctx.kit.box(0.85, top - ground + 0.25, 0.85, '#ded8ca', x, (top + ground - 0.25) / 2, z, yaw);
        ctx.addCircle(x, z, 0.54, top, ground - 0.4);
      }
    }
  },

  tyserSuites(ctx) {
    // The OSM front follows the curve of the seating bowl. Clad only the field-facing segments.
    const ring = ctx.ring;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      if (len < 2) continue;
      const nx = dz / len, nz = -dx / len;
      if (nx * 0.60 - nz * 0.80 < 0.8) continue;
      const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, yaw = Math.atan2(nx, nz);
      // cream concrete backing so the field face reads cream, grey skirt below the first deck
      ctx.kit.box(len, 17, 0.12, '#cfc8b8', x + nx * 0.06, ctx.base + 13.5, z + nz * 0.06, yaw);
      ctx.kit.box(len, 5, 0.3, '#a9a59c', x + nx * 0.15, ctx.base + 2.5, z + nz * 0.15, yaw);
      for (const h of [5, 9.15, 13.3, 17.45, 21.6]) {
        ctx.kit.box(len, 2.9, 0.18, '#70858d', x + nx * 0.11, ctx.base + h, z + nz * 0.11, yaw);
        ctx.kit.box(len, 0.4, 0.48, '#dfd8c9', x + nx * 0.17, ctx.base + h - 1.48, z + nz * 0.17, yaw);
        ctx.kit.box(len, 0.4, 0.5, '#b3282d', x + nx * 0.19, ctx.base + h - 1.0, z + nz * 0.19, yaw);
        for (let j = 1; j < Math.round(len / 3.4); j++) {
          const t = j / Math.round(len / 3.4);
          ctx.kit.box(0.14, 2.9, 0.18, '#b0b8b6', a[0] + t * dx + nx * 0.23, ctx.base + h, a[1] + t * dz + nz * 0.23, yaw);
        }
      }
    }
  },
};
