// Hand-written builders for the west-campus zone, used by specs with features: [{ type: 'custom', name }].
// Each export: (ctx) => void. See src/bldg/index.js for ctx.
export default {
  servicesGlazing({ kit, edge, feature, height, base }) {
    const e = edge(feature.edge, feature.part), [x, z] = e.at(0.5);
    const floor = height(x + e.nx * 0.5, z + e.nz * 0.5), spring = base + 3.65;
    const pane = (s, y, out, w, h, color) => kit.box(w, h, 0.08, color,
      x + e.rx * s + out * e.nx, y, z + e.rz * s + out * e.nz, Math.atan2(e.nx, e.nz));
    const trim = '#e9e3d5';
    pane(0, (floor + spring) / 2, 0.23, 5.6, spring - floor, trim);
    for (let i = -2; i <= 2; i++) {
      pane(i * 1.06, (floor + spring) / 2, 0.32, 0.98, spring - floor - 0.1, '#829da9');
    }
    for (const y of [floor + 2.3, floor + 3.2, spring]) pane(0, y, 0.4, 5.5, 0.14, trim);
  },
  // Pairs of posts inside the edges of the surveyed walkway, clear of the center aisle.
  innWalkway({ kit, height, base, spec, addCircle }) {
    const top = base + spec.minHeight;
    for (const [x, north, south] of [[-1134.5, -19.6, -8.1], [-1127, -14.4, -11.2],
      [-1119, -13.1, -10], [-1111, -11.9, -8.9], [-1102, -11.3, -8.1]]) {
      for (const z of [north, south]) {
        const foot = height(x, z) - 0.08;
        kit.cyl(0.12, 0.12, top - foot, 8, '#eeeeee', x, (foot + top) / 2, z);
        addCircle(x, z, 0.12, top, foot);
      }
    }
  },
  // Round and semicircular attic windows sit in the vertical face of a gable.
  gableWindow({ THREE, kit, mat, base, edge, height, feature: f }) {
    const e = edge(f.edge, f.part), [cx,cz] = e.at(f.at ?? 0.5), yaw = Math.atan2(e.nx,e.nz);
    const floor = f.porch ? Math.max(base, height(cx+e.nx*(f.offset+1),cz+e.nz*(f.offset+1))) : base;
    const arc = f.half ? Math.PI : 2 * Math.PI;
    for (const [radius,offset,color] of [[f.radius+0.14,0,'#e9e3d5'],[f.radius,0.035,'#465361']]) {
      const x = cx+e.nx*(f.offset+offset), z = cz+e.nz*(f.offset+offset);
      kit.add(new THREE.CircleGeometry(radius, 16, 0, arc), color, mat(x,floor+f.y,z,yaw));
    }
    if (f.half) {
      kit.box(0.1,f.radius,0.08,'#e9e3d5',cx+e.nx*(f.offset+0.08),floor+f.y+f.radius/2,cz+e.nz*(f.offset+0.08),yaw);
    }
  },

  studioMonitors({ block }) {
    // The north-light monitors occupy the uninterrupted western studio roof.
    // Their tiny vertical glazed north sides admit light above the work bays.
    for (const [x,z] of [[-548,82],[-538,82],[-528,82],[-518,82],[-548,101],[-538,101],[-528,101],[-518,101]]) {
      block([[x-3.2,z-2.8],[x+3.2,z-2.8],[x+3.2,z+2.8],[x-3.2,z+2.8]], {
        minHeight: 11, height: 11.65, wall: '#7e949a', windows: { type: 'none' },
        roof: { shape: 'shed', high: 'N', pitch: 24, color: '#a9bcc0' },
      });
    }
  },

  architectureStudios({ block }) {
    // Broad end sheds enclose three paired roof lanterns over the studio floor.
    for (const [x0,x1] of [[-544,-533.6],[-494,-477.8]]) {
      block([[x0,159],[x1,159],[x1,187.8],[x0,187.8]],{minHeight:7.45,height:8.4,
        wall:'#6e3a2c',windows:{type:'none'},roof:{shape:'shed',high:x0<-520?'W':'E',pitch:20,color:'#52555b'}});
    }
    for (const x of [-527.8,-515.5,-503.2]) {
      for (const [z0,z1,high] of [[159.4,172.2,'S'],[174,186.8,'N']]) {
        block([[x-5.6,z0],[x+5.6,z0],[x+5.6,z1],[x-5.6,z1]],{minHeight:7.45,height:8.1,
          wall:'#697b80',windows:{type:'none'},roof:{shape:'shed',high,pitch:15,color:'#454a50'}});
      }
    }
  },

  architectureBridge({ kit, edge, addSolid, height, base }) {
    const e = edge('facing:-525,200',0), [x,z]=e.at(0.85), yaw=Math.atan2(e.nx,e.nz);
    for (const side of [-1,1]) {
      const point=(width,out) => [x+e.rx*(side*3.15+width)+e.nx*out,z+e.rz*(side*3.15+width)+e.nz*out];
      const [px,pz]=point(0,3);
      const low=Math.min(base,height(px,pz))-0.15, top=Math.max(base,height(px,pz))+1.13;
      kit.box(0.34,top-low,6,'#774532',px,(low+top)/2,pz,yaw);
      kit.box(0.44,0.1,6.1,'#aaa395',px,top,pz,yaw);
      addSolid({ring:[point(-0.17,0),point(0.17,0),point(0.17,6),point(-0.17,6)],base:low,top:top+0.05});
    }
  },

  // Courtyard-side faces of Knight Hall are grey metal panel with tall glazed strips (photo k3), not brick.
  knightCourtyard({ kit, base }) {
    const face = (cx, cz, len, yaw, nx, nz) => {
      kit.box(len, 13.4, 0.3, '#8d9296', cx + nx * 0.15, base + 6.7, cz + nz * 0.15, yaw);
      for (const y of [4.6, 9.4]) kit.box(len * 0.92, 2.6, 0.12, '#4f6672', cx + nx * 0.34, base + y, cz + nz * 0.34, yaw);
    };
    face(-569.1, -96.0, 25.8, 0, 0, 1);
    face(-582.1, -78.3, 35.0, Math.PI / 2, 1, 0);
  },

  // Pulled-forward brick portal, with the glass and sunshade blades between its jambs.
  knightPortal({ kit, edge, base }) {
    const e = edge('W'), [x,z] = e.at(0.45), yaw = Math.atan2(e.nx,e.nz);
    for (const side of [-1,1]) {
      kit.box(0.85,14.3,1.3,'#a25b42', x+e.rx*side*3.95+e.nx*0.5,base+7.15,z+e.rz*side*3.95+e.nz*0.5,yaw);
    }
    for (let i=0; i<10; i++) {
      const y=3.65+i*0.59;
      kit.box(7,0.12,0.65,'#bcc5c1',x+e.nx*1.65,base+y,z+e.nz*1.65,yaw);
    }
  },

  quadBays({ kit, edge, base }) {
    const e = edge('S',0), [x,z]=e.at(0.5), yaw=Math.atan2(e.nx,e.nz);
    for (const side of [-1,1]) {
      const px=x+side*e.rx*3.2, pz=z+side*e.rz*3.2;
      kit.box(2.2,2.4,0.58,'#e9e3d7',px+e.nx*0.29,base+1.9,pz+e.nz*0.29,yaw);
      for (const t of [-0.5,0.5]) {
        kit.box(0.78,1.65,0.1,'#57636a',px+e.rx*t+e.nx*0.6,base+2,pz+e.rz*t+e.nz*0.6,yaw);
      }
    }
  },
};
