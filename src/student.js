import * as THREE from 'three';
import { litMaterial } from './gfx.js';
import { DEFAULT_LOOK } from './looks.js';
import { coloured, studentParts } from './student-model.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

const HIP = .90, THIGH = .41, SHIN = .40, ANKLE = .09, SHOULDER = 1.38;
const sides = [-1, 1];
const UP = new THREE.Vector3(0, 1, 0);
const clamp = (x, limit = 1) => Math.min(limit, Math.max(0, x));
const material = litMaterial({ vertexColors: true, albedo: 'vCol', noSnow: true });

export function studentRig() {
  function joint(parent, x, y) {
    const g = new THREE.Group();
    parent.add(g); g.position.set(x, y, 0);
    return g;
  }
  const root = new THREE.Group(), body = joint(root, 0, 0);
  const ch = { root, body, head: joint(body, 0, 1.62), bag: joint(body, 0, 0), limbs: [] };
  for (const s of sides) {
    const id = s < 0 ? 'L' : 'R';
    const leg = ch['leg'+id] = joint(body, s*.1, HIP);
    const knee = ch['knee'+id] = joint(leg, 0, -THIGH);
    const foot = ch['foot'+id] = joint(knee, 0, -SHIN);
    const arm = ch['arm'+id] = joint(body, s*.244, SHOULDER);
    const elbow = ch['elbow'+id] = joint(arm, 0, -.30);
    ch.limbs.push({ s, leg, knee, foot, arm, elbow });
  }
  return ch;
}

export function makeCharacter(mat = material, initial = DEFAULT_LOOK, overrides) {
  const ch = studentRig(), meshes = [];
  ch.root.name = 'player';
  ch.dispose = () => {
    for (const mesh of meshes) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    meshes.length = 0;
  };
  ch.applyLook = (look, overrides) => {
    const { pieces, colors, shoulderWidth } = studentParts(look, overrides);
    ch.dispose();
    ch.look = { ...DEFAULT_LOOK, ...look };
    ch.shoulderWidth = shoulderWidth;
    for (const {arm,s} of ch.limbs) arm.position.x = s*shoulderWidth;
    for (const { joint, geo } of pieces) {
      const mesh = new THREE.Mesh(coloured(geo, colors), mat);
      mesh.castShadow = mesh.receiveShadow = true;
      ch[joint].add(mesh); meshes.push(mesh);
    }
  };
  ch.applyLook(initial, overrides);
  return ch;
}

// Bake a fixed pose for seated students and other stationary characters. This
// lets interiors draw a whole person in one call and skip per-joint updates.
export function fixedStudent(ch) {
  const parts = [];
  ch.root.updateMatrixWorld();
  ch.root.traverseVisible(o => {
    if (o.isMesh) parts.push(o.geometry.applyMatrix4(o.matrixWorld));
  });
  const mesh = new THREE.Mesh(mergeGeometries(parts),material);
  ch.dispose();
  return mesh;
}

// Reset all joint axes between activities, including the board's sideways stance.
export function resetPose(ch) {
  ch.body.position.set(0,0,0); ch.body.rotation.set(0,0,0);
  ch.head.rotation.set(0,0,0); ch.bag.visible = true;
  for (const { s, leg, knee, foot, arm, elbow } of ch.limbs) {
    arm.position.x = s*(ch.shoulderWidth ?? .244);
    leg.rotation.set(0,0,0); knee.rotation.x = 0; foot.rotation.set(0,0,0);
    arm.rotation.set(.08,0,s*.09); elbow.rotation.x = -.2;
  }
}

