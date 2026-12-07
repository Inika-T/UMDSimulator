import * as THREE from 'three';

function label(group, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
  const sprite = new THREE.Sprite(material);
  sprite.renderOrder = 12;
  sprite.visible = false;
  group.add(sprite);
  return { sprite, ctx: canvas.getContext('2d'), map };
}

export function makeQuestMarkers(scene) {
  const group = new THREE.Group();
  group.name = 'quest-markers';
  scene.add(group);
  const mark = label(group, 64, 96);
  const c = mark.ctx;
  c.font = '900 88px Arial, sans-serif';
  c.textAlign = 'center';
  c.lineJoin = 'round';
  c.strokeStyle = '#32250e';
  c.lineWidth = 8;
  c.strokeText('!', 32, 80);
  c.fillStyle = '#ffd200';
  c.fillText('!', 32, 80);
  const marks = [mark.sprite];
  const bubble = label(group, 768, 96);
  let previousLine;

  function update(targets, player, call) {
    let used = 0;
    for (const t of targets) {
      const d = Math.hypot(t.x - player.x, t.y - player.y, t.z - player.z);
      if (d > 45) continue;
      if (used === marks.length) {
        const sprite = mark.sprite.clone();
        marks.push(sprite);
        group.add(sprite);
      }
      const sprite = marks[used++];
      const size = Math.max(0.85, d * 0.065);
      sprite.scale.set(size * 2 / 3, size, 1);
      sprite.position.set(t.x, t.y + 2.4 + size / 2, t.z);
      sprite.visible = true;
    }
    for (let i = used; i < marks.length; i++) marks[i].visible = false;

    const p = call?.position;
    const distance = p ? Math.hypot(p.x - player.x, p.y - player.y, p.z - player.z) : Infinity;
    bubble.sprite.visible = distance < 25;
    if (!bubble.sprite.visible) return;
    if (previousLine !== call.text) {
      previousLine = call.text;
      const b = bubble.ctx;
      b.clearRect(0, 0, 768, 96);
      b.font = 'bold 30px Arial, sans-serif';
      const width = Math.min(760, b.measureText(call.text).width + 32);
      b.fillStyle = '#fff9ea';
      b.beginPath();
      b.roundRect((768 - width) / 2, 4, width, 62, 16);
      b.fill();
      b.beginPath();
      b.moveTo(372, 64); b.lineTo(384, 82); b.lineTo(396, 64); b.fill();
      b.fillStyle = '#241c16';
      b.textAlign = 'center';
      b.fillText(call.text, 384, 46, width - 26);
      bubble.map.needsUpdate = true;
    }
    const scale = Math.max(1, distance / 9);
    bubble.sprite.scale.set(6.4 * scale, 0.8 * scale, 1);
    bubble.sprite.position.set(p.x, p.y + 2 + 0.4 * scale, p.z);
  }
  return { group, update };
}
