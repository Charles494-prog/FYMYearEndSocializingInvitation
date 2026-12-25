import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import digits from './digits.json';

export const gold = new THREE.MeshStandardMaterial({ color: '#e0b25c', metalness: 1, roughness: 0.28 });
const paper = new THREE.MeshStandardMaterial({ color: '#f3e8d0', roughness: 0.85, side: THREE.DoubleSide });
const paperInside = new THREE.MeshStandardMaterial({ color: '#4a1115', roughness: 0.9, side: THREE.DoubleSide });
const paperFront = new THREE.MeshStandardMaterial({ color: '#ece0c5', roughness: 0.85, side: THREE.DoubleSide });

function polygon(points) {
  return new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))));
}

function letterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 800;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fbf6ea';
  c.fillRect(0, 0, 1200, 800);
  c.strokeStyle = '#c79a4b';
  c.lineWidth = 3;
  c.strokeRect(36, 36, 1128, 728);
  c.lineWidth = 1.5;
  c.strokeRect(50, 50, 1100, 700);
  c.textAlign = 'center';
  c.fillStyle = '#6b4a12';
  c.font = '500 44px Jost, sans-serif';
  c.fillText('FYM Avenue', 600, 180);
  c.fillStyle = '#430d11';
  c.font = '132px Card, Bodoni, serif';
  c.fillText('Year End', 600, 340);
  c.fillText('Socializing', 600, 466);
  c.fillStyle = '#6b4a12';
  c.font = 'italic 124px Card, Bodoni, serif';
  c.fillText('2026', 600, 612);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function createEnvelope() {
  const group = new THREE.Group();
  const w = 2.4;
  const h = 1.6;
  const back = new THREE.Mesh(polygon([[-w, -h], [w, -h], [w, h], [-w, h]]), paperInside);
  back.position.z = -0.06;
  const letter = new THREE.Mesh(
    new THREE.PlaneGeometry(4.5, 3),
    new THREE.MeshBasicMaterial({ map: letterTexture(), toneMapped: false }),
  );
  const front = new THREE.Group();
  const sides = new THREE.Mesh(polygon([[-w, h], [0, -0.1], [w, h], [w, -h], [-w, -h]]), paper);
  const bottom = new THREE.Mesh(polygon([[-w, -h], [w, -h], [0, 0.18]]), paperFront);
  bottom.position.z = 0.012;
  front.add(sides, bottom);
  front.position.z = 0.06;
  const edge = new THREE.Mesh(new THREE.BoxGeometry(w * 2, 0.012, 0.02), gold);
  edge.position.set(0, -h, 0.07);
  const hinge = new THREE.Group();
  hinge.position.set(0, h, 0.1);
  const flap = new THREE.Mesh(polygon([[-w, 0], [w, 0], [0, -1.95]]), paper);
  const seal = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.36, 0.09, 48), gold);
  disc.rotation.x = Math.PI / 2;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.016, 10, 48), gold);
  ring.position.z = 0.05;
  seal.add(disc, ring);
  seal.position.set(0, -1.72, 0.05);
  hinge.add(flap, seal);
  group.add(back, letter, front, edge, hinge);
  return { group, letter, hinge, seal, shell: [back, front, edge, hinge] };
}

function digit(name) {
  const { d } = digits.glyphs[name];
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
  const shapes = paths.flatMap((path) => path.toShapes());
  const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 200, curveSegments: 14, bevelEnabled: true, bevelThickness: 26, bevelSize: 14, bevelSegments: 4 });
  geometry.center();
  const mesh = new THREE.Mesh(geometry, gold);
  mesh.scale.setScalar(1 / digits.cap);
  return mesh;
}

export function createYear() {
  const group = new THREE.Group();
  const gap = 0.05;
  const widths = ['2', '0', '2', '6'].map((name) => digits.glyphs[name].w / digits.cap);
  const total = widths.reduce((a, b) => a + b, gap * 3);
  let x = -total / 2;
  const slots = widths.map((width) => {
    const slot = new THREE.Group();
    slot.position.x = x + width / 2;
    x += width + gap;
    group.add(slot);
    return slot;
  });
  slots[0].add(digit('2'));
  slots[1].add(digit('0'));
  slots[2].add(digit('2'));
  const six = digit('6');
  const seven = digit('7');
  seven.rotation.x = Math.PI;
  slots[3].add(six, seven);
  return { group, total, last: slots[3], six, seven };
}

export function createGallery(images) {
  const group = new THREE.Group();
  const loader = new THREE.TextureLoader();
  const mat = new THREE.MeshStandardMaterial({ color: '#fbf6ea', roughness: 0.9 });
  const frames = images.map((image) => {
    const ratio = Number(image.getAttribute('width')) / Number(image.getAttribute('height'));
    const frame = new THREE.Group();
    const h = 1 / Math.max(1, ratio * 0.92);
    const w = h * ratio;
    const texture = loader.load(image.getAttribute('src'), () => { photo.visible = true; });
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    photo.visible = false;
    photo.position.z = 0.031;
    const board = new THREE.Mesh(new THREE.BoxGeometry(w + 0.09, h + 0.09, 0.04), mat);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.034), gold);
    frame.add(rim, board, photo);
    group.add(frame);
    return { frame, w: w + 0.12, h: h + 0.12 };
  });
  return { group, frames };
}

export function createStars() {
  const positions = [];
  for (let i = 0; i < 520; i++) positions.push((Math.random() - 0.5) * 46, (Math.random() - 0.4) * 26, -12 - Math.random() * 8);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({ color: '#f6e3bd', size: 0.045, transparent: true, opacity: 0.75, depthWrite: false }));
}

