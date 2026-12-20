// One set of interchangeable pieces for the player, the editor and campus students.
// Coordinates are metres relative to the joint that moves the piece. Forward is +Z.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { LOOKS, DEFAULT_LOOK } from './looks.js';

const slots = ['skin', 'hair', 'top', 'bottom', 'eyes', 'shoes', 'pack', 'trim'];
const ivory = '#fff8e7', ink = '#21212a', gold = '#ffc533';
const sides = [-1, 1];
const cache = new Map();
// Fixed details use linear RGB. A negative red channel identifies a dyeable fabric/skin
// slot, with a brightness multiplier in green.
function dye(key) {
  if (key.startsWith('#')) return new THREE.Color(key);
  const [name, gain = '1'] = key.split(':');
  const index = slots.indexOf(name);
  if (index < 0) throw Error(`Unknown student colour ${key}`);
  return new THREE.Color(-1 - index, +gain, 0);
}
function piece(key, draw) {
  if (!cache.has(key)) {
    const k = new Kit(dye);
    draw(k);
    cache.set(key, k.mesh(key).geometry);
  }
  return cache.get(key);
}

// Elliptical cross sections, from bottom to top. Sharing vertices smooths the
// cheeks and tapered sleeves while preserving the low-poly silhouette.
function profile(k, color, rows, count = 10, insetFace = false) {
  const xyz = [], faces = [];
  for (const [y, w, d, z = 0, x = 0] of rows) {
    const start = xyz.length / 3;
    for (let i = 0; i < count; i++) {
      const a = i * 2 * Math.PI / count;
      const px = x + Math.sin(a)*w;
      let pz = z + Math.cos(a)*d;
      if (insetFace && Math.cos(a) > 0) {
        const radius = Math.hypot(px,(y-1.61)*.93);
        pz -= .132*THREE.MathUtils.smoothstep(.17-radius,0,.045);
      }
      xyz.push(px,y,pz);
      const p = start + i, q = start + (i + 1) % count;
      if (start) faces.push(p - count, q - count, p, q - count, q, p);
    }
  }
  const end = xyz.length / 3 - count;
  for (let i = 1; i < count - 1; i++) faces.push(0, i + 1, i, end, end + i, end + i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  g.setIndex(faces); g.computeVertexNormals(); k.add(g, color);
}
function oval(k, c, x, y, z, w, h, d, tilt = 0) {
  k.geo(new THREE.SphereGeometry(1, 9, 6).scale(w, h, d).rotateZ(tilt), c, x, y, z);
}
const skull = [
  [-.151,.043,.056,.046], [-.132,.083,.096,.029], [-.085,.123,.127,.01],
  [-.033,.143,.148], [.035,.146,.149], [.095,.137,.137], [.146,.098,.094], [.166,.04,.04],
];
function face(k, style) {
  profile(k,'skin',skull,16);
  for (const s of sides) {
    oval(k, 'skin', s*.142,-.018,0,.027,.043,.024);
    oval(k, 'skin:0.68', s*.151,-.018,.017,.012,.022,.008);
    const x = s*.058;
    oval(k, '#fffaf2', x,0,.135,.033,.021,.012);
    oval(k, 'eyes', x,0,.145,.016,.019,.007);
    oval(k, '#18131a', x,.001,.151,.009,.013,.004);
    oval(k, '#ffffff', x-.004,.008,.155,.0045,.0045,.002);
    oval(k, 'hair:0.55', x,.042,.14,.035,.007,.007,-s*.09);
    if (style === 'Freckles') for (let i = 0; i < 4; i++) {
      oval(k, 'skin:0.48', s*(.06+i*.011),-.038+.008*(i%2),.137-i*.007,.0036,.0036,.003);
    }
  }
  oval(k, 'skin:0.96', 0,-.034,.147,.018,.022,.018);
  if (style === 'Beard') {
    oval(k, 'hair', 0,-.126,.087,.082,.037,.048);
    for (const s of sides) oval(k, 'hair', s*.089,-.092,.075,.035,.076,.039,-s*.61);
  }
  if (style === 'Mustache' || style === 'Beard') {
    for (const s of sides) oval(k, 'hair', s*.023,-.067,.144,.029,.009,.008,-s*.23);
  }
  const grin = style === 'Grin';
  oval(k, '#592d28', 0,-.088,.137,.039,grin ? .015 : .005,.005);
  if (grin) oval(k, ivory, 0,-.084,.14,.034,.008,.004);
  for (const s of sides) oval(k, '#592d28', s*.037,-.083,.132,.014,.004,.004,s*.51);
}
function eyewear(k, style) {
  const shades = style === 'Shades';
  for (const s of sides) {
    const x = s*.061;
    if (style === 'Round') k.geo(new THREE.TorusGeometry(.046,.0045,5,20), '#594336', x,0,.163);
    else {
      if (shades) k.box(.097,.063,.009,'#253444',x,0,.163);
      for (const a of sides) {
        k.box(.104,.009,.01,ink,x,a*.034,.164);
        k.box(.009,.07,.01,ink,x+a*.05,0,.164);
      }
    }
    k.box(.01,.009,.166,ink,s*.13,.015,.084,-s*.28);
  }
  k.box(.032,.008,.009,ink,0,.011,.164);
}
// Follow the same cross sections as the head. A tilted sphere intersects
// the forehead and leaves bare patches on the crown and above the temples.
function buzzCut(k) {
  const vertices = [], triangles = [], count = 32;
  const rows = [...skull.slice(2,5),[.125,.123,.121],[.148,.098,.094],
    [.167,.059,.057],[.175,.023,.023]];
  for (let j=0;j<rows.length;j++) {
    for (let i=0;i<count;i++) {
      const a = i*2*Math.PI/count, front = Math.cos(a);
      const edge = .014 + .071*THREE.MathUtils.smoothstep(front,.15,.64)
        - .098*THREE.MathUtils.smoothstep(-front,.05,.93);
      const y = Math.max(edge,rows[j][0]);
      const hi = rows.findIndex(r => r[0]>=y);
      const lo = rows[hi-1], up = rows[hi], t = (y-lo[0])/(up[0]-lo[0]);
      const at = n => THREE.MathUtils.lerp(lo[n] || 0,up[n] || 0,t);
      const pad = .008;
      vertices.push((at(1)+pad)*Math.sin(a),y,at(3)+(at(2)+pad)*front);
      const p = i+j*count, q = (i+1)%count+j*count;
      if (j) triangles.push(p-count,q-count,p,q-count,q,p);
    }
  }
  const end = vertices.length/3-count;
  for (let i=1;i<count-1;i++) triangles.push(end,end+i,end+i+1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(triangles); g.computeVertexNormals();
  k.add(g,'hair');
}
function hair(k, style, tips) {
  if (style === 'Buzz cut') return buzzCut(k);
  const tied = style === 'Top knot' || style === 'Ponytail' || style === 'Space buns';
  const long = style === 'Long layers' || style === 'Bob';
  const cap = style === 'Ball cap' || style === 'Beanie';
  const r = .163;
  k.geo(new THREE.SphereGeometry(r,16,8,0,Math.PI*2,0,1.65).scale(1,1.09,1.04).rotateX(-.46), 'hair',0,.019,-.009);
  oval(k,'hair:0.79',0,.015,-.076,r*.91,.142,.096);
  for (const s of sides) oval(k,'hair',s*.132,.056,.018,.026,.074,.069,-s*.14);
  if (cap) {
    k.geo(new THREE.SphereGeometry(.179,16,8,0,Math.PI*2,0,1.49).scale(1,1,1.03),'top',0,.041,0);
    k.cyl(.184,.184,.046,16,'top:0.76',0,.078,0);
    if (style === 'Ball cap') {
      oval(k,'top',0,.064,.153,.148,.012,.119);
      k.cyl(.019,.019,.014,8,'top:0.75',0,.22,0);
      letter(k,0,.137,.155,.33);
    } else oval(k,'trim',0,.239,0,.046,.045,.046);
  } else if (style === 'Curls' || style === 'Afro') {
    const big = style === 'Afro', size = big ? .198 : .146;
    oval(k,'hair',0,big ? .123 : .107,-.032,size*1.1,size*.94,size*1.12);
    for (let i = 0; i < 13; i++) {
      const a = i*2*Math.PI/13;
      oval(k,i%3 ? 'hair' : 'hair:1.25',Math.sin(a)*size,(big ? .095 : .063)+.056*Math.cos(a)+.009*Math.sin(5*a),
        Math.cos(a)*size-.025,big ? .076 : .057,big ? .081 : .061,.058);
    }
    for (let i=0;i<9;i++) {
      const a = i*2*Math.PI/9;
      oval(k,i%2 ? 'hair' : 'hair:1.15',Math.sin(a)*size*.67,size*1.08+.02*Math.cos(a),
        Math.cos(a)*size*.7-.024,size*.38,size*.32,size*.4);
    }
  } else if (style === 'Twists') {
    for (let i = -5; i <= 5; i++) {
      const a = i*.4;
      for (let j = 0; j < 5; j++) oval(k,j%2 ? 'hair' : 'hair:1.2',.156*Math.sin(a),.105-.057*j-.014*(i%2),-.15*Math.cos(a),.031,.05,.032);
    }
  } else if (tied) {
    if (style === 'Ponytail') {
      oval(k,'trim',0,.083,-.16,.057,.053,.042);
      oval(k,'hair',0,-.06,-.206,.078,.19,.074);
    } else if (style === 'Top knot') oval(k,'hair',0,.165,-.087,.091,.089,.085);
    else for (const s of sides) oval(k,'hair',s*.137,.147,-.044,.079,.085,.078);
  } else if (long) {
    const h = style === 'Bob' ? .133 : .225;
    oval(k,'hair:0.85',0,.059-h,-.093,.166,h+.045,.089);
    for (const s of sides) {
      oval(k,'hair',s*.145,.054-h*.65,.014,.042,h,.112,s*.05);
      oval(k,'hair:1.16',s*.134,.102-h,.096,.028,h,.051,-s*.06);
      if (style === 'Long layers' && tips) oval(k,tips,s*.136,.152-2*h,.097,.025,.056,.041);
      oval(k,'hair',s*.086,.125,.089,.093,.048,.065,-s*.6);
    }
  } else {
    for (let i = 0; i < 4; i++) oval(k,i%2 ? 'hair' : 'hair:1.18',-.077+.049*i,.115+.013*i,.095-.009*i,.081,.048,.063,.46);
    if (style === 'Waves') for (const s of sides) {
      oval(k,'hair',s*.082,.123,.11,.094,.065,.064,-s*.54);
      oval(k,'hair:1.15',s*.147,.034,.034,.047,.091,.073,s*.19);
      oval(k,'hair',s*.106,-.061,-.099,.071,.105,.065,-s*.31);
    }
  }
}

function letter(k,x,y,z,size) {
  for (const s of sides) {
    k.box(.037*size,.156*size,.014,'trim',x+s*.075*size,y,z);
    k.box(.034*size,.111*size,.014,'trim',x+s*.036*size,y+.025*size,z+.001,0,0,-s*.63);
    for (const a of sides) k.box(.06*size,.021*size,.016,'trim',x+s*.075*size,y+a*.074*size,z);
  }
}
function waist(k) {
  profile(k,'bottom',[[.804,.137,.1],[.85,.18,.128],[.948,.168,.117]]);
}
// The torso's cross sections, and a band laid over them from hem to collar at angle a.
const chest = [[.887,.194,.14],[.94,.199,.144],[1.078,.176,.129],[1.29,.216,.146],
  [1.375,.233,.13],[1.414,.187,.114],[1.446,.087,.088]];
function seam(k,a,radius,color) {
  const line = chest.slice(0,-1).map(([y,w,d]) => new THREE.Vector3(Math.sin(a)*w*1.012,y,Math.cos(a)*d*1.012));
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line),24,radius,5),color);
}
// Rounded baffles between pinched seams, for the puffer's body and sleeves.
function baffles(rows,count,swell) {
  const from = rows[0][0], to = rows.at(-1)[0];
  return Array.from({length:count*6+1},(_,i) => {
    const y = from+(to-from)*i/(count*6);
    const hi = Math.max(1,rows.findIndex(r => r[0]>=y-1e-9));
    const lo = rows[hi-1], up = rows[hi], t = (y-lo[0])/(up[0]-lo[0]);
    const puff = 1+swell*Math.sqrt(Math.abs(Math.sin(Math.PI*i/6)));
    return [y,(lo[1]+(up[1]-lo[1])*t)*puff,(lo[2]+(up[2]-lo[2])*t)*puff];
  });
}
function torso(k, style, preview = false) {
  if (!preview) {
    waist(k);
    k.cyl(.074,.081,.14,12,'skin',0,1.48,0);
  }
  profile(k,'top',style === 'Puffer' ? [...baffles(chest.slice(0,5),4,.075),...chest.slice(5)] : chest,12);
  k.cyl(.094,.105,.029,12,'top:0.65',0,1.444,0);
  const stripe = (y,h,c,w=.201,d=.146) => profile(k,c,[[y-h/2,w,d],[y+h/2,w,d]],12);
  stripe(.91,.034,'top:0.74');
  if (style === 'Flannel') {
    for (const y of [.985,1.095,1.205,1.315]) {
      const i = chest.findIndex(r => r[0]>=y), lo = chest[i-1], up = chest[i], t = (y-lo[0])/(up[0]-lo[0]);
      const w = lo[1]+(up[1]-lo[1])*t, d = lo[2]+(up[2]-lo[2])*t;
      stripe(y,.026,'top:0.55',w*1.012,d*1.012);
      stripe(y+.039,.006,'trim',w*1.01,d*1.01);
    }
    for (const a of [-2.45,-1.95,-.82,-.34,.34,.82,1.95,2.45]) seam(k,a,.008,'top:0.55');
    seam(k,0,.012,'top:0.75');
    for (let i=0;i<5;i++) oval(k,ivory,0,1+i*.085,.158-.012*(i === 1 || i === 2),.01,.01,.006);
    for (const s of sides) k.box(.072,.072,.025,'top:0.7',s*.058,1.416,.108,0,0,s*.55);
  } else if (style === 'Puffer') {
    seam(k,0,.014,'top:0.5');
    k.box(.016,.04,.012,'#c9ced6',0,1.39,.152);
    k.cyl(.102,.116,.084,12,'top:0.85',0,1.45,0);
    for (const s of sides) k.box(.012,.1,.014,'top:0.45',s*.11,1.04,.128,0,0,-s*.35);
  }
  if (style === 'Maryland' || style === 'Jersey') {
    letter(k,0,1.235,.145,1);
    stripe(.95,.029,style === 'Jersey' ? 'trim' : gold);
    stripe(.915,.025,ink,.203,.148);
    if (style === 'Jersey') for (const s of sides) k.box(.028,.104,.016,'trim',s*.036,1.395,.114,0,0,-s*.72);
  } else if (style === 'Hoodie') {
    oval(k,'top:0.78',0,1.381,-.098,.187,.11,.108);
    k.box(.23,.115,.023,'top:0.8',0,1.021,.127);
    for (const s of sides) {
      k.box(.01,.167,.011,ivory,s*.047,1.337,.144,0,0,s*.08);
      k.box(.014,.029,.014,ink,s*.052,1.253,.143);
    }
  } else if (style === 'Polo' || style === 'Henley') {
    k.box(.035,.144,.014,'top:0.7',0,1.359,.135);
    for (const y of [1.31,1.347,1.384]) k.box(.013,.013,.009,ivory,0,y,.144);
    if (style === 'Polo') for (const s of sides) k.box(.066,.088,.023,'top:0.8',s*.059,1.411,.114,0,0,s*.46);
  } else if (style === 'Rugby' || style === 'Striped tee') {
    const rugby = style === 'Rugby';
    for (let i=0;i<5;i++) stripe(.98+i*.09,rugby ? .043 : .015,'trim',.2+.008*i,.149);
  } else if (style === 'Varsity' || style === 'Track jacket') {
    const varsity = style === 'Varsity';
    stripe(.922,.018,'trim',.203,.148);
    k.box(.013,.495,.012,'trim',0,1.18,.148);
    if (varsity) {
      letter(k,-.104,1.264,.132,.45);
      for (let i=0;i<5;i++) oval(k,ivory,0,1.014+i*.081,.155,.012,.012,.006);
    } else {
      stripe(1.304,.056,'trim',.221,.149);
      k.cyl(.104,.119,.086,12,'top',0,1.446,0);
    }
  }
}
function sleeve(k, style, lower, preview = false) {
  const tee = ['Maryland','Tee','Polo','Jersey','Striped tee'].includes(style);
  const c = style === 'Varsity' ? 'trim' : 'top';
  if (lower) {
    if (preview && tee) return;
    const r = tee ? .052 : .068;
    const rows = [[-.266,r*.73,r*.79],[-.105,r,r*1.05],[-.02,r,r],[.042,r*.74,r*.8]];
    profile(k,tee ? 'skin' : c,style === 'Puffer' ? baffles(rows,3,.14) : rows,8);
    if (style === 'Flannel') for (const y of [-.19,-.09,.005]) {
      const w = y < -.105 ? r*(.73+.27*(y+.266)/.161) : r;
      k.cyl(w*1.07,w*1.07,.022,8,'top:0.55',0,y,0);
    }
    if (!tee) k.cyl(r*.92,r*.86,.05,8,'top:0.73',0,-.254,0);
    if (preview) return;
    oval(k,'skin',0,-.308,0,.045,.077,.054);
    oval(k,'skin:0.94',0,-.3,.044,.03,.042,.025);
  } else {
    if (tee && !preview) k.cyl(.061,.05,.165,8,'skin',0,-.25,0);
    const end = tee ? -.189 : -.314;
    const rows = [[end,.072,.076],[-.08,.081,.086],[.012,.075,.077],[.053,.055,.059],[.066,.029,.03]];
    profile(k,c,style === 'Puffer' ? [...baffles(rows.slice(0,3),3,.12),...rows.slice(3)] : rows,10);
    if (style === 'Flannel') for (const [y,w] of [[-.22,.079],[-.12,.083],[-.02,.082]]) k.cyl(w,w,.022,10,'top:0.55',0,y,0);
    k.cyl(.074,.074,.024,10,style === 'Jersey' || style === 'Rugby' ? 'trim' : `${c}:0.83`,0,end+.01,0);
  }
}
function leg(k, style, lower, preview = false) {
  const short = style.includes('shorts') || style === 'Shorts', jog = style === 'Joggers', track = style === 'Track pants';
  if (lower) {
    if (short && preview) return;
    const r = short ? .058 : jog ? .064 : .073;
    profile(k,short ? 'skin' : 'bottom',[[-.413,r*.8,r*.82],[-.30,r*.88,r*.91],[-.14,r*1.15,r*1.18,-.009],[0,r*1.1,r*1.12],[.046,r*.78,r*.78]]);
    if (short) {
      k.cyl(.063,.058,.15,10,ivory,0,-.349,0);
      k.cyl(.065,.065,.016,10,'top',0,-.299,0);
    } else k.cyl(r*.93,r*.91,.056,10,'bottom:0.72',0,-.364,0);
  } else {
    if (short && !preview) k.cyl(.074,.064,.19,10,'skin',0,-.349,0);
    const end = short ? -.277 : -.414;
    profile(k,'bottom',[[end,short ? .094 : .08,short ? .1 : .084],[-.169,.096,.106],[-.031,.1,.114],[.059,.082,.087]]);
    if (style === 'Cargo') for (const s of sides) {
      k.box(.028,.125,.128,'bottom:0.84',s*.091,-.238,0);
      k.box(.034,.031,.135,'bottom:1.17',s*.092,-.19,0);
    }
  }
  if (track || style === 'Gym shorts' && !lower) for (const s of sides) {
    k.box(.013,track ? .35 : .243,.022,ivory,s*(lower ? .08 : .094),track ? -.194 : -.144,0);
  }
}