// Two-link inverse kinematics. The ankle tracks the pavement, deck or pedal
// without stretching the leg. The shoe stays level as the knee bends, as far as
// the ankle can `flex`: past that the heel or the toes lift with the shin, so
// the leg never comes out of the shoe's collar.
const FLEX = .21, HEEL = .095, TOES = .191; // the sole, behind and in front of the ankle
function plant({ leg, knee, foot }, down, forward, tilt, pitch = 0, flex = Infinity) {
  let turn = pitch, angle, bend;
  for (let i = 0; i < 4; i++) {
    const y = down + ANKLE - ANKLE*Math.cos(turn-pitch) - (turn > pitch ? TOES : HEEL)*Math.abs(Math.sin(turn-pitch));
    const cos = (y*y + forward*forward - THIGH*THIGH - SHIN*SHIN) / (2*THIGH*SHIN);
    bend = Math.acos(Math.max(-1, Math.min(1, cos)));
    angle = -Math.atan2(forward,y) - Math.atan2(SHIN*Math.sin(bend),THIGH+SHIN*Math.cos(bend));
    const shin = angle + bend, want = Math.max(shin-flex, Math.min(shin+flex, pitch));
    if (Math.abs(want-turn) < .01) break;
    turn = want;
  }
  leg.rotation.x = angle - tilt;
  knee.rotation.x = bend;
  foot.rotation.x = turn - angle - bend;
}
// The same two links aimed in any direction: the ankle goes to `ankle` and the
// knee bulges toward `pole` (both in the body's space). `blend` eases in from
// the pose the leg already has. The toes turn to follow the knee and the shoe
// leans part of the way with the shin, as a flexed ankle does.
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _m = new THREE.Matrix4();
const _q = new THREE.Quaternion(), _shoe = new THREE.Quaternion(), _flat = new THREE.Quaternion();
function aim({ leg, knee, foot }, ankle, pole, blend) {
  _shoe.copy(leg.quaternion).multiply(knee.quaternion).multiply(foot.quaternion);
  const to = _a.copy(ankle).sub(leg.position);
  const reach = Math.min(THIGH+SHIN-.001, to.length());
  const bend = Math.acos(Math.max(-1, Math.min(1, (reach*reach-THIGH*THIGH-SHIN*SHIN)/(2*THIGH*SHIN))));
  to.normalize();
  const out = _b.copy(pole).addScaledVector(to, -pole.dot(to)).normalize();
  const lead = Math.atan2(SHIN*Math.sin(bend), THIGH+SHIN*Math.cos(bend));
  const up = to.multiplyScalar(-Math.cos(lead)).addScaledVector(out, -Math.sin(lead)); // opposite the thigh
  const front = out.addScaledVector(up, -out.dot(up)).normalize();
  _m.makeBasis(_c.crossVectors(up, front), up, front);
  leg.quaternion.slerp(_q.setFromRotationMatrix(_m), blend);
  knee.rotation.x += (bend-knee.rotation.x)*blend;
  const shin = _q.copy(leg.quaternion).multiply(knee.quaternion);
  _shoe.slerp(_flat.setFromAxisAngle(UP, Math.atan2(pole.x, pole.z)).slerp(shin, .65), blend);
  foot.quaternion.copy(shin).invert().multiply(_shoe);
}
function hips(ch, y, z, tilt) {
  ch.body.rotation.x = tilt;
  ch.body.position.set(0, y-HIP*Math.cos(tilt), z-HIP*Math.sin(tilt));
  ch.head.rotation.x = -tilt*.8;
}

