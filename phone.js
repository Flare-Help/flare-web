// The 3D phone. CSS keeps it in place (position: sticky), so it can't lag behind the page.
// Scrolling only turns it: one full turn per step, and the screen changes while its back is to you.
const story = document.querySelector('.story');
const stage = document.querySelector('.stage');
const flat = stage.querySelector('img');
const steps = [...document.querySelectorAll('.steps li > div')];
const SCREENS = ['home', 'countdown', 'scanning', 'pin'].map(n => `assets/screens/${n}.webp`);
const TURN = Math.PI * 2, REST = -.38;

// How far through the story we are: 0 is the opening, 1 to 3 are the steps.
// Positions are measured when the layout changes, never while scrolling.
let marks = [0, 1, 2, 3];
function measure() {
  const side = getComputedStyle(story).gridTemplateColumns.split(' ').length > 1;
  const h = stage.offsetHeight;
  marks = [0, ...steps.map(el => {
    const r = el.getBoundingClientRect(), top = r.top + scrollY;
    return side ? top + r.height / 2 - h / 2 : top - h;
  })];
}
function progress() {
  const y = scrollY;
  for (let i = 1; i < marks.length; i++) {
    if (y < marks[i]) return i - 1 + Math.max(0, (y - marks[i - 1]) / (marks[i] - marks[i - 1]));
  }
  return marks.length - 1;
}

// Without 3D, or with reduced motion, a still picture of the phone shows the same screens.
let live = false;
function still() {
  const src = SCREENS[Math.round(progress())];
  if (!live && flat.getAttribute('src') !== src) flat.src = src;
}
measure();
new ResizeObserver(() => { measure(); still(); }).observe(story);
addEventListener('scroll', still, { passive: true });

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  start().catch(e => console.warn('3D is not available, showing the flat phone.', e));
}