// Assemble the same patterns as the dressed rig without the wearer. Cache
// the undyed garment so changing colours only updates its vertex colours.
export function clothingPreview(look,field) {
  const style = LOOKS[field][look[field]], top = field === 'topStyle';
  const geometry = piece('preview '+style,k => {
    if (top) torso(k,style,true);
    else waist(k);
    for (const s of sides) {
      const limb = new Kit(dye), draw = top ? sleeve : leg;
      draw(limb,style,true,true);
      for (const g of limb.parts) g.translate(0,top ? -.3 : -.41,0);
      draw(limb,style,false,true);
      for (const g of limb.parts) {
        g.rotateZ(s*(top ? .29 : .055));
        k.parts.push(g.translate(s*(top ? .244 : .1),top ? 1.38 : .9,0));
      }
    }
  });
  return coloured(geometry,studentColors(look));
}
function shoe(k, style) {
  const boot = style === 'Boots', high = boot || style === 'High tops';
  profile(k,boot ? ink : '#e9e6df',[[-.09,.072,.143,.048],[-.058,.077,.147,.048]],12);
  profile(k,'shoes',[[-.06,.076,.143,.048],[-.021,.074,.135,.045],[.02,.075,.094,.013],[high ? .103 : .045,.078,.08]],12);
  if (high) k.cyl(.083,.08,.025,12,'shoes:0.64',0,.097,0);
  if (boot) {
    k.cyl(.083,.081,.066,12,'shoes',0,.133,0);
    k.cyl(.087,.087,.018,12,'shoes:0.64',0,.168,0);
  }
  if (style !== 'Slip-ons') for (let i=0;i<3;i++) k.box(.075,.009,.012,boot ? gold : '#b6bec6',0,.013-i*.011,.098+i*.018);
  if (style === 'Trainers') for (const s of sides) k.box(.009,.022,.085,'top',s*.073,-.028,.041,0,.31);
}
export function shoePreview(look) {
  const style = LOOKS.shoeStyle[look.shoeStyle];
  // Off the foot, the opening shows: a dark lining just above the collar.
  const geometry = piece('preview '+style,k => {
    shoe(k,style);
    const top = style === 'Boots' ? .178 : style === 'High tops' ? .111 : .046;
    k.cyl(.062,.062,.004,12,'#2b2422',0,top,0);
  });
  return coloured(geometry,studentColors(look));
}
function backpack(k) {
  // A continuous padded band from the top seam, over the shoulder, around
  // the ribs and into the bottom corner. Join the segments on shared rings.
  for (const s of sides) {
    const path = [[.108,1.34,-.185],[.133,1.413,-.126],[.152,1.445,-.055],
      [.153,1.445,.048],[.149,1.402,.105],[.142,1.30,.124],[.148,1.153,.102],
      [.17,1.078,.07],[.188,1.047,0],[.173,1.018,-.105],[.13,1.013,-.185]];
    const band = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
      path.map(([x,y,z]) => new THREE.Vector3(s*x,y,z))),32,.021,8);
    k.add(band,'pack');
    k.box(.052,.042,.04,'pack:0.43',s*.148,1.153,.108);
    k.box(.038,.012,.01,'pack',s*.148,1.153,.13);
  }
  const y = 1.174, h = .377;
  k.box(.301,h,.157,'pack',0,y,-.201);
  oval(k,'pack',0,y+h/2,-.202,.151,.056,.079);
  k.box(.255,h*.41,.052,'pack:0.75',0,y-h*.213,-.295);
  k.box(.248,.012,.008,ink,0,y-h*.093,-.323);
  k.box(.017,.034,.011,gold,-.088,y-h*.13,-.33);
  k.box(.068,.054,.012,'#c58e54',0,y+.098,-.285);
  for (const s of sides) k.box(.007,.029,.013,ink,s*.011,y+.098,-.293);
}

