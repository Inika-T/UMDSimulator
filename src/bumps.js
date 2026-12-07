// Collisions between the player and the people and cars around them. Only students within a few metres of the
// player are ever tested, so this costs next to nothing however big the crowd is.
//   on foot: students are solid and don't make way for you; walkers stop in front of you until you move
//   on a skateboard, e-scooter or bike above a jog: you hit them, both of you go flying, you're stunned
//   jetpack: a boom blasts people near the nozzles away, the dash bowls over anyone in your path, and a hard
//   landing knocks over whoever is underneath; while you're tumbling you can take others down with you
//   cars: solid boxes that never move for you; hit one fast and you bounce off and ragdoll
//   other players in your lobby (others: src/mp/session.js): solid like students; ride or blast into one and they
//   go flying on their screen (the room passes the hit on, src/mp/session.js)
import { CRASH_SPEED } from './collision.js';

const RIDES = new Set(['skate', 'scooter', 'bike']);
const BODY = 0.62; // your radius + theirs
const NEAR = 6; // only students this close are considered at all

export function makeBumps({ player, npcs, traffic, game, col, height, say, others = null }) {
  const st = player.st, near = [], onear = [];
  let lastBoom = st.boomN, lastVy = 0, wasGround = true;

  // knock everyone within r of (x, z) outward from it
  function blast(x, z, r, power, up) {
    for (const n of npcs.near(x, z, r, near)) {
      if (n.ch) continue; // already flying
      const dx = n.x - x, dz = n.z - z, d = Math.sqrt(dx * dx + dz * dz) || 0.01;
      if (d > r) continue;
      const f = power * (1 - d / r * 0.5);
      npcs.knock(n, dx / d * f, up * (1 - d / r * 0.4), dz / d * f);
    }
    if (others) for (const o of others.near(x, z, r, onear)) {
      if (o.rag) continue;
      const dx = o.x - x, dz = o.z - z, d = o.d || 0.01, f = power * (1 - d / r * 0.5);
      others.hit(o.n, dx / d * f, up * (1 - d / r * 0.4), dz / d * f);
    }
  }

  function rebound(nx, nz, into, ux, uz) {
    game.park();
    player.crash(nx * into * 0.5 - ux, 3.5 + into * 0.15, nz * into * 0.5 - uz, 1.8);
    say('Oof!');
  }
  function update(propHit) {
    const p = st.pos, rag = !!st.rag;
    let moved = false;
    const vx = Math.sin(st.facing) * st.speed + st.dashX + st.knockX, vz = Math.cos(st.facing) * st.speed + st.dashZ + st.knockZ;
    const v = Math.sqrt(vx * vx + vz * vz), ux = v > 0.01 ? vx / v : Math.sin(st.facing), uz = v > 0.01 ? vz / v : Math.cos(st.facing);

    // jetpack boom: the blast behind you throws people around
    if (st.boomN !== lastBoom) {
      lastBoom = st.boomN;
      blast(p.x - Math.sin(st.facing) * 1.2, p.z - Math.cos(st.facing) * 1.2, 4.5, 11, 6);
    }
    // a hard landing flattens whoever is underneath
    if (st.onGround && !wasGround && lastVy < -11) blast(p.x, p.z, 2.6, 5, 4);
    lastVy = st.vel.y; wasGround = st.onGround;

    if (propHit && !rag) {
      rebound(propHit.nx, propHit.nz, propHit.into, ux, uz);
      return;
    }

    // ---- students
    const dash = Math.hypot(st.dashX, st.dashZ);
    for (const n of npcs.near(p.x, p.z, NEAR, near)) {
      if (n.ch) continue;
      const dx = n.x - p.x, dz = n.z - p.z, d2 = dx * dx + dz * dz;
      if (d2 > BODY * BODY || Math.abs(n.y - p.y) > 1.6) continue;
      const d = Math.sqrt(d2) || 0.01, nx = dx / d, nz = dz / d;
      if (rag) { // you, flying: take them down with you
        if (v > 3) npcs.knock(n, vx * 0.6 + nx * 2, 3, vz * 0.6 + nz * 2);
        continue;
      }
      if (RIDES.has(st.mode) && st.speed > 3) {
        const s = st.speed;
        npcs.knock(n, ux * s * 0.8 + nx * 1.5, 3 + s * 0.25, uz * s * 0.8 + nz * 1.5);
        game.park(); // the bike or scooter stays where you crashed
        player.crash(ux * s * 0.45, 4 + s * 0.15, uz * s * 0.45, 1.8);
        say('Oof!');
        return;
      }
      if (dash > 6) { npcs.knock(n, st.dashX * 0.6 + nx * 3, 5, st.dashZ * 0.6 + nz * 3); continue; }
      // solid: step back out of them
      p.x -= nx * (BODY - d); p.z -= nz * (BODY - d); moved = true;
    }

    // ---- other players: as solid as students; on wheels above a jog you both go down
    if (others) for (const o of others.near(p.x, p.z, NEAR, onear)) {
      if (o.rag || Math.abs(o.y - p.y) > 1.6) continue;
      const dx = o.x - p.x, dz = o.z - p.z, d2 = dx * dx + dz * dz;
      if (d2 > BODY * BODY) continue;
      const d = Math.sqrt(d2) || 0.01, nx = dx / d, nz = dz / d;
      if (rag) { if (v > 3) others.hit(o.n, vx * 0.6 + nx * 2, 3, vz * 0.6 + nz * 2); continue; }
      if (RIDES.has(st.mode) && st.speed > 3) {
        const s = st.speed;
        others.hit(o.n, ux * s * 0.8 + nx * 1.5, 3 + s * 0.25, uz * s * 0.8 + nz * 1.5);
        game.park();
        player.crash(ux * s * 0.45, 4 + s * 0.15, uz * s * 0.45, 1.8);
        say('Oof!');
        return;
      }
      if (dash > 6) { others.hit(o.n, st.dashX * 0.6 + nx * 3, 5, st.dashZ * 0.6 + nz * 3); continue; }
      p.x -= nx * (BODY - d); p.z -= nz * (BODY - d); moved = true;
    }

    // ---- cars: boxes aligned with their heading (half width 0.9 m, half length 2.25 m)
    for (const c of traffic.cars) {
      const dx = p.x - c.x, dz = p.z - c.z;
      if (dx > 4 || dx < -4 || dz > 4 || dz < -4) continue;
      const top = height(c.x, c.z) + 1.45 * (c.sh || 1);
      if (p.y > top - 0.1) continue; // over the roof
      const fwd = dx * c.ux + dz * c.uz, side = -dx * c.uz + dz * c.ux;
      const hx = 0.9 + 0.3, hz = 2.25 * (c.sl || 1) + 0.3;
      const ox = hx - Math.abs(side), oz = hz - Math.abs(fwd);
      if (ox <= 0 || oz <= 0) continue;
      // push out along the shallower side; n is the outward normal
      let nx, nz;
      if (ox < oz) { const sg = Math.sign(side) || 1; nx = -c.uz * sg; nz = c.ux * sg; p.x += nx * ox; p.z += nz * ox; }
      else { const sg = Math.sign(fwd) || 1; nx = c.ux * sg; nz = c.uz * sg; p.x += nx * oz; p.z += nz * oz; }
      const into = -(vx * nx + vz * nz); // how fast you were heading into it
      if (!rag && into > CRASH_SPEED) {
        c.v = 0; // the car stays put
        rebound(nx, nz, into, ux, uz);
      } else if (rag) { // tumbling into it: bounce off
        const vn = st.knockX * nx + st.knockZ * nz;
        if (vn < 0) { st.knockX -= nx * vn * 1.5; st.knockZ -= nz * vn * 1.5; }
      }
      moved = true;
    }
    if (moved) col.resolve(p, 0.32); // pushed out of someone: don't end up in a wall
  }
  return { update };
}