export function poseWalk(ch, phase, speed, time) {
  resetPose(ch);
  const amount = clamp(speed/1.35), run = clamp((speed-3)/2);
  // Reference: Three.js Soldier.glb Walk / Run. This rig has one rigid trunk,
  // so keep its twist small and do the counter-swing at the shoulders.
  const wave = Math.sin(phase), step = Math.cos(phase), stride = (.303+.131*run)*amount;
  const lean = (.026+.096*run)*amount;
  const walkY = HIP - (.017+.045*wave*wave)*amount;
  // In a run the support knee compresses at mid-stance; both feet leave
  // the pavement briefly as the legs pass through full extension.
  const y = walkY + (.824+.052*wave*wave-walkY)*run;
  hips(ch,y,0,lean);
  ch.body.rotation.y = -(.032+.016*run)*wave*amount;
  ch.body.rotation.z = .007*step*amount + .009*Math.sin(time*1.8)*(1-amount);
  ch.head.rotation.y = -ch.body.rotation.y*.8 + (1-amount)*.085*Math.sin(time*1.3);
  ch.head.rotation.z = -ch.body.rotation.z;
  ch.head.rotation.x += .018*Math.sin(2.4*time);
  for (const limb of ch.limbs) {
    const { s, arm, elbow } = limb;
    const swing = Math.max(0,s*step);
    const lift = swing*swing*(.094+run*(.174-.122*s*wave))*amount;
    const reach = s*wave*stride - .145*run*swing*swing;
    plant(limb,y-ANKLE-lift,reach,lean,swing*(.26+.46*run)*amount,FLEX);
    arm.rotation.x = .1 + s*wave*(.33+.26*run)*amount + run*.26 + .028*(1-amount)*Math.sin(time*1.8);
    arm.rotation.z = s*(.09+.04*run+.016*(1-amount)*Math.sin(time*2.4));
    elbow.rotation.x = -.22-run*.9-.13*amount*(1+s*wave);
  }
}
// On the grass, leaning back on both hands: one leg out straight, the other knee up with its heel on the ground. Each
// shoe stays square to its shin, so the toes tip up and the leg never comes out of the collar.
export function poseSit(ch) {
  const tilt = -.15, y = .12, [left, right] = ch.limbs;
  hips(ch,y,0,tilt);
  left.leg.rotation.x = -1.53-tilt; left.knee.rotation.x = 0;
  plant(right,y-.126,.42,tilt); // .126: how high the ankle is over the back edge of the heel, tipped up this far
  for (const { arm, foot } of ch.limbs) { foot.rotation.x = 0; arm.rotation.x = .49-tilt; }
}
// On a chair, with the whole student lowered by `drop` metres: the knees bend until both soles are flat on the floor.
export function poseChair(ch, drop) {
  for (const { leg, knee, elbow } of ch.limbs) {
    knee.rotation.x = Math.acos((HIP-drop-ANKLE-SHIN)/THIGH); leg.rotation.x = -knee.rotation.x;
    elbow.rotation.x = -1.28;
  }
}
export function poseJump(ch, vertical) {
  resetPose(ch);
  const rising = clamp(.5+vertical*.08);
  hips(ch,.91,0,.12);
  for (const { s, leg, knee, foot, arm, elbow } of ch.limbs) {
    leg.rotation.x = -.35 - rising*(s > 0 ? .77 : -.4);
    knee.rotation.x = .62 + rising*.47;
    foot.rotation.x = -.16;
    arm.rotation.set(-.48+s*.46*rising,0,s*(.58+.45*(1-rising)));
    elbow.rotation.x = -.42;
  }
}