// Costumes replace pieces on the same joints. The saved student underneath
// stays intact, including the face that shows through either food costume.
const costumes = {
  Alien: { skin:'#90eb95', top:'#463d86', bottom:'#272842', shoes:'#74e5e2', trim:'#99fcdd' },
  'Hot dog': { top:'#a33122', bottom:'#502730', shoes:'#c83226' },
  Banana: { top:'#f7bd15', bottom:'#352d26', shoes:'#ffcd21' },
  Testudo: { skin:'#5c3821', top:'#5c3821', bottom:'#5c3821', shoes:'#4b2d1a', trim:'#f3e6b5' },
};
function alienHead(k) {
  profile(k,'skin',[[-.158,.05,.074,.04],[-.1,.129,.135,.024],[.03,.203,.18],
    [.16,.213,.195],[.237,.16,.146],[.273,.057,.066]],18);
  for (const s of sides) {
    oval(k,'#17142c',s*.092,.029,.158,.068,.097,.039,-s*.52);
    oval(k,'#c4fffa',s*.084,.067,.194,.017,.024,.008,-s*.52);
    k.cyl(.011,.016,.163,8,'skin',s*.138,.275,0,0,0,-s*.47);
    oval(k,'trim',s*.175,.347,0,.036,.036,.036);
  }
  oval(k,'#264c45',0,-.083,.164,.036,.007,.006);
}

