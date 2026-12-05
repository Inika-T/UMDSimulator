// Hand-written builders for the east-mall-clarice zone, used by specs with features: [{ type: 'custom', name }].
// Each export: (ctx) => void. See src/bldg/index.js for ctx.
export default {
  hotelFrame({ kit, edge, base }) {
    const e = edge('W',0), angle = Math.atan2(e.nx,e.nz);
    // The glass reveals between three tall brick piers are open at the parapet.
    const start=e.at(0);
    const northAt = start[1] < e.at(1)[1] ? 0 : 1;
    const direction = northAt === 0 ? 1 : -1;
    const point = (along,out) => {
      const [x,z] = e.at(northAt+direction*along/e.L);
      return [x+e.nx*out,z+e.nz*out];
    };
    const draw=(s,w,h,y,d) => { const [x,z]=point(s,0.65); kit.box(w,h,d,'#a7563e',x,base+y,z,angle); };
    for (const s of [1.2,9,16.8]) draw(s,1.7,36.8,18.4,1.5);
    draw(9,17.4,1.7,36.9,1.6);
    draw(9,17.4,1.0,31.5,1.6);
  },

  plantStacks({ kit, base, edge }) {
    for (const [x,z] of [[556,24],[561,27]]) {
      kit.cyl(1.03,1.2,7.7,12,'#b0b6b4',x,base+27.8,z);
      kit.cyl(1.16,1.16,0.2,12,'#717a7a',x,base+31.64,z);
      kit.cyl(0.89,0.89,0.05,12,'#394142',x,base+31.76,z);
    }
    const e=edge('S',2), yaw=Math.atan2(e.nx,e.nz);
    for (const at of [0.30,0.70]) {
      const [x,z]=e.at(at);
      kit.box(2.6,2.3,0.15,'#4f585b',x+e.nx*0.12,base+2.5,z+e.nz*0.12,yaw);
      for (let k=0;k<5;k++) kit.box(2.6,0.085,0.12,'#9ba49e',x+e.nx*0.25,base+1.7+k*0.36,z+e.nz*0.25,yaw);
    }
  },

  turnerGable({ kit, THREE, mat, base, wall }) {
    const x=393.35,z=-36.2,nx=0.447,nz=-0.894,yaw=Math.atan2(nx,nz);
    const shape=new THREE.Shape();
    const corners=[[-8,10.6],[-8,12.2],[-4.2,14.7],[-4.2,18.7],[-2.8,18.7],[-2.8,17.1],
      [2.8,17.1],[2.8,18.7],[4.2,18.7],[4.2,14.7],[8,12.2],[8,10.6]];
    for (const [i,[a,b]] of corners.entries()) {
      if (i===0) shape.moveTo(a,b);
      else shape.lineTo(a,b);
    }
    shape.closePath();
    kit.add(new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}),wall,mat(x,base,z,yaw));
    for(const [r,d,color] of [[0.66,1.02,'#e8e3d3'],[0.48,1.05,'#4b5658']]) {
      kit.add(new THREE.CircleGeometry(r,16),color,mat(x+nx*d,base+15.25,z+nz*d,yaw));
    }
    // The M below the oculus is separate from the visitor-centre name at the doors.
    const plaque=new THREE.Shape();
    plaque.moveTo(-0.62,0); plaque.lineTo(-0.62,1.0); plaque.lineTo(-0.48,1.0);
    plaque.lineTo(0,0.4); plaque.lineTo(0.48,1.0); plaque.lineTo(0.62,1.0);
    plaque.lineTo(0.62,0); plaque.lineTo(0.48,0); plaque.lineTo(0.48,0.76);
    plaque.lineTo(0,0.17); plaque.lineTo(-0.48,0.76); plaque.lineTo(-0.48,0); plaque.closePath();
    kit.add(new THREE.ShapeGeometry(plaque),'#e8e3d3',mat(x+nx*1.05,base+12.65,z+nz*1.05,yaw));
  },

  innGarden({ edge, kit, height, addSolid, THREE, mat, base }) {
    const e=edge('E',0), [cx,cz]=e.at(0.5), yaw=Math.atan2(e.nx,e.nz);
    const point=(s,d)=>[cx+e.rx*s+e.nx*d,cz+e.rz*s+e.nz*d];
    for (const side of [-1,1]) {
      let previous=point(side*1.75,10.6);
      for (let i=1; i<=7; i++) {
        const a=i*Math.PI/14, next=point(side*(1.75+8.0*Math.sin(a)),10.6-5.8*(1-Math.cos(a)));
        const dx=next[0]-previous[0],dz=next[1]-previous[1],len=Math.hypot(dx,dz);
        const mx=(previous[0]+next[0])/2, mz=(previous[1]+next[1])/2, g=height(mx,mz);
        const rise=0.55+0.36*Math.sin(a);
        kit.box(0.42,rise+0.3,len+0.08,'#934d3e',mx,g+(rise-0.3)/2,mz,Math.atan2(dx,dz));
        const ox=dz*0.21/len,oz=-dx*0.21/len;
        addSolid({ring:[[previous[0]+ox,previous[1]+oz],[next[0]+ox,next[1]+oz],
          [next[0]-ox,next[1]-oz],[previous[0]-ox,previous[1]-oz]],base:g-0.3,top:g+rise});
        previous=next;
      }
    }
    for (const [r,d,c] of [[0.82,0.17,'#d3b994'],[0.62,0.20,'#57646a']]) {
      kit.add(new THREE.CircleGeometry(r,16,0,Math.PI),c,mat(cx+e.nx*d,base+3.12,cz+e.nz*d,yaw));
    }
  },

  // thin steel posts under a lifted canopy (minHeight block): one per footprint corner, `inset` m in from it
  posts(ctx) {
    const { ring, kit, height, addCircle, spec, feature } = ctx;
    const under = ctx.base + (spec.minHeight ?? 4), inset = feature.inset ?? 1.2, r = feature.radius ?? 0.16;
    const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    for (const [px, pz] of ring) {
      const d = Math.hypot(cx - px, cz - pz) || 1, x = px + ((cx - px) / d) * inset, z = pz + ((cz - pz) / d) * inset;
      const g = height(x, z);
      kit.cyl(r, r, under - g + 0.2, 8, feature.color || spec.wall || '#3a4350', x, (under + g) / 2, z);
      addCircle(x, z, r + 0.05, under, g - 0.5);
    }
  },
};
