// The 3D phone: a dark metal body with the Flare logo on its screen, and nothing else.
// motion.js decides where it is: x and y run from -1 to 1 across the stage, s is its height as a share of the stage.
import * as THREE from 'three';

export const pose = { x: 0, y: 0, s: .75, yaw: 0, pitch: .06, roll: .06 };  // set by scrolling
export const intro = { y: 0, yaw: 0 };                                      // set by the opening
const W = 1, H = 2.12, D = 0.1, R = 0.16;

function rounded(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

function slab(w, h, r, d, bevel, material) {
  const g = new THREE.ExtrudeGeometry(rounded(w - bevel * 2, h - bevel * 2, r - bevel), {
    depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 28,
  });
  g.translate(0, 0, -(d - bevel * 2) / 2);
  return new THREE.Mesh(g, material);
}

// A small light studio for the metal and glass to reflect: red strips and one pale edge light.
function studio(renderer) {
  const s = new THREE.Scene();
  const strip = (color, power, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  strip('#ff2230', 9, 2.4, 9, -6, 0, 1.5);
  strip('#ff4a40', 5, 1.2, 8, 6, 1, -2);
  strip('#ffe9e4', 5, .7, 8, 5, 1, 3.5);
  strip('#ffd8d2', 2.5, 6, 1, 0, 6, 1);
  strip('#7a0a12', 3, 9, 3, 0, -6, 0);
  const p = new THREE.PMREMGenerator(renderer), env = p.fromScene(s, .025).texture;
  p.dispose();
  return env;
}

function start(logo, box, grab, still) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  let ratio = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  const camera = new THREE.PerspectiveCamera(26, 1, .1, 50);

  const metal = new THREE.MeshPhysicalMaterial({ color: '#a5777a', metalness: 1, roughness: .3, clearcoat: .4 });
  const back = new THREE.MeshPhysicalMaterial({ color: '#120608', metalness: .5, roughness: .42, clearcoat: 1, clearcoatRoughness: .2 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#000', metalness: 0, roughness: .45, specularIntensity: .25, envMapIntensity: .22 });

  const phone = new THREE.Group();
  phone.add(slab(W, H, R, D, .022, metal));
  const front = new THREE.Mesh(new THREE.ShapeGeometry(rounded(W - .035, H - .035, R - .017), 28), glass);
  front.position.z = D / 2 + .001;
  const rear = new THREE.Mesh(new THREE.ShapeGeometry(rounded(W - .035, H - .035, R - .017), 28), back);
  rear.rotation.y = Math.PI; rear.position.z = -D / 2 - .001;
  phone.add(front, rear);

  // The logo, lit from inside the screen so it stays its true red.
  const tex = new THREE.Texture(logo);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.needsUpdate = true;
  const lw = .46, mark = new THREE.Mesh(new THREE.PlaneGeometry(lw, lw * logo.naturalHeight / logo.naturalWidth),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  mark.position.z = D / 2 + .003;
  phone.add(mark);

  // Side buttons, and the camera block you find when you turn it round.
  const key = (h, y) => { const k = slab(.03, h, .014, .04, .006, metal); k.position.set(W / 2 + .003, y, 0); phone.add(k); };
  key(.2, .32); key(.34, .68);
  const bump = slab(.4, .4, .11, .045, .012, back); bump.position.set(.24, .8, -D / 2 - .015); phone.add(bump);
  for (const [x, y] of [[.15, .89], [.33, .89], [.15, .71]]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .03, 40), metal);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .034, 40), glass);
    for (const m of [ring, lens]) { m.rotation.x = Math.PI / 2; m.position.set(x, y, -D / 2 - .045); phone.add(m); }
  }
  scene.add(phone);

  // Two beacons that swell slowly in turn. Slow on purpose: no flashing.
  const left = new THREE.PointLight('#ff2a35', 0, 12), right = new THREE.PointLight('#ff2a35', 0, 12);
  left.position.set(-2.2, .4, 1.6); right.position.set(2.2, -.2, 1.4);
  scene.add(left, right);

  // Dragging adds a spin on top of the pose, which then eases back.
  const spin = { yaw: 0, pitch: 0, v: 0 };  // v is in radians a second
  let drag = null, home = 0, shown = true, slow = 0, frames = 0, halfW = 1, halfH = 1;
  grab.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, t: e.timeStamp }; spin.v = 0; grab.setPointerCapture(e.pointerId); });
  grab.addEventListener('pointermove', e => {
    if (!drag) return;
    const turn = (e.clientX - drag.x) * .008, dt = Math.max(e.timeStamp - drag.t, 1) / 1000;
    spin.yaw += turn;
    spin.v += (Math.max(-9, Math.min(9, turn / dt)) - spin.v) * .5;
    // On touch, up and down belongs to scrolling, so it doesn't tilt the phone.
    if (e.pointerType !== 'touch') spin.pitch = Math.max(-.6, Math.min(.6, spin.pitch + (e.clientY - drag.y) * .004));
    drag = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    if (still) draw(0);
  });
  const drop = e => {
    if (!drag) return;
    if (e.type === 'pointercancel' || e.timeStamp - drag.t > 80) spin.v = 0;  // held still, or became a scroll: no flick
    drag = null;
    // Come to rest facing the way it was heading, never more than about half a turn away.
    home = Math.round((spin.yaw + spin.v * .2) / (Math.PI * 2)) * Math.PI * 2;
  };
  grab.addEventListener('pointerup', drop);
  grab.addEventListener('pointercancel', drop);

  // If the device can't keep up, draw fewer pixels rather than fewer frames.
  function pace(dt) {
    if (dt <= 0 || dt >= .1 || ratio <= 1) return;
    frames++; if (dt > .022) slow++;
    if (frames < 60) return;
    if (slow > 30) { ratio = Math.max(1, ratio - .5); renderer.setPixelRatio(ratio); }
    frames = slow = 0;
  }

  function draw(t, dt = 0) {
    if (!drag && !still) {
      // A critically damped spring, solved exactly so every refresh rate gets the same motion.
      const k = 4, off = spin.yaw - home, c = spin.v + k * off, fade = Math.exp(-k * dt);
      spin.yaw = home + (off + c * dt) * fade;
      spin.v = (spin.v - k * c * dt) * fade;
      spin.pitch *= fade;
    }
    const beat = still ? .5 : (Math.sin(t * 1.5) + 1) / 2;
    left.intensity = 3 + 16 * beat; right.intensity = 3 + 16 * (1 - beat);
    const scale = pose.s * halfH * 2 / H;
    phone.scale.setScalar(scale);
    phone.position.set(pose.x * halfW, (pose.y + intro.y) * halfH + (still ? 0 : Math.sin(t * .9) * .02), 0);
    phone.rotation.set(pose.pitch + spin.pitch, pose.yaw + intro.yaw + spin.yaw + (still ? 0 : Math.sin(t * .55) * .05), pose.roll);
    phone.visible = Math.abs(pose.y + intro.y) < 1 + pose.s * 1.3;
    if (phone.visible || shown) renderer.render(scene, camera);  // one last frame clears it, then rest
    if (phone.visible) pace(dt);
    shown = phone.visible;
  }

  function resize() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.position.z = 6.5; camera.updateProjectionMatrix();
    shown = true;
    halfH = 6.5 * Math.tan(13 * Math.PI / 180); halfW = halfH * camera.aspect;
    draw(0);
  }
  box.append(renderer.domElement);
  new ResizeObserver(resize).observe(box);
  resize();
  return draw;
}

// Resolves to a draw(seconds) function, or null where 3D isn't available.
export function createPhone(box, grab, still) {
  return new Promise(done => {
    const logo = new Image();
    logo.onload = () => { try { done(start(logo, box, grab, still)); } catch (e) { console.warn('3D is not available, showing the flat phone.', e); done(null); } };
    logo.onerror = () => done(null);
    logo.src = 'assets/logo.png';
  });
}