// Brown plush with a short terrapin beak and concentric diamonds on the shell.
const tan = '#cc9d5e', tanDark = '#a87842';
function terrapinHead(k) {
  profile(k,'skin',[[-.171,.116,.131],[-.142,.183,.173],[-.075,.246,.215],
    [.022,.276,.242],[.116,.268,.237,-.008],[.2,.236,.211,-.021],
    [.268,.18,.162,-.027],[.307,.107,.105,-.028],[.323,.034,.038,-.028]],24);

  // Sweep the chin, smile and beak around the cheeks together. Rows give
  // height, width, reach, corner lift, bridge lift/depth and lip curvature.
  const rows = [
    [-.16,.11,.125,0],[-.136,.168,.223,.018],[-.102,.202,.284,.044],
    [-.068,.219,.305,.063],[-.034,.221,.298,.03,0,0,.5],[0,.223,.307,0,0,0,1],
    [0,.229,.324,0,0,.024,1],[.016,.235,.33,.032,0,.024,.35],
    [.052,.222,.307,.019,.026,.024],[.061,.216,.295,.014,.038,.023],
    [.065,.21,.282,.009,.042,.021],[.068,.2,.27,.006,.034,.016],
    [.071,.19,.259,.004,.025,.009],[.076,.179,.249,0,.034,.005],
    [.08,.162,.236,0,.041],[.084,.14,.223,0,.033],[.087,.114,.207,0,.02],
  ];
  // From the tip out to either cheek: arch, shallow dip, smile, downturn.
  function lip(x) {
    const smooth = THREE.MathUtils.smoothstep;
    return -.055 + .047*smooth(x,0,.33) - .012*smooth(x,.33,.59)
      + .034*smooth(x,.59,.83) - .024*smooth(x,.83,.99);
  }
  const steps = 64;
  function point(row,a) {
    const [y,w,reach,lift,bend=0,nose=0,curve=0] = rows[row], x = Math.sin(a), f = Math.cos(a);
    const h = y+lift*x*x+bend*f**10+curve*lip(Math.abs(x));
    return [w*x,h,.088+(reach-.088)*f+nose*f**18];
  }
  function panel(first, last, color) {
    const points = [], faces = [];
    for (let row=first;row<=last;row++) {
      for (let i=0;i<=steps;i++) {
        const p = points.length/3, q = p-steps-1;
        points.push(...point(row,Math.PI*(i/steps-.5)));
        if (i && q>0) faces.push(q-1,q,p-1,q,p,p-1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    g.setIndex(faces); g.computeVertexNormals(); k.add(g,color);
  }
  panel(0,3,'#efc78a');
  panel(3,5,'#3d211c');
  panel(5,rows.length-1,'#da9f59');
  for (const s of sides) {
    oval(k,'#643921',...point(8,s*Math.PI/16),.011,.007,.007,-s*.35);
    // Black felt outline and pupil, with a single white catchlight.
    const eye = (c,x,y,z,w,h,d) => k.geo(new THREE.SphereGeometry(1,16,10)
      .scale(w,h,d).rotateY(s*.48),c,s*x,y,z);
    eye('#16161b',.126,.139,.187,.076,.082,.036);
    eye('#ffffff',.13,.139,.194,.069,.075,.035);
    eye('#121216',.13,.137,.217,.039,.051,.019);
    eye('#ffffff',.129,.155,.235,.011,.012,.005);
    for (const [row,i,r] of [[7,8,.008],[8,10,.006],[7,11,.005]]) {
      const [x,y,z] = point(row,s*i*Math.PI/32);
      oval(k,'#935834',x-s*.002,y,z-.003,r,r,r);
    }
  }
}
function terrapinShell(k) {
  oval(k,tan,0,1.15,-.13,.31,.385,.09);
  oval(k,'#4a2e1a',0,1.15,-.165,.29,.362,.15);
  // nested diamonds, each set just proud of the dome
  for (const [x,y,w,h] of [[0,1.32,.078,.098],[0,1.145,.09,.114],[0,.965,.072,.088],
    [-.165,1.24,.065,.085],[.165,1.24,.065,.085],[-.165,1.055,.065,.085],[.165,1.055,.065,.085]]) {
    const depth = Math.sqrt(Math.max(0,1-(x/.29)**2-((y-1.15)/.362)**2));
    const z = -.165-.15*depth;
    for (const [size,color,lift] of [[1,tan,0],[.76,'#70482a',.006],[.42,tan,.012]])
      k.geo(new THREE.OctahedronGeometry(1).scale(w*size,h*size,.022),color,x,y,z-lift);
  }
}
function terrapinBelly(k) {
  waist(k);
  profile(k,'skin',[...chest,[1.53,.095,.092]],12);
  k.sphere(1,tan,0,1.13,.083,.19,.31,.11,24,16);
  for (const s of sides) for (const y of [1.0,1.12,1.23]) {
    const z = .083+.11*Math.sqrt(1-(.072/.19)**2-((y-1.13)/.31)**2);
    oval(k,tanDark,s*.072,y,z-.005,.062,.047,.012);
  }
}
// Plush mitts and feet worn over the ordinary hands and shoes. The soles keep a shoe's footprint.
function terrapinMitt(k) {
  oval(k,'skin:1.18',0,-.312,.008,.068,.09,.07);
  oval(k,'skin:1.18',0,-.293,.072,.027,.046,.03);
  k.cyl(.064,.07,.05,10,'skin:0.8',0,-.245,0);
}
function terrapinFoot(k) {
  profile(k,'shoes',[[-.09,.086,.14,.046],[-.035,.098,.142,.046],[.02,.09,.112,.022],
    [.08,.084,.09],[.112,.07,.076]],14);
  for (const x of [-.046,0,.046]) oval(k,tan,x,-.06,.176-Math.abs(x)*.3,.019,.022,.016);
}

// One sweep from hem to crown, including the recessed opening. Keep the
// face on the same joint so even a sharp head turn can't split the suit.
function foodSuit(k,preset,features) {
  const banana = preset === 'Banana';
  face(k,features);
  for (const g of k.parts) g.translate(0,1.62,.115);
  const opening = Array.from({length:21},(_,i) => {
    const t = i/20;
    return banana ? [1.41+.4*t,.248-.051*t*t,.209-.039*t*t,0,-.022*t*t]
      : [1.41+.4*t,.199-.009*t*t,.194-.009*t*t,.038];
  });
  if (banana) {
    profile(k,'top',[
      [.545,.042,.044,.155,-.202],[.618,.096,.099,.123,-.143],
      [.734,.163,.142,.087,-.075],[.881,.213,.176,.045,-.026],
      [1.07,.249,.202,.015,.008],[1.24,.256,.211,0,.01],...opening,
      [1.86,.173,.15,-.012,-.043],[1.918,.127,.116,-.019,-.084],
      [1.958,.084,.081,-.025,-.128],[1.987,.056,.06,-.03,-.157],
      [2.06,.048,.051,-.037,-.189],
    ],40,true);
    profile(k,'#553323',[[2.052,.05,.053,-.036,-.185],[2.097,.052,.054,-.04,-.206]],10);
    profile(k,'#553323',[[.52,.04,.042,.165,-.223],[.552,.049,.052,.152,-.197]],10);
  } else {
    profile(k,'top',[[.553,.033,.033,.038],[.58,.105,.098,.038],[.634,.158,.15,.038],
      [.7,.185,.18,.038],[.797,.195,.19,.038],[1.1,.199,.194,.038],...opening,
      [1.87,.158,.151,.038],[1.917,.106,.1,.038],[1.945,.036,.036,.038]],40,true);
    for (const s of sides) {
      // A single continuous roll with rounded ends on each side.
      const roll = [[.652,.09],[.665,.42],[.701,.74],[.76,.94],[.84,1],[1.23,1],
        [1.59,1],[1.708,.96],[1.769,.79],[1.816,.47],[1.832,.1]];
      profile(k,'#eeaa57',roll.map(([y,r]) => [y,.133*r,.203*r,-.005,s*.181]),24);
      for (let i=0;i<10;i++) {
        const dx = .039*Math.sin(i*2.2);
        oval(k,'#ffe7ae',s*(.181+dx),.843+.089*i,.198-1.8*dx*dx,.009,.017,.008,dx*13);
      }
    }
    const line = Array.from({length:33},(_,i) => {
      const x = .077*Math.sin(i*Math.PI/4);
      return new THREE.Vector3(x,.741+i*.021,.233-2.6*x*x);
    });
    k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line),80,.02,8),'#ffdc13');
  }
  k.geo(new THREE.TorusGeometry(.151,.023,8,40).scale(1,1.08,1),'top',0,1.61,.159);
}