// Keep hands on the grips even when accelerating out of the saddle.
function grips(ch,y,z,tilt,barY,barZ) {
  const down = y+(SHOULDER-HIP)*Math.cos(tilt)-barY;
  const reach = barZ-z-(SHOULDER-HIP)*Math.sin(tilt);
  const bend = Math.acos(clamp(Math.hypot(down,reach)/.60));
  for (const {s,arm,elbow} of ch.limbs) {
    arm.position.x = s*.244;
    arm.rotation.set(bend-Math.atan2(reach,down)-tilt,0,0);
    elbow.rotation.x = -2*bend;
  }
}
function wheels(ride,moved,radius) {
  for (const wheel of ride.wheels) wheel.rotation.x += moved/radius;
}
export function poseBike(ch,bike,phase,push,heat,moved) {
  resetPose(ch);
  const tilt = .34+.14*heat+.09*push, y = .966+.063*push, z = -.154;
  hips(ch,y,z,tilt); grips(ch,y,z,tilt,1.09,.37);
  bike.cranks.rotation.x = phase;
  for (const limb of ch.limbs) {
    const pedalY = .32-limb.s*.135*Math.sin(phase), pedalZ = -.045+limb.s*.135*Math.cos(phase);
    plant(limb,y-pedalY-.104,pedalZ-z-.048,tilt);
    limb.leg.rotation.z = limb.s*.046;
  }
  wheels(bike,moved,.34);
}
export function poseScooter(ch,ride,speed,time,moved) {
  resetPose(ch);
  const drive = clamp(speed/11), tilt = .13+.17*drive;
  const y = 1.025-.055*drive+.009*drive*Math.sin(time*9), z = -.059;
  hips(ch,y,z,tilt); grips(ch,y,z,tilt,1.21,.425);
  for (const limb of ch.limbs) {
    plant(limb,y-.163-ANKLE,-limb.s*.134,tilt);
    limb.leg.rotation.z = -limb.s*.088;
    limb.foot.rotation.y = limb.s*.1;
  }
  wheels(ride,moved,.13);
}
// Turns around the long axis, turns around vertical, and whether the rider
// spins with the deck. The deck is symmetric, so half turns land cleanly.
export const TRICKS = [
  {name:'Kickflip',flip:1,spin:0},
  {name:'Heelflip',flip:-1,spin:0},
  {name:'360 shuvit',flip:0,spin:1},
  {name:'Varial kickflip',flip:1,spin:-.5},
  {name:'Tre flip',flip:1,spin:-1},
  {name:'Frontside 360',flip:0,spin:1,turn:true},
];
// Only the middle of a kick repeats. At both ends of the loop the free
// foot is swinging forward alongside the deck, with the rider facing ahead.
const STEP_IN = .14, STEP_OUT = .82, CYCLE = STEP_OUT - STEP_IN;
export function advanceKick(phase, dt, pushing) {
  if (!phase && !pushing) return 0;
  const step = dt / .72;
  if (!pushing) return phase + step >= 1 ? 0 : phase + step;
  // Pressing R again while turning back reverses the turn from the current pose.
  if (phase > STEP_OUT) return Math.max(STEP_OUT, phase - step);
  const next = phase + step * CYCLE;
  return next >= STEP_OUT ? next - CYCLE : next;
}

// A remote player's two samples may straddle the swing or the end of a turn.
export function interpolateKick(a, b, t) {
  if (a === b) return a;
  if (b === 0) return a + (1 - a) * t;
  if (a - b < CYCLE / 2) return a + (b - a) * t;
  const u = a + (b + CYCLE - a) * t;
  return u >= STEP_OUT ? u - CYCLE : u;
}