export function createClock() {
  const group = new THREE.Group();
  const ink = new THREE.MeshStandardMaterial({ color: '#430d11', roughness: 0.5, metalness: 0.2 });
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.96, 72), new THREE.MeshBasicMaterial({ color: '#fbf6ea', toneMapped: false }));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.075, 20, 96), gold);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.009, 8, 96), gold);
  inner.position.z = 0.01;
  group.add(face, rim, inner);
  for (let i = 0; i < 60; i++) {
    const main = i % 5 === 0;
    const mark = new THREE.Mesh(new THREE.BoxGeometry(main ? 0.035 : 0.008, main ? 0.13 : 0.045, 0.02), main ? ink : gold);
    const angle = (i / 60) * Math.PI * 2;
    const reach = main ? 0.76 : 0.8;
    mark.position.set(Math.sin(angle) * reach, Math.cos(angle) * reach, 0.015);
    mark.rotation.z = -angle;
    group.add(mark);
  }
  const makeHand = (width, length, z) => {
    const pivot = new THREE.Group();
    const hand = new THREE.Mesh(new THREE.BoxGeometry(width, length, 0.03), ink);
    hand.position.y = length / 2 - 0.08;
    pivot.add(hand);
    pivot.position.z = z;
    group.add(pivot);
    return pivot;
  };
  const hour = makeHand(0.06, 0.56, 0.05);
  const minute = makeHand(0.036, 0.8, 0.09);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 32), gold);
  cap.rotation.x = Math.PI / 2;
  cap.position.z = 0.12;
  group.add(cap);
  return { group, hour, minute };
}

function townTexture(tone, windows) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 256;
  const c = canvas.getContext('2d');
  let x = 0;
  while (x < 2048) {
    const w = 60 + Math.random() * 90;
    const h = 70 + Math.random() * 120;
    const top = 256 - h;
    c.fillStyle = tone;
    c.fillRect(x, top, w + 1, h);
    if (Math.random() > 0.45) {
      c.beginPath();
      c.moveTo(x - 6, top + 1);
      c.lineTo(x + w / 2, top - 26);
      c.lineTo(x + w + 6, top + 1);
      c.fill();
    }
    for (let wx = x + 14; wx < x + w - 16; wx += 24) {
      for (let wy = top + 16; wy < 240; wy += 30) {
        if (Math.random() > windows) continue;
        c.fillStyle = Math.random() > 0.3 ? '#ffc766' : '#ffe6b0';
        c.globalAlpha = 0.5 + Math.random() * 0.5;
        c.fillRect(wx, wy, 9, 13);
        c.globalAlpha = 1;
      }
    }
    x += w;
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

export function createTown() {
  const group = new THREE.Group();
  const layers = [['#3a1218', 0.22, -3.2], ['#16060b', 0.4, -2.6]].map(([tone, windows, z]) => {
    const texture = townTexture(tone, windows);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false, depthWrite: false }));
    mesh.position.z = z;
    group.add(mesh);
    return { mesh, texture };
  });
  return {
    group,
    fit(view) {
      layers.forEach(({ mesh, texture }, index) => {
        const far = (10 - mesh.position.z) / 10;
        const h = Math.min(view.h * 0.13, 1.05) * far * (index ? 0.82 : 1.25);
        const w = view.w * far * 1.04;
        mesh.scale.set(w, h, 1);
        mesh.position.y = (-view.h * far) / 2 + h / 2 - 0.02;
        texture.repeat.x = w / h / 8;
      });
    },
    drift(amount) {
      layers.forEach(({ texture }, index) => { texture.offset.x = amount * (index ? 0.05 : 0.025); });
    },
  };
}

export function createLights() {
  const group = new THREE.Group();
  const total = 60;
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffe2a0', toneMapped: false }), total);
  bulbs.frustumCulled = false;
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 64;
  const g = glowCanvas.getContext('2d');
  const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, 'rgba(255,205,110,.75)');
  fade.addColorStop(1, 'rgba(255,170,70,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  const glowGeometry = new THREE.BufferGeometry();
  glowGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(total * 3), 3));
  const glow = new THREE.Points(glowGeometry, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(glowCanvas), size: 0.42, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  glow.frustumCulled = false;
  const wireGeometry = new THREE.BufferGeometry();
  wireGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(total * 3), 3));
  const wire = new THREE.Line(wireGeometry, new THREE.LineBasicMaterial({ color: '#7a5a3a' }));
  wire.frustumCulled = false;
  group.add(wire, bulbs, glow);
  const matrix = new THREE.Matrix4();
  return {
    group,
    sway(view, clock) {
      const used = Math.min(total, Math.max(16, Math.round(view.w * 4.2)));
      const spans = view.w > 6 ? 4 : 2;
      for (let i = 0; i < total; i++) {
        const t = Math.min(1, i / (used - 1));
        const part = (t * spans) % 1;
        const sag = 4 * part * (1 - part);
        const x = (t - 0.5) * view.w * 1.06;
        const y = view.h / 2 - 0.06 - sag * view.h * 0.042 + Math.sin(clock * 0.9 + t * 9) * 0.012;
        const z = Math.sin(clock * 0.7 + t * 6) * 0.05 * sag;
        matrix.makeTranslation(x, y - 0.05, z);
        bulbs.setMatrixAt(i, matrix);
        wireGeometry.attributes.position.setXYZ(i, x, y, z);
        glowGeometry.attributes.position.setXYZ(i, x, y - 0.05, z + 0.05);
      }
      bulbs.instanceMatrix.needsUpdate = true;
      wireGeometry.attributes.position.needsUpdate = true;
      glowGeometry.attributes.position.needsUpdate = true;
    },
  };
}