function alienBody(k) {
  k.cyl(.173,.198,.057,16,'trim',0,1.435,0);
  k.cyl(.2,.202,.044,16,'trim',0,.964,0);
  oval(k,'#222141',0,1.24,.145,.088,.088,.016);
  k.geo(new THREE.TorusGeometry(.061,.008,6,24),'trim',0,1.24,.164);
  oval(k,'skin',0,1.24,.166,.029,.029,.017);
}

// light shirts take dark lettering and trim
const paleTops = ['#f4f1ea', '#ffd200', '#c4c8ce', '#c9a57b', '#8fd5cc'];
export function studentColors(look, overrides = {}) {
  return slots.map(k => new THREE.Color(overrides[k] ?? (k === 'trim'
    ? (paleTops.includes(LOOKS.top[look.top]) ? ink : ivory) : LOOKS[k][look[k]])));
}

export function studentParts(look, overrides = {}) {
  const o = { ...DEFAULT_LOOK, ...look };
  const style = key => LOOKS[key][o[key]] ?? LOOKS[key][0];
  const preset = style('preset'), suit = costumes[preset];
  const hairdo = style('hairStyle');
  const top = !suit ? style('topStyle') : preset === 'Alien' ? 'Track jacket' : 'Tee';
  const terrapin = preset === 'Testudo';
  const bottoms = suit ? 'Joggers' : style('bottomStyle');
  const footwear = suit ? 'High tops' : style('shoeStyle');
  const colors = studentColors(o,{...suit,...overrides});
  const pieces = [];
  const add = (joint, key, draw) => pieces.push({ joint, geo: piece(key, draw) });
  const food = preset === 'Hot dog' || preset === 'Banana';
  if (!food && !terrapin) add('body',top,k => torso(k,top));
  if (food) {
    add('body',preset+style('face'),k => foodSuit(k,preset,style('face')));
  } else if (preset === 'Alien') {
    add('body','Alien',alienBody);
    add('head','Alien head',alienHead);
  } else if (terrapin) {
    add('body','Diamondback belly',terrapinBelly);
    for (const side of ['L','R']) add('elbow'+side,'Diamondback mitt',terrapinMitt);
    add('bag','Diamondback shell',terrapinShell);
    add('head','Diamondback head',terrapinHead);
  } else {
    add('head',style('face'),k => face(k,style('face')));
    if (hairdo !== 'Shaved') add('head',hairdo+(overrides.tips || ''),k => hair(k,hairdo,overrides.tips));
    if (o.glasses) add('head',style('glasses'),k => eyewear(k,style('glasses')));
    if (!o.bag) add('bag','Backpack',backpack);
  }
  for (const side of ['L','R']) {
    add('arm'+side,'upper '+top,k => sleeve(k,top,false));
    add('elbow'+side,'lower '+top,k => sleeve(k,top,true));
    add('leg'+side,'thigh '+bottoms,k => leg(k,bottoms,false));
    add('knee'+side,'shin '+bottoms,k => leg(k,bottoms,true));
    if (terrapin) add('foot'+side,'Diamondback foot',terrapinFoot);
    else add('foot'+side,footwear,k => shoe(k,footwear));
  }
  return { pieces, colors, shoulderWidth: preset === 'Hot dog' ? .318 : preset === 'Banana' ? .263 : .244 };
}