// Rows: phase, ankle x / y / z (root space), toes down, toe heading, knee bend.
const swing = [.225,.235,-.04, .08,.04,.47];
const lift = [.59, .21,.355,-.36, .72,.08,.68];
const plantHeel = [.205, .23,.0965,.12, -.12,.05,.98];
const KICK = [
  [0,   .02,.21,-.228,  0,  1.29,0],
  [.08, .17,.28,-.16,   .09, .5,.23],
  [STEP_IN, ...swing],
  // Compress the drive from .20–.60 to .20–.40. The lifted leg takes
  // the remaining time to swing forward, keeping the same push cadence.
  plantHeel,
  [.28, .23,.09,-.1,    0,   0,1],
  [.345,.22,.13,-.34,   .5,  0,1],
  [.4,  .21,.21,-.45,   .95, .05,1],
  lift,
  [STEP_OUT, ...swing],
  [.85, .22,.22,-.005,  .04, .16,.4],
  [.91, .16,.28,-.17,   .04, .65,.21],
  [1,   .02,.21,-.228,  0,  1.29,0],
];
// Smooth through the rows without overshooting them (monotone cubic Hermite),
// so a planted foot never dips into the pavement between keys.
function kickAt(u) {
  const i = Math.max(1, KICK.findIndex(r => r[0] >= u)), a = KICK[i-1], b = KICK[i];
  const span = b[0]-a[0], t = (u-a[0])/span, t2 = t*t, t3 = t2*t;
  const slope = (j,n) => {
    if (j <= 0 || j >= KICK.length-1) return 0;
    const row = KICK[j], wrap = row[0] === STEP_IN || row[0] === STEP_OUT;
    // Match the velocity as well as the position across repeated swings.
    const before = wrap ? (row[n]-lift[n])/(STEP_OUT-lift[0]) : (row[n]-KICK[j-1][n])/(row[0]-KICK[j-1][0]);
    const after = wrap ? (plantHeel[n]-row[n])/(plantHeel[0]-STEP_IN) : (KICK[j+1][n]-row[n])/(KICK[j+1][0]-row[0]);
    return before*after > 0 ? 2*before*after/(before+after) : 0;
  };
  return a.map((v,n) => (2*t3-3*t2+1)*v + (t3-2*t2+t)*span*slope(i-1,n) + (3*t2-2*t3)*b[n] + (t3-t2)*span*slope(i,n));
}
const smooth = x => { const t = clamp(x); return t*t*(3-2*t); };
const _lean = new THREE.Quaternion(), _turn = new THREE.Quaternion(), _toe = new THREE.Quaternion();
const AHEAD = new THREE.Vector3(1, 0, 0);
// Standing on the deck, and pushing: `kick` is the stroke's phase, 0 while coasting.
function ride(ch,kick,heat,time) {
  const u = clamp(kick);
  const w = smooth(u/STEP_IN)*smooth((1-u)/(1-STEP_OUT));
  const [, x,y,z,toes,heading,sink] = kickAt(u);
  const yaw = 1.09*(1-w), hip = .974-.052*heat-.17*sink, lean = .2*sink;
  const body = ch.body;
  body.quaternion.setFromAxisAngle(AHEAD, lean).multiply(_turn.setFromAxisAngle(UP, yaw));
  body.position.set(0,HIP,0).applyQuaternion(body.quaternion).negate();
  body.position.y += hip; body.position.z += .05*w; body.position.x += .05*w;
  ch.head.rotation.set(-.7*lean,-.86*yaw,0);
  const into = _turn.copy(body.quaternion).invert();
  const stride = (z+.228)*w;
  // Pivot on the heel or toe when pitched, keeping the entire sole above ground.
  const sole = ANKLE*Math.cos(toes) + (toes < 0 ? -.095 : .191)*Math.sin(toes);
  for (const limb of ch.limbs) {
    const {s,leg,knee,arm,foot} = limb, back = s > 0;
    const ankle = back ? new THREE.Vector3(x,Math.max(y,sole),z) : new THREE.Vector3(0,.21,.171);
    ankle.sub(body.position).applyQuaternion(into);
    aim(limb, ankle, new THREE.Vector3(.08,0,1).applyQuaternion(into), 1);
    // the sole goes where the step puts it, whatever the leg is doing
    _toe.setFromAxisAngle(UP, back ? heading : .82-.74*w).multiply(_lean.setFromAxisAngle(AHEAD, back ? toes : 0));
    foot.quaternion.copy(body.quaternion).multiply(leg.quaternion).multiply(knee.quaternion).invert().multiply(_toe);
    // arms swing against the pushing leg
    arm.rotation.set(.13+s*stride*.9,0,s*(.46+.208*heat-.2*w+.1*Math.sin(time*2+s)*(1-w)));
  }
}
export function poseSkate(ch,kick,heat,ground,time,board,trick=0,progress=0) {
  resetPose(ch);
  const move = !ground && TRICKS[trick-1];
  const t = move ? clamp(progress) : 0;
  const pop = Math.sin(Math.PI*t), turn = t*t*(3-2*t)*Math.PI*2;
  const spin = move ? move.spin*turn : 0;
  if (board) {
    board.rotation.set(-.19*Math.sin(2*Math.PI*t),spin,move ? move.flip*turn : 0,'YXZ');
    board.position.y = .1 + pop*.062;
  }
  if (ground) return ride(ch,kick,heat,time);
  const tuck = .08+.09*pop, yaw = 1.09, y = .974-tuck;
  ch.body.rotation.y = yaw + (move?.turn ? spin : 0); ch.body.position.y = y-HIP;
  ch.head.rotation.y = -.86*yaw;
  for (const limb of ch.limbs) {
    const {s,leg,arm,foot} = limb, back = s > 0;
    const z = back ? -.228 : .171;
    const deck = .12 + pop*(back ? .194 : .249);
    plant(limb,y-deck-ANKLE,z+s*.1*Math.sin(yaw),0);
    leg.rotation.order = 'YXZ'; leg.rotation.y = -yaw;
    leg.rotation.z = (back ? 0 : .044) + s*.14*pop;
    foot.rotation.y = back ? 1.29 : .82;
    arm.rotation.set(.13+s*.41*pop,0,s*(.46+tuck*4+.1*Math.sin(time*2+s)));
    // Airborne, open the knees toward the rider's front and each end of the
    // board: bent along the line of travel they can't be seen from behind.
    const ankle = new THREE.Vector3(0, deck+ANKLE-(y-HIP), z).applyAxisAngle(UP, -yaw);
    aim(limb, ankle, new THREE.Vector3(back ? .6 : .05, 0, 1), clamp((move ? pop : 1)*2.5));
  }
}
export function poseFlight(ch,time,speed,boost,vertical) {
  resetPose(ch); ch.bag.visible = false;
  const tilt = Math.min(.92,.1+speed*.035+boost*.58);
  hips(ch,.96+.024*Math.sin(time*4),0,tilt);
  for (const { s, leg, knee, foot, arm, elbow } of ch.limbs) {
    const drift = s*.13*Math.sin(time*3.2);
    leg.rotation.set(-.23+drift-s*.12,0,s*.11);
    knee.rotation.x = .55+drift+.14*s+.16*clamp(vertical/8);
    foot.rotation.x = .22;
    arm.rotation.set(.24+.21*boost,0,s*(.54+drift+.25*boost));
    elbow.rotation.x = -.82+.47*boost;
  }
}

