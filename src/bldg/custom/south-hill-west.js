// Hand-written builders for the south-hill-west zone, used by specs with features: [{ type: 'custom', name }].
// Each export: (ctx) => void. See src/bldg/index.js for ctx.
// Each skylight is a walkable, raised gable over the flat roof. Frame bars sit on
// the two sloping panes, so the spine reads as glazing even in the aerial view.
function skylight(ctx, x, z, width, length, alongX) {
  const { base, kit, block } = ctx;
  const point = (a, b) => alongX ? [x + b, z + a] : [x + a, z + b];
  const ring = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b]) => point(a * width / 2, b * length / 2));
  const rise = width * 0.21;
  block(ring, { height: 18, minHeight: 17.45, wall: '#66787a', windows: { type: 'none' },
    roof: { shape: 'gable', rise, pitch: 23, ridge: 'long', color: '#4c6568' } });
  const yaw = alongX ? Math.PI / 2 : 0;
  const count = Math.ceil(length / 2.6);
  for (let i = 0; i <= count; i++) {
    for (const side of [-1, 1]) {
      const [px, pz] = point(side * width / 4, length * (i / count - 0.5));
      kit.box(Math.hypot(width / 2, rise), 0.09, 0.1, '#b9c4be', px, base + 18 + rise / 2 + 0.05, pz, yaw, 0, -side * (alongX ? -1 : 1) * Math.atan2(rise, width / 2));
    }
  }
}

export default {
  residenceDoor({ edge, feature:f, kit, THREE, mat, base, height }) {
    const e=edge(f.edge,f.part), [x,z]=e.at(f.at ?? 0.5), yaw=Math.atan2(e.nx,e.nz);
    const sill=Math.max(base,height(x,z))+f.steps*0.17;
    const shape=new THREE.Shape();
    shape.moveTo(-1.65,0);shape.lineTo(1.65,0);shape.lineTo(0,1.05);shape.closePath();
    kit.add(new THREE.ExtrudeGeometry(shape,{depth:0.38,bevelEnabled:false}),'#e9e2d2',mat(x,sill+3.0,z,yaw));
    if (f.fanlight) {
      kit.add(new THREE.CircleGeometry(0.59,12,0,Math.PI),'#53616b',
        mat(x+e.nx*0.41,sill+3.05,z+e.nz*0.41,yaw));
    }
  },

  diningVestibule({ edge, feature, block, sign, kit, base }) {
    const e = edge(feature.edge), [x,z] = e.at(feature.at), yaw = Math.atan2(e.nx,e.nz);
    const point = (s,d) => [x+e.rx*s+e.nx*d, z+e.rz*s+e.nz*d];
    block([point(-4.7,-0.3),point(4.7,-0.3),point(4.7,3.5),point(-4.7,3.5)], {
      minHeight: 3.48, height: 3.85, wall: '#789e8e', windows: { type: 'none' },
      roof: { shape: 'hip', pitch: 37, color: '#89af99' },
    });
    for (const s of [-4.4,-2.65,-0.9,0.9,2.65,4.4]) {
      const [px,pz] = point(s,3.24);
      kit.box(0.1,3.45,0.13,'#eeeae0',px,base+1.75,pz,yaw);
    }
    sign('SOUTH CAMPUS DINING HALL',feature.edge,{at:feature.at,y:3.7,width:6,offset:3.54,font:'sans',color:'#364a42',panel:'#89af99'});
  },

  smithClock({ THREE, kit, mat, height, addSolid }) {
    const x = -404.5, z = 396.4, ground = height(x,z), stone = '#d9d6c8';
    kit.box(2.5,1.8,1.85,stone,x,ground+0.88,z);
    kit.box(1.85,7.4,1.22,'#a25b40',x,ground+5.45,z);
    kit.box(1.98,2.25,1.38,stone,x,ground+10.15,z);
    kit.box(2.16,0.18,1.54,'#8c8f82',x,ground+11.32,z);
    for (const side of [-1,1]) {
      const yaw = side < 0 ? Math.PI : 0, pz = z + side*0.71;
      kit.add(new THREE.CircleGeometry(0.67,20),'#55554f',mat(x,ground+10.22,pz,yaw));
      kit.add(new THREE.CircleGeometry(0.60,20),'#ebe8dc',mat(x,ground+10.22,pz+side*0.018,yaw));
      kit.box(0.067,0.47,0.04,'#393934',x,ground+10.43,pz+side*0.046,yaw);
      kit.box(0.34,0.065,0.04,'#393934',x+side*0.14,ground+10.22,pz+side*0.051,yaw);
    }
    addSolid({ring:[[x-1.25,z-0.925],[x+1.25,z-0.925],[x+1.25,z+0.925],[x-1.25,z+0.925]],base:ground-0.1,top:ground+11.4});
  },

  smithRoofs(ctx) {
    const { block } = ctx;
    // Sloping sector roofs from the gridded ortho. Use a faceted band with a
    // smaller concentric top to keep both the curved plan and collision.
    for (const [cx, cz, radius, halfAngle, direction] of [
      [-483.4, 267.4, 13.3, Math.PI / 2, -1], [-480.6, 375.6, 22.2, 0.65, 1],
    ]) {
      const ring = [[cx, cz]];
      for (let i = 0; i <= 12; i++) {
        const angle = halfAngle * (2 * i / 12 - 1);
        ring.push([cx + radius * Math.sin(angle), cz + direction * radius * Math.cos(angle)]);
      }
      block(ring, { height: 18.1, minHeight: 17.45, wall: '#d4d0be', windows: { type: 'none' },
        roof: { shape: 'mansard', rise: 2.2, color: '#a8aba3' } });
    }
    skylight(ctx, -483.4, 274.8, 4.8, 22, false);
    skylight(ctx, -450.8, 285, 5.8, 22, false);
    skylight(ctx, -450.5, 330, 6.3, 22, false);
    skylight(ctx, -483, 360.6, 5.4, 29, true);
    block([[-518.7,280],[-508,280],[-508,290.6],[-518.7,290.6]], {
      minHeight: 17.45, height: 18, windows: { type: 'none' }, roof: { shape: 'hip', pitch: 29, color: '#969d99' },
    });
  },

  // The cream bay frames project only slightly over the brick walls. Group
  // the paired windows vertically, keeping the ground-storey doors clear.
  windowBays({ kit, base, edge, feature: f }) {
    const e = edge(f.edge, f.part), yaw = Math.atan2(e.nx, e.nz);
    for (const at of f.bays) {
      const [x,z] = e.at(at);
      const draw = (w,h,offsetY,depth,color) => kit.box(w,h,depth,color,x+e.nx*depth/2,base+offsetY,z+e.nz*depth/2,yaw);
      draw(f.width, f.top - f.bottom, (f.bottom + f.top) / 2, 0.4, f.frame);
      for (let i = 0; i < f.floors; i++) {
        const y = f.bottom + (i + 0.5) * (f.top - f.bottom) / f.floors;
        for (const side of [-1, 1]) {
          kit.box(f.width * 0.36, f.paneHeight, 0.12, '#4f646b',
            x + side * e.rx * f.width * 0.22 + e.nx * 0.43, base + y,
            z + side * e.rz * f.width * 0.22 + e.nz * 0.43, yaw);
        }
      }
    }
  },
};