// Beyond reading distance retain the hairstyle silhouette, sleeve and trouser
// lengths, shoes and bag on the same joints. Omit laces, seams and face details.
export function distantParts(look) {
  const top = LOOKS.topStyle[look.topStyle], hair = LOOKS.hairStyle[look.hairStyle];
  const tee = ['Maryland','Tee','Polo','Jersey','Striped tee'].includes(top);
  const shorts = /shorts/i.test(LOOKS.bottomStyle[look.bottomStyle]);
  const pieces = [];
  const add = (joint,key,draw) => pieces.push({joint,geo:piece('far '+key,draw)});
  add('body','body',k => {
    profile(k,'top',[[.87,.2,.14],[1.36,.237,.14],[1.45,.117,.089]],6);
    k.cyl(.077,.077,.13,5,'skin',0,1.47,0);
  });
  const cut = ['Bob','Long layers','Twists','Ponytail'].includes(hair) ? 'long'
    : ['Ball cap','Beanie'].includes(hair) ? 'hat' : ['Shaved','Afro','Curls'].includes(hair) ? hair : 'short';
  add('head',cut,k => {
    k.sphere(.15,'skin',0,0,0,1,1.06,1,7,4);
    if (cut === 'Shaved') return;
    const size = cut === 'Afro' ? .226 : cut === 'Curls' ? .19 : .166;
    k.sphere(size,cut === 'hat' ? 'top' : 'hair',0,.087,-.024,1,.78,1.06,7,4);
    if (cut === 'long') k.box(.30,.30,.13,'hair',0,-.075,-.102);
  });
  if (!look.bag) add('bag','bag',k => k.box(.3,.41,.18,'pack',0,1.17,-.21));
  for (const side of ['L','R']) {
    const c = top === 'Varsity' ? 'trim' : 'top';
    add('arm'+side,'arm'+tee+c,k => {
      k.cyl(.08,.064,tee ? .24 : .36,6,c,0,tee ? -.065 : -.125,0);
      if (tee) k.cyl(.057,.052,.15,5,'skin',0,-.246,0);
    });
    add('elbow'+side,'elbow'+tee+c,k => {
      k.cyl(.064,.046,.31,5,tee ? 'skin' : c,0,-.124,0);
      k.box(.084,.135,.096,'skin',0,-.31,0);
    });
    add('leg'+side,'leg'+shorts,k => {
      k.cyl(.106,.087,shorts ? .33 : .48,6,'bottom',0,shorts ? -.11 : -.18,0);
      if (shorts) k.cyl(.076,.063,.17,5,'skin',0,-.35,0);
    });
    add('knee'+side,'knee'+shorts,k => k.cyl(.082,.057,.45,6,shorts ? 'skin' : 'bottom',0,-.19,0));
    add('foot'+side,'foot',k => k.box(.145,.12,.272,'shoes',0,-.03,.046));
  }
  return pieces;
}