// Sit up, tuck the feet under the hips, then push upright. The centre rises
// slowly at first to give the knees time to bend. Shared by all knockdowns.
const recoveryHeight = k => .24 + .71*k*k*(3-2*k);
export function recover(q,lying,upright,k) {
  q.slerpQuaternions(lying,upright,1-(1-k)**2);
  return recoveryHeight(k);
}

// Physics owns the body's orientation and centre of mass. This only moves
// the articulated joints, including on remote players.
export function poseFall(ch,phase,time,rise=0) {
  const fly = phase === 'fly', spread = 1-clamp(rise), t = time*12;
  const brace = Math.sin(Math.PI*rise);
  ch.bag.visible = true;
  ch.head.rotation.set(fly ? .24*Math.sin(t) : .17*spread+.3*brace,0,fly ? .14*Math.cos(t) : 0);
  for (const limb of ch.limbs) {
    const { s, leg, knee, foot, arm, elbow } = limb;
    const wave = Math.sin(t+s*1.7);
    leg.rotation.set(0,0,s*.27*spread);
    foot.rotation.set(0,0,s*.15*spread);
    if (fly) {
      leg.rotation.x = -.58+.84*wave;
      knee.rotation.x = .83+.56*Math.cos(t+s);
      foot.rotation.x = .28;
    } else {
      const tilt = -Math.PI/2*spread*spread;
      const hip = recoveryHeight(rise)-.05*Math.cos(tilt);
      plant(limb,hip-ANKLE,.786*spread,tilt,tilt);
    }
    arm.rotation.set(fly ? -.56+Math.cos(t*1.23+s) : -.12*spread-.6*brace,0,s*(.09+spread*(fly ? 1+.56*wave : 1.13)));
    elbow.rotation.x = fly ? -.78+.65*Math.cos(t*.85+s) : -.21-.41*brace;
  }
}
