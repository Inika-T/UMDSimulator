// The title and fitting room share one transparent canvas. Keep its lighting and
// pose independent of the current semester, time of day and the player's ride.
import * as THREE from 'three';
import { makeCharacter, poseWalk, fixedStudent } from './student.js';
import { LOOKS } from './looks.js';
import { studentParts, coloured, clothingPreview, shoePreview } from './student-model.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

// One transparent canvas for the entire scrollable grid. Each tile is one
// baked mesh, and CSS owns the button positions, hit areas and text labels.
function makeGallery(lights,material) {
  const renderer = new THREE.WebGLRenderer({alpha:true});
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  const camera = new THREE.OrthographicCamera(0,1,0,-1,.1,2000);
  camera.position.z = 1000;
  const scene = new THREE.Scene();
  scene.add(...lights.map(light => light.clone()));
  const tiles = [];
  let elapsed = 0, last = 0, lastField;
  function mount(el,field,look) {
    const hair = field === 'hairStyle';
    for (const [i,button] of [...el.querySelectorAll('button')].entries()) {
      let mesh;
      if (hair) {
        const {pieces,colors} = studentParts({...look,preset:0,hairStyle:i});
        const parts = pieces.filter(p => p.joint === 'head').map(p => coloured(p.geo,colors));
        mesh = new THREE.Mesh(mergeGeometries(parts),material);
      } else if (field === 'topStyle' || field === 'bottomStyle') {
        mesh = new THREE.Mesh(clothingPreview({...look,[field]:i},field),material);
      } else if (field === 'shoeStyle') {
        mesh = new THREE.Mesh(shoePreview({...look,shoeStyle:i}),material);
      } else {
        const model = makeCharacter(material,{...look,preset:i});
        poseWalk(model,0,0,0);
        mesh = fixedStudent(model);
        mesh.material = material;
      }
      mesh.geometry.computeBoundingBox();
      const {min,max} = mesh.geometry.boundingBox;
      mesh.geometry.translate(0,-(min.y+max.y)/2,0);
      scene.add(mesh);
      const width = max.x-min.x, height = max.y-min.y, depth = max.z-min.z;
      tiles.push({button,mesh,height:hair ? Math.max(.51,height+.03) : Math.max(width,height,field === 'shoeStyle' ? depth : 0),
        tilt:field === 'shoeStyle' ? .34 : .1,
        turn:field === 'shoeStyle' ? 1.15 : -.42});
    }
    el.append(canvas);
    const resize = new ResizeObserver(() => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(Math.round(w*1.5),Math.round(h*1.5),false);
      camera.right = w; camera.bottom = -h; camera.updateProjectionMatrix();
      for (const {button,mesh,height} of tiles) {
        const size = button.offsetWidth, space = size-34;
        mesh.position.set(button.offsetLeft+size/2,-button.offsetTop-4-space/2,0);
        mesh.scale.setScalar(space / height);
      }
      draw(0,true);
    });
    resize.observe(el);
    if (field !== lastField) elapsed = 0;
    lastField = field;
    return () => {
      resize.disconnect();
      for (const {mesh} of tiles) { scene.remove(mesh); mesh.geometry.dispose(); }
      tiles.length = 0;
      canvas.remove();
    };
  }
  function draw(dt,force=false) {
    if (!tiles.length) return;
    elapsed += dt;
    if (!force && elapsed-last < 1/20) return;
    last = elapsed;
    for (const {mesh,tilt,turn} of tiles) mesh.rotation.set(tilt,elapsed*.56+turn,0,'XYZ');
    renderer.render(scene,camera);
  }
  return {mount,draw};
}

export function makePortrait(home, look) {
  const renderer = new THREE.WebGLRenderer({ alpha:true });
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  const scene = new THREE.Scene();
  const material = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.84 });
  const ch = makeCharacter(material,look);
  const key = new THREE.DirectionalLight(0xfff1df,1.88);
  key.position.set(-3,5,4);
  const rim = new THREE.DirectionalLight(0xfff4dd,2.1);
  rim.position.set(2,3,-4);
  const lights = [new THREE.HemisphereLight(0xfffaff,0xe0d6df,1.86), key, rim];
  scene.add(ch.root,...lights);
  let gallery;
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,15);
  let angle = -.3, editing = false, zoom = false, time = 0;
  const resize = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (!width || !height) return;
    // Supersample small silhouettes, including on displays with a 1x pixel ratio.
    const scale = Math.min(2,Math.max(1.5,devicePixelRatio || 1));
    renderer.setSize(Math.round(width*scale),Math.round(height*scale),false);
    frame(width/height);
  });
  function frame(aspect) {
    const tall = ['Banana','Alien','Diamondback'].includes(LOOKS.preset[ch.look.preset]);
    const h = zoom ? Math.max(tall ? .65 : .53,.44/aspect) : Math.max(tall ? 1.15 : 1.03,.52/aspect);
    camera.top = h; camera.bottom = -h;
    camera.left = -h*aspect; camera.right = h*aspect;
    const y = (zoom ? 1.46 : .93) + (tall ? .12 : 0);
    camera.position.set(0,y+.43,5);
    camera.lookAt(0,y,0);
    camera.updateProjectionMatrix();
  }
  function mount(el) {
    resize.disconnect();
    el.append(canvas);
    resize.observe(el);
    editing = el !== home;
    angle = editing ? -.18 : -.35;
    zoom = false;
  }
  mount(home);
  return {
    attach(el) { mount(el || home); },
    dress(look) { ch.applyLook(look); frame(canvas.width/canvas.height); },
    tiles(el,field,look) {
      gallery ??= makeGallery(lights,material);
      return gallery.mount(el,field,look);
    },
    rotate(delta) { angle += delta; },
    zoom(value) { zoom = value; frame(canvas.width/canvas.height); },
    update(dt) {
      time += dt;
      if (!editing) angle += dt*.58;
      poseWalk(ch,0,0,time);
      ch.root.rotation.y = angle;
      renderer.render(scene,camera);
      gallery?.draw(dt);
    },
  };
}
