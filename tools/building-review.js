// Local only: node tools/serve.mjs 5173 . --review
import { ESJ_WEST, ESJ_NORTH } from '../src/grades.js';

const review = new URL(location.href).searchParams.get('review');

function arrive() {
  const sim = window.sim;
  if (!sim || document.querySelector('#hud').hidden) return requestAnimationFrame(arrive);
  const { player, interiors, lm, session } = sim;
  if (session.active || interiors.current) return;
  if (review === 'sundial') {
    const { x, z } = lm.sundial.dial;
    player.cam.yaw = Math.PI / 2;
    player.cam.pitch = 0.16;
    player.teleport(x + 3, z - 0.2, player.cam.yaw);
  } else if (review === 'esj-north' || review === 'esj-east') {
    player.cam.yaw = review === 'esj-north' ? 0 : Math.PI;
    player.cam.pitch = 0.24;
    if (review === 'esj-north') player.teleport(ESJ_NORTH.x, -164, player.cam.yaw);
    else player.teleport(59, -116, player.cam.yaw);
  } else if (review === 'esj-stairs') {
    const e = ESJ_WEST;
    player.cam.yaw = Math.PI - e.returnAngle;
    player.cam.pitch = 0.44;
    player.teleport(e.wallX + e.apronWidth / 2 - 0.4, e.wallEnd - e.apronDepth + 1.2, player.cam.yaw);
  } else {
    const centre = (ESJ_WEST.portalNorth + ESJ_WEST.portalSouth) / 2;
    const entry = lm.doors.find(d => d.key === 'esj')?.entrances.find(d =>
      d.door.nx === -1 && Math.abs(d.z - centre) < 0.1);
    if (!entry) return;
    player.teleport(entry.x - 4, entry.z, -Math.PI / 2);
    player.cam.yaw = -Math.PI / 2;
    player.cam.pitch = 0.28;
  }
}

if (['esj', 'esj-stairs', 'esj-north', 'esj-east', 'sundial'].includes(review)) requestAnimationFrame(arrive);