async function start() {
  const THREE = await import('three');
  const W = 1, H = 2.12, D = .1, R = .16;
  const picture = src => new THREE.TextureLoader().loadAsync(src);
  const [logo, ...screens] = await Promise.all(['assets/logo.png', ...SCREENS].map(picture));

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const canvas = renderer.domElement;
  let ratio = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, .1, 50);
  scene.environment = studio();

  // Red strips and one pale light for the metal edge to reflect. Baked once, so there are no live lights.
  function studio() {
    const s = new THREE.Scene();
    for (const [color, power, w, h, x, y, z] of [
      ['#ff2230', 9, 2.4, 9, -6, 0, 1.5], ['#ff4a40', 6, 1.6, 8, 6, 1, -2],
      ['#ffe9e4', 6, .8, 8, 5, 1, 3.5], ['#ffd8d2', 2.5, 6, 1, 0, 6, 1], ['#ff2230', 4, 5, 5, 0, 0, -7],
    ]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
    }
    const p = new THREE.PMREMGenerator(renderer), env = p.fromScene(s, .03).texture;
    p.dispose();
    return env;
  }
  function rounded(w, h, r) {
    const s = new THREE.Shape(), x = w / 2, y = h / 2, q = Math.PI / 2;
    s.moveTo(-x + r, -y);
    s.absarc(x - r, -y + r, r, -q, 0); s.absarc(x - r, y - r, r, 0, q);
    s.absarc(-x + r, y - r, r, q, q * 2); s.absarc(-x + r, -y + r, r, q * 2, q * 3);
    return s;
  }
  function slab(w, h, r, d, bevel, material) {
    const g = new THREE.ExtrudeGeometry(rounded(w - bevel * 2, h - bevel * 2, r - bevel), {
      depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 16 });
    g.translate(0, 0, -(d - bevel * 2) / 2);
    return new THREE.Mesh(g, material);
  }
  function face(w, h, r, material) {
    const g = new THREE.ShapeGeometry(rounded(w, h, r), 16), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
    return new THREE.Mesh(g, material);
  }

  const metal = new THREE.MeshStandardMaterial({ color: '#a5777a', metalness: 1, roughness: .3 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2a0f13', metalness: .6, roughness: .38 });
  const lens = new THREE.MeshStandardMaterial({ color: '#000', metalness: .2, roughness: .2 });
  for (const t of [logo, ...screens]) {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    renderer.initTexture(t);  // upload now, not in the middle of a scroll
  }

  const phone = new THREE.Group();
  phone.add(slab(W, H, R, D, .022, metal));
  const bezel = face(W - .035, H - .035, R - .017, new THREE.MeshBasicMaterial({ color: '#000' }));
  bezel.position.z = D / 2 + .001;
  const display = face(W - .085, H - .085, R - .042, new THREE.MeshBasicMaterial({ map: screens[0], toneMapped: false }));
  display.position.z = D / 2 + .003;
  const rear = face(W - .035, H - .035, R - .017, dark);
  rear.rotation.y = Math.PI; rear.position.z = -D / 2 - .001;
  const lw = .3, mark = new THREE.Mesh(new THREE.PlaneGeometry(lw, lw * logo.image.height / logo.image.width),
    new THREE.MeshBasicMaterial({ map: logo, transparent: true, toneMapped: false }));
  mark.rotation.y = Math.PI; mark.position.set(0, -.1, -D / 2 - .004);
  phone.add(bezel, display, rear, mark);
  const key = (h, y) => { const k = slab(.03, h, .014, .04, .006, metal); k.position.set(W / 2 + .003, y, 0); phone.add(k); };
  key(.2, .32); key(.34, .68);
  const bump = slab(.4, .4, .11, .045, .012, dark); bump.position.set(.24, .8, -D / 2 - .015); phone.add(bump);
  for (const [x, y] of [[.15, .89], [.33, .89], [.15, .71]]) {
    for (const [r, d, m] of [[.075, .03, metal], [.06, .034, lens]]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d, 28), m);
      c.rotation.x = Math.PI / 2; c.position.set(x, y, -D / 2 - .045); phone.add(c);
    }
  }
  scene.add(phone);

  // Turning. The phone chases the scroll position on a spring that never overshoots, and is the same at 60 and 120 Hz.
  const wrap = a => a - TURN * Math.round(a / TURN);
  let yaw = REST - 1.5, speed = 0, spin = 0, drag = null, shown = -1;
  function target() {
    const p = progress(), i = Math.floor(p), f = Math.min(1, Math.max(0, (p - i - .2) / .6));
    return REST + TURN * (i + f * f * (3 - 2 * f));
  }
  function turn(dt) {
    const to = target();
    // After a long fling, skip whole turns while the back is showing, where it can't be seen.
    if (Math.abs(to - yaw) > TURN && Math.cos(yaw) < -.6) yaw += TURN * Math.trunc((to - yaw) / TURN);
    const k = 9, off = yaw - to, c = speed + k * off, fade = Math.exp(-k * dt);
    const next = to + (off + c * dt) * fade, most = 11 * dt;
    if (Math.abs(next - yaw) > most) { speed = Math.sign(next - yaw) * 11; yaw += speed * dt; }
    else { speed = (speed - k * c * dt) * fade; yaw = next; }
    if (!drag) spin *= Math.exp(-4 * dt);
    const s = Math.max(0, Math.min(screens.length - 1, Math.round((yaw - REST) / TURN)));
    if (s !== shown) { shown = s; display.material.map = screens[s]; }
  }

  // Drag sideways to turn it by hand. Up and down stays with the page.
  stage.addEventListener('pointerdown', e => { if (live) drag = { id: e.pointerId, x: e.clientX }; });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    spin += (e.clientX - drag.x) * .01; drag.x = e.clientX;
  }, { passive: true });
  const drop = e => { if (drag && e.pointerId === drag.id) { drag = null; spin = wrap(spin); } };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

  function draw(t) {
    phone.rotation.set(.05 + Math.sin(t * .8) * .015, yaw + spin + Math.sin(t * .6) * .05, .045);
    renderer.render(scene, camera);
  }

  // If the device can't keep up, draw fewer pixels rather than fewer frames.
  let frames = 0, slow = 0;
  function pace(ms) {
    if (ratio <= 1 || ms > 200) return;
    frames++; if (ms > 22) slow++;
    if (frames < 45) return;
    if (slow > 18) { ratio = Math.max(1, ratio - .5); renderer.setPixelRatio(ratio); }
    frames = slow = 0;
  }

  let w = 0, h = 0, last = 0, frame = 0, visible = false;
  function loop(now) {
    const ms = last ? now - last : 16; last = now;
    pace(ms); turn(Math.min(ms / 1000, .05)); draw(now / 1000);
    frame = requestAnimationFrame(loop);
  }
  function run() {
    const go = live && visible && !document.hidden;
    if (go && !frame) { last = 0; frame = requestAnimationFrame(loop); }
    if (!go && frame) { cancelAnimationFrame(frame); frame = 0; }
  }
  function resize() {
    if (stage.clientWidth === w && stage.clientHeight === h) return;
    w = stage.clientWidth; h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = H / .86 / 2 / Math.tan(12 * Math.PI / 180);
    camera.updateProjectionMatrix();
    draw(performance.now() / 1000);  // redraw at once, so a resize never shows an empty frame
  }
  const show = on => { live = on; stage.classList.toggle('live', on); if (!on) still(); run(); };
  canvas.addEventListener('webglcontextlost', () => show(false));
  canvas.addEventListener('webglcontextrestored', () => { scene.environment = studio(); show(true); });

  stage.append(canvas);
  resize();
  await renderer.compileAsync(scene, camera);
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(stage);
  document.addEventListener('visibilitychange', run);
  show(true);
}
