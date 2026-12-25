// Everything that moves. With reduced motion, or if a script fails, the page stays a plain, readable layout.
import { createPhone, pose, intro } from './phone.js';
import { createSmoke } from './smoke.js';

const { gsap, ScrollTrigger, ScrollSmoother, SplitText } = window;
const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 820px)');
const TURN = Math.PI * 2;

// Where the phone sits at each point of the page: [wide screens, phones].
const at = (wide, narrow) => () => (small.matches ? { ...wide, ...narrow } : wide);
const HERO = at({ x: .46, y: -.03, s: .76, yaw: -.5, roll: .07 }, { x: 0, y: -.47, s: .5 });
const TAP = at({ x: 0, y: 0, s: .74, yaw: .45, roll: -.05 }, { s: .5 });
const LOCATE = at({ x: 0, y: 0, s: .74, yaw: -.45, roll: .05 }, { s: .5 });
const ASK = at({ x: 0, y: 0, s: .74, yaw: TURN + .45, roll: -.05 }, { s: .5 });
const TRACK = at({ x: 0, y: 0, s: .74, yaw: TURN - .3, roll: .04 }, { s: .5 });
const GONE = at({ x: 0, y: 2, s: .74, yaw: TURN - .3, roll: .04 }, { s: .5 });
const BELOW = at({ x: .46, y: -2, s: .76, yaw: TURN - 2.4, roll: .07 }, { x: 0, s: .48 });
const END = at({ x: .46, y: 0, s: .76, yaw: TURN - .4, roll: .07 }, { x: 0, y: -.44, s: .48 });

// Each move has its own 0-to-1 progress. The pose is worked out from them on every frame,
// so it is right at any scroll position, in either direction, at any window size.
const moves = [];
function move(tl, from, to, pos, opts) {
  const m = { p: 0, from, to };
  moves.push(m);
  return tl.fromTo(m, { p: 0 }, { p: 1, ...opts }, pos);
}
function settle() {
  let now = HERO();
  for (const m of moves) {
    if (m.p <= 0) continue;
    const a = m.from(), b = m.to();
    now = {};
    for (const k in a) now[k] = a[k] + (b[k] - a[k]) * m.p;
  }
  Object.assign(pose, now);
}

Object.assign(pose, HERO());
createSmoke(document.querySelector('.smoke'), still);
const draw = await createPhone(document.getElementById('stage'), document.querySelector('.grab'), still);
if (draw) root.classList.add('has-3d');

if (!still && gsap && ScrollTrigger && ScrollSmoother && SplitText) {
  await document.fonts.ready;
  gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText);
  root.classList.add('anim');
  if (draw) gsap.ticker.add(t => { settle(); draw(t); });
  const smoother = ScrollSmoother.create({ smooth: 1.2, effects: true });
  const scrub = 1;

  // Opening: the phone turns up into place while the headline rises.
  const h1 = SplitText.create('.hero h1', { type: 'lines', mask: 'lines' });
  gsap.timeline({ defaults: { ease: 'power4.out' } })
    .from(intro, { y: -1.7, yaw: -4.2, duration: 2.2, ease: 'power3.out' }, 0)
    .from('.smoke', { opacity: 0, duration: 1.8, ease: 'power1.inOut' }, 0)
    .from(h1.lines, { yPercent: 110, duration: 1.2, stagger: .12 }, .35)
    .from('.hero .act, header', { opacity: 0, duration: .9, ease: 'power1.out' }, .9);

  // Hero to steps.
  const leave = gsap.timeline({ scrollTrigger: { trigger: '.steps', start: 'top bottom', end: 'top top', scrub, invalidateOnRefresh: true } });
  move(leave, HERO, TAP, 0, { ease: 'power1.inOut', duration: 1 });

  // Steps: pinned, one word at a time, and the phone answers each.
  const steps = gsap.utils.toArray('.step'), poses = [TAP, LOCATE, ASK, TRACK];
  const seq = gsap.timeline({ defaults: { duration: 1, ease: 'power2.inOut' },
    scrollTrigger: { trigger: '.steps', start: 'top top', end: '+=360%', pin: true, scrub, invalidateOnRefresh: true } });
  steps.forEach((step, i) => {
    const word = step.querySelector('span'), line = step.querySelector('p'), t = i * 2;
    if (i) {
      move(seq, poses[i - 1], poses[i], t - 1);
      seq.fromTo(word, { yPercent: 115 }, { yPercent: 0, duration: .6, ease: 'power2.out' }, t - .75).fromTo(line, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .6 }, t - .7);
    }
    if (i < steps.length - 1) seq.to(word, { yPercent: -115, duration: .6, ease: 'power2.in' }, t + .6).to(line, { opacity: 0, y: -30, duration: .5 }, t + .6);
  });
  seq.to({}, { duration: .6 });

  // The phone lifts away and the list lights up row by row.
  const lift = gsap.timeline({ scrollTrigger: { trigger: '.list', start: 'top bottom', end: 'top 25%', scrub, invalidateOnRefresh: true } });
  move(lift, TRACK, GONE, 0, { ease: 'power1.in', duration: 1 });
  gsap.utils.toArray('.list div').forEach(row => {
    gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 92%', end: 'top 52%', scrub } })
      .from(row, { '--line': 0, ease: 'none' }, 0)
      .from(row.children, { opacity: .12, x: i => (i ? 60 : -60), ease: 'power1.out' }, 0);
  });

  // Ending: the phone rises back in, then red spreads from behind the phone until it fills the screen.
  const rise = gsap.timeline({ scrollTrigger: { trigger: '.download', start: 'top 80%', end: 'top top', scrub, invalidateOnRefresh: true } });
  move(rise, BELOW, END, 0, { ease: 'power2.out', duration: 1 });
  const h2 = SplitText.create('.download h2', { type: 'chars', mask: 'chars' });
  const end = gsap.timeline({ defaults: { duration: 1 },
    scrollTrigger: { trigger: '.download', start: 'top top', end: '+=130%', pin: true, scrub, invalidateOnRefresh: true } });
  end.fromTo('.fire', { '--r': 0 }, { '--r': 1, ease: 'power2.in', duration: 1.3 }, .1)
    .from(h2.chars, { yPercent: 110, stagger: .05, ease: 'power3.out', duration: .7 }, 1.1)
    .from('.download .act', { opacity: 0, y: 40, duration: .5 }, 1.5)
    .to({}, { duration: .3 });

  // The phone leaves with the red, so it never sits on the footer.
  const footer = document.querySelector('footer');
  const away = gsap.timeline({ scrollTrigger: { trigger: footer, start: 'top bottom', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });
  move(away, END, () => ({ ...END(), y: END().y + 2 * footer.offsetHeight / innerHeight }), 0, { ease: 'none', duration: 1 });

  // Links to the pinned ending need its finished state, not its first frame.
  document.querySelectorAll('a[href="#download"], a[href="#top"]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const to = a.hash === '#top' ? 0 : end.scrollTrigger.end;
    gsap.to(smoother, { scrollTop: to, duration: 1.6, ease: 'power2.inOut' });
  }));
}