export function coloured(geo, colors) {
  const g = geo.clone(), c = g.attributes.color;
  for (let i=0;i<c.count;i++) {
    const index = -c.getX(i)-1;
    if (index < 0) continue;
    const { r, g, b } = colors[index], v = c.getY(i);
    c.setXYZ(i,r*v,g*v,b*v);
  }
  return g;
}

// One instanced batch per shared piece, with a palette per student.
export function studentBatch(geo, capacity, material) {
  const g = geo.clone();
  const stride = slots.length*3;
  const dyes = new THREE.InstancedInterleavedBuffer(new Float32Array(capacity*stride),stride);
  dyes.setUsage(THREE.DynamicDrawUsage);
  slots.forEach((_,i) => g.setAttribute('dye'+i,new THREE.InterleavedBufferAttribute(dyes,3,i*3)));
  const mesh = new THREE.InstancedMesh(g,material,capacity);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false; mesh.count = 0; mesh.receiveShadow = true;
  function set(i,matrix,colors) {
    mesh.setMatrixAt(i,matrix);
    for (let j=0;j<colors.length;j++) colors[j].toArray(dyes.array,i*stride+j*3);
  }
  function upload() {
    mesh.visible = mesh.count > 0;
    if (!mesh.visible) return;
    for (const buffer of [mesh.instanceMatrix,dyes]) {
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0,mesh.count*(buffer.itemSize || stride));
      buffer.needsUpdate = true;
    }
  }
  return { mesh, set, upload };
}
export const dyeShader = {
  vPars: slots.map((_,i) => `attribute vec3 dye${i};`).join('\n'),
  vPre: slots.map((_,i) => `if (color.r == -${i+1}.0) vCol = dye${i} * color.g;`).join('\n'),
};
