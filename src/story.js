import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createFireworks } from './fireworks.js';
import { createClock, createEnvelope, createGallery, createLights, createStars, createTown, createYear } from './props.js';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const $ = (id) => document.getElementById(id);

export async function startStory() {
  const canvas = $('sky');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  await Promise.all(['100px Card', 'italic 100px Card', '500 40px Jost'].map((font) => document.fonts.load(font).catch(() => [])));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;
  const key = new THREE.DirectionalLight('#ffe9c4', 1.6);
  key.position.set(-3, 5, 8);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  camera.position.z = 10;

  const stars = createStars();
  const fireworks = createFireworks();
  const envelope = createEnvelope();
  const year = createYear();
  const clockFace = createClock();
  const town = createTown();
  const lights = createLights();
  const photos = [...document.querySelectorAll('.prints img')];
  const captions = [...document.querySelectorAll('.prints figcaption')].map((el) => el.textContent);
  const gallery = createGallery(photos);
  scene.add(stars, town.group, lights.group, clockFace.group, fireworks.points, envelope.group, gallery.group, year.group);

  const opening = $('opening');
  const heroWrap = $('hero-wrap');
  const hero = heroWrap.querySelector('.hero');
  const openLine = opening.querySelector('.open-line');
  const hint = opening.querySelector('.hint');
  const count = $('countdown');
  const galleryBox = $('gallery');
  const caption = $('caption');
  const sign = document.querySelector('.sign');
  const invited = $('invited');
  const guests = [...invited.querySelectorAll('li')];
  const finale = $('finale');
  const farewell = finale.querySelector('.farewell');
  const countLead = $('count-lead');
  const attireHead = document.querySelector('.attire-head');
  const root = document.documentElement;
  if (!root.classList.contains('wait')) {
    renderer.dispose();
    return;
  }
  root.classList.add('story');

  canvas.addEventListener('webglcontextlost', () => {
    renderer.setAnimationLoop(null);
    const parts = [...document.querySelectorAll('.hero-wrap, .count, .details, .gallery, .rule, .invited, footer')];
    const here = parts.find((part) => part.getBoundingClientRect().bottom > innerHeight / 2);
    root.classList.remove('story');
    hero.removeAttribute('style');
    sign.removeAttribute('style');
    here?.scrollIntoView({ behavior: 'instant' });
  });

  const view = { w: 1, h: 1, width: 0, height: 0 };
  function resize() {
    const width = document.documentElement.clientWidth;
    const height = canvas.clientHeight;
    if (width === view.width && height === view.height) return;
    view.width = width;
    view.height = height;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    view.h = 20 * Math.tan(THREE.MathUtils.degToRad(20));
    view.w = view.h * camera.aspect;
    town.fit(view);
    fireworks.material.uniforms.uScale.value = (height * renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(20)));
  }
  addEventListener('resize', resize);
  resize();

  const eased = new Map();
  function read(el, dt) {
    const box = el.getBoundingClientRect();
    const seen = box.top < innerHeight && box.bottom > 0;
    const raw = clamp(-box.top / Math.max(1, box.height - innerHeight), 0, 1);
    const old = eased.get(el);
    const p = old === undefined || !seen ? raw : lerp(old, raw, 1 - Math.exp(-dt * 9));
    eased.set(el, p);
    const slide = box.top > 0 ? box.top : Math.min(0, box.bottom - innerHeight);
    return { seen, p, y: (-slide / view.height) * view.h };
  }

  function space(el, above) {
    const top = above ? above.offsetTop + above.offsetHeight + 14 : view.height * 0.085;
    const bottom = Math.max(top + 40, el.offsetTop - 14);
    return { size: ((bottom - top) / view.height) * view.h, y: (0.5 - (top + bottom) / 2 / view.height) * view.h };
  }

  let clock = 0;
  let nextShell = 2;
  function shell(x, y, power) {
    const wide = view.w * 1.55;
    fireworks.launch(x * wide * 0.5, y * view.h * 0.75, -6 + Math.random() * 2, power, clock);
  }
  function autoShells(gap, low, high, power) {
    if (clock < nextShell) return;
    nextShell = clock + gap * (0.75 + Math.random() * 0.5);
    shell(Math.random() * 1.7 - 0.85, lerp(low, high, Math.random()), power * (0.8 + Math.random() * 0.4));
  }

  let shownCaption = -1;
  let last = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;

    const a = read(opening, dt);
    const heroBox = heroWrap.getBoundingClientRect();
    const enter = smoothstep(-heroBox.top, 0, view.height * 0.35);
    const leave = 1 - smoothstep(-heroBox.top, heroBox.height - view.height * 1.35, heroBox.height - view.height * 0.95);
    const heroOpacity = enter * leave;
    hero.style.opacity = heroOpacity.toFixed(3);
    hero.style.visibility = heroOpacity < 0.01 ? 'hidden' : 'visible';

    envelope.group.visible = a.seen && enter < 1;
    if (envelope.group.visible) {
      const p = a.p;
      const size = Math.min((view.w * 0.86) / 4.8, (view.h * 0.44) / 3.2);
      const open = smoothstep(p, 0.08, 0.34);
      const rise = smoothstep(p, 0.3, 0.58);
      const near = smoothstep(p, 0.56, 0.92);
      envelope.group.scale.setScalar(size);
      envelope.group.position.y = Math.sin(clock * 0.9) * 0.05 * (1 - open) - rise * 0.5 * size;
      envelope.group.rotation.set(-0.06 + 0.06 * open, Math.sin(clock * 0.5) * 0.16 * (1 - open), 0);
      envelope.hinge.rotation.x = -Math.PI * open;
      envelope.seal.visible = open < 0.5;
      envelope.hinge.position.z = open > 0.5 ? -0.03 : 0.1;
      const fit = Math.min((view.w * 0.94) / 4.5, (view.h * 0.8) / 3) / size;
      envelope.letter.position.set(0, lerp(rise * 2.5, (0.5 * rise * size) / size, near), near * 0.6);
      envelope.letter.scale.setScalar(lerp(0.96, fit, near));
      envelope.shell.forEach((part) => { part.position.y = part.userData.y - near * near * 9; });
      openLine.style.opacity = 1 - smoothstep(p, 0.12, 0.3);
      hint.style.opacity = 1 - smoothstep(p, 0.03, 0.14);
    }

    const c = read(count, dt);
    const g = read(galleryBox, dt);
    const i = read(invited, dt);
    const f = read(finale, dt);

    clockFace.group.visible = c.seen;
    if (clockFace.group.visible) {
      const free = space(countLead);
      const size = Math.min(view.w * 0.36, view.h * 0.21, free.size * 0.44);
      const turned = count.classList.contains('done') ? 6 : smoothstep(c.p, 0.02, 0.72) * 6;
      clockFace.group.scale.setScalar(size);
      clockFace.group.position.y = c.y + free.y;
      clockFace.group.rotation.set(Math.sin(clock * 0.6) * 0.05, Math.sin(clock * 0.45) * 0.22, 0);
      clockFace.hour.rotation.z = (-turned / 12) * Math.PI * 2;
      clockFace.minute.rotation.z = -turned * Math.PI * 2;
    }

    sign.style.transform = `rotate(${(Math.sin(clock * 1.1) * 0.8).toFixed(2)}deg)`;

    gallery.group.visible = g.seen;
    if (g.seen) {
      const at = clamp((g.p - 0.04) / 0.92, 0, 1) * (gallery.frames.length - 1);
      const near = Math.round(at);
      const current = near + Math.sign(at - near) * Math.pow(Math.abs(at - near) * 2, 2.4) / 2;
      const free = space(caption, attireHead);
      const size = Math.min(view.w * 0.74, view.h * 0.5, free.size * 0.96);
      gallery.group.position.y = g.y + free.y;
      gallery.frames.forEach(({ frame: item, w, h }, index) => {
        const d = index - current;
        const reach = clamp(d, -1, 1);
        item.visible = Math.abs(d) < 2.6;
        item.scale.setScalar(size / Math.max(w, h));
        item.position.set(reach * size * 1.02 + (d - reach) * size * 0.75, Math.sin(clock * 0.8 + index) * 0.03, -Math.abs(d) * 1.7);
        item.rotation.y = -reach * 0.75 + Math.sin(clock * 0.6 + index) * 0.05;
      });
      if (near !== shownCaption) {
        shownCaption = near;
        caption.textContent = captions[near];
      }
    }

    if (i.seen) {
      guests.forEach((guest, index) => {
        const on = i.p > 0.02 + index * 0.2;
        if (on && !guest.classList.contains('on')) shell([-0.8, 0.8, -0.72, 0.72][index], [0.86, 0.94, 0.8, 0.9][index], 5.6);
        guest.classList.toggle('on', on);
      });
    }

    year.group.visible = f.seen;
    if (f.seen) {
      const free = space(farewell);
      const size = Math.min((view.w * 0.84) / year.total, view.h * 0.3, free.size * 0.78);
      const turn = smoothstep(f.p, 0.42, 0.68);
      year.group.scale.setScalar(size);
      year.group.position.y = f.y + free.y;
      year.group.rotation.y = Math.sin(clock * 0.5) * 0.12 + (1 - smoothstep(f.p, 0, 0.3)) * -0.7;
      year.last.rotation.x = -Math.PI * turn;
      year.six.visible = turn < 0.5;
      year.seven.visible = turn >= 0.5;
    }

    const quiet = heroOpacity > 0.01;
    if (f.seen && f.p > 0.05) autoShells(f.p > 0.6 ? 0.55 : 1.2, 0.35, 0.95, f.p > 0.6 ? 8 : 5.5);
    else if (c.seen && !quiet) autoShells(1.2, 0.4, 0.85, 6);
    else if (a.seen && a.p < 0.3) autoShells(2.6, 0.45, 0.85, 4);

    fireworks.points.visible = !quiet;
    fireworks.material.uniforms.uTime.value = clock;
    town.drift(scrollY / innerHeight);
    lights.sway(view, clock);
    stars.rotation.z = clock * 0.004;
    if (heroOpacity < 0.995) renderer.render(scene, camera);
  }
  envelope.shell.forEach((part) => { part.userData.y = part.position.y; });
  renderer.setAnimationLoop(frame);
}
