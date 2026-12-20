// The height function includes local survey corrections and can't cross a worker boundary.
// Sample it once; the worker can then do the topology, bounds and smooth normals during painting.
export function sampleGrid(g, height, inside) {
  const { nx, nz, x0, z0, step } = g, y = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * step, z = z0 + j * step;
    y[j * nx + i] = height(x, z) - (inside && x > inside.x0 && x < inside.x1 && z > inside.z0 && z < inside.z1 ? 0.6 : 0);
  }
  return { nx, nz, x0, z0, step, y, inside, cuts: inside ? [] : height.cutouts || [] };
}

export function meshGrid({ nx, nz, x0, z0, step, y, inside, cuts }) {
  const position = new Float32Array(nx * nz * 3), normal = new Float32Array(position.length), tiles = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * nx + i;
    position[3*a] = x0 + i * step; position[3*a+1] = y[a]; position[3*a+2] = z0 + j * step;
  }
  // Area-weighted face normals, accumulated across all tile boundaries in draw order.
  function face(a, b, c) {
    a *= 3; b *= 3; c *= 3;
    const ux = position[c]-position[b], uy = position[c+1]-position[b+1], uz = position[c+2]-position[b+2];
    const vx = position[a]-position[b], vy = position[a+1]-position[b+1], vz = position[a+2]-position[b+2];
    const x = uy*vz-uz*vy, y = uz*vx-ux*vz, z = ux*vy-uy*vx;
    normal[a] += x; normal[a+1] += y; normal[a+2] += z;
    normal[b] += x; normal[b+1] += y; normal[b+2] += z;
    normal[c] += x; normal[c+1] += y; normal[c+2] += z;
  }
  for (let row = 0; row < nz-1; row += 64) for (let col = 0; col < nx-1; col += 64) {
    const endRow = Math.min(nz-1, row+64), endCol = Math.min(nx-1, col+64);
    const indices = new Uint32Array((endRow-row)*(endCol-col)*6);
    let n = 0, lo = Infinity, hi = -Infinity;
    const holes = cuts.filter(([l,t,r,b]) => l < x0+endCol*step && r > x0+col*step && t < z0+endRow*step && b > z0+row*step);
    for (let j = row; j <= endRow; j++) for (let i = col; i <= endCol; i++) {
      const a = j * nx + i, b = a+1, c = a+nx, d = c+1;
      lo = Math.min(lo, y[a]); hi = Math.max(hi, y[a]);
      if (j === endRow || i === endCol) continue;
      const x = position[3*a], z = position[3*a+2];
      if (inside && x >= inside.x0+1 && position[3*d] <= inside.x1-1 && z >= inside.z0+1 && position[3*d+2] <= inside.z1-1) continue;
      if (holes.length && holes.some(([l,t,r,b]) => x+step/2 > l && x+step/2 < r && z+step/2 > t && z+step/2 < b)) continue;
      indices[n++] = a; indices[n++] = c; indices[n++] = b;
      indices[n++] = b; indices[n++] = c; indices[n++] = d;
      face(a,c,b); face(b,c,d);
    }
    if (n) {
      const first = (row*nx+col)*3, last = (endRow*nx+endCol)*3;
      tiles.push({ row, col, min: [position[first],lo,position[first+2]], max: [position[last],hi,position[last+2]], indices: indices.subarray(0,n) });
    }
  }
  for (let k = 0; k < normal.length; k += 3) {
    const x = normal[k], y = normal[k+1], z = normal[k+2], inv = 1 / (Math.sqrt(x*x+y*y+z*z) || 1);
    normal[k] *= inv; normal[k+1] *= inv; normal[k+2] *= inv;
  }
  return { position, normal, tiles };
}
