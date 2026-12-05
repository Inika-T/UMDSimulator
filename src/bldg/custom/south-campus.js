// Hand-written builders for the south-campus zone, used by specs with features: [{ type: 'custom', name }].
// Each export: (ctx) => void. See src/bldg/index.js for ctx.
import southHillWest from './south-hill-west.js';

export default {
  windowBays: southHillWest.windowBays,

  porchDetail({ feature: f, spec, kit, mat, THREE, base, edge, height, sign }) {
    const porch = spec.features.find(feature => feature.type === 'portico');
    if (!porch) return;
    const e = edge(porch.edge, porch.part), at = porch.at ?? 0.5, [cx,cz] = e.at(at);
    const yaw = Math.atan2(e.nx, e.nz), depth = porch.depth, steps = porch.steps ?? 3;
    const ground = Math.max(base, height(cx+e.nx*0.4,cz+e.nz*0.4),
      height(cx+e.nx*(depth+steps*0.34+0.6),cz+e.nz*(depth+steps*0.34+0.6)));
    const lintel = ground + (steps ? steps*0.17 : 0.05) + porch.height;
    const w = Math.min(porch.width,e.L+2);
    if (f.lettering) {
      sign(spec.name.toUpperCase(),porch.edge,{part:porch.part,at,
        y:lintel+0.47-base,offset:depth+0.27,width:Math.min(w*0.78,6),color:'#59574f',panel:'#efe6d6',font:'serif'});
    }
    if (!f.window) return;
    const half = f.window === 'lunette', radius = half ? w*0.09 : w*0.052;
    const y = lintel + 0.9 + w*(half ? 0.032 : 0.068);
    for (const [r,out,color] of [[radius+0.12,depth+0.28,'#f7efdc'],[radius,depth+0.31,'#46545d']]) {
      kit.add(new THREE.CircleGeometry(r,16,0,half ? Math.PI : Math.PI*2),
        color,mat(cx+e.nx*out,y,cz+e.nz*out,yaw));
    }
    if (half) kit.box(0.08,radius,0.07,'#efe6d6',cx+e.nx*(depth+0.34),y+radius/2,cz+e.nz*(depth+0.34),yaw);
  },

  cecilStoop({ edge, kit, feature, base, height, addSurface }) {
    const e=edge(feature.edge), [x,z]=e.at(0.5), yaw=Math.atan2(e.nx,e.nz);
    const point=(s,d)=>[x+e.rx*s+e.nx*d,z+e.rz*s+e.nz*d];
    const sill=Math.max(base,height(...point(0,1)))+1.48;
    const levels=[];
    function tread(left,right,y) {
      const [px,pz]=point((left+right)/2,1.05);
      const bottom=Math.min(height(px,pz),y)-0.35;
      kit.box(right-left,y-bottom,2.1,'#bca999',px,(y+bottom)/2,pz,yaw);
      levels.push([left,right,y]);
    }
    tread(-1.65,1.65,sill);
    for (const side of [-1,1]) {
      const ground=height(...point(side*4.55,1.05));
      const steps=Math.max(1,Math.ceil((sill-ground)/0.18));
      for (let i=0; i<steps; i++) {
        const s=1.65+i*0.32;
        tread(side<0?-s-0.32:s,side<0?-s:s+0.32,sill-(i+1)*(sill-ground)/steps);
      }
    }
    const width=Math.max(...levels.flatMap(([a,b])=>[Math.abs(a),Math.abs(b)]));
    addSurface({bb:[x-width-3,z-width-3,x+width+3,z+width+3],at(px,pz) {
      const dx=px-x, dz=pz-z, depth=dx*e.nx+dz*e.nz, s=dx*e.rx+dz*e.rz;
      if (depth<0 || depth>2.1) return null;
      return levels.find(([a,b])=>s>=a && s<=b)?.[2] ?? null;
    }});
    kit.box(2.55,3.3,0.25,'#f1ece2',x+e.nx*0.14,sill+1.65,z+e.nz*0.14,yaw);
    kit.box(1.85,2.6,0.1,'#565654',x+e.nx*0.32,sill+1.3,z+e.nz*0.32,yaw);
  },

  calvertGable({ edge, kit, THREE, mat, base }) {
    const e = edge('facing:0,340'), [x,z] = e.at(0.5), yaw = Math.atan2(e.nx,e.nz);
    const gable = new THREE.Shape();
    gable.moveTo(-3.7,0); gable.lineTo(-3.7,1.35);
    gable.quadraticCurveTo(0,3.05,3.7,1.35); gable.lineTo(3.7,0); gable.closePath();
    kit.add(new THREE.ExtrudeGeometry(gable,{depth:0.52,bevelEnabled:false,curveSegments:7}),'#994c36',mat(x,base+11.35,z,yaw));
    for (const [radius,out,color] of [[0.64,0.56,'#e8dfcf'],[0.47,0.60,'#52606a']]) {
      kit.add(new THREE.CircleGeometry(radius,16),color,mat(x+e.nx*out,base+12.4,z+e.nz*out,yaw));
    }
  },
};
