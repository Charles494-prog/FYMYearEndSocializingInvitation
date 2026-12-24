import * as THREE from 'three';

const SHELLS = 14;
const SPARKS = 260;
const TRAIL = 7;
const PER = SPARKS * TRAIL;
const TONES = ['#ffcf6e', '#fff0cf', '#ffb35c', '#ffa9a0'].map((tone) => new THREE.Color(tone));

const vertexShader = `
attribute vec3 aOrigin;
attribute vec3 aColor;
attribute vec4 aData;
uniform float uTime;
uniform float uScale;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float rise = 1.1;
  float head = uTime - aData.x;
  float t = head < rise ? head - aData.y * 0.22 : max(rise, head - aData.y);
  vec3 p = aOrigin;
  float size = 0.0;
  vAlpha = 0.0;
  if (t > 0.0 && t < rise) {
    float k = t / rise;
    p.y = mix(aOrigin.y - 9.0, aOrigin.y, 1.0 - (1.0 - k) * (1.0 - k));
    size = step(aData.z, 0.03) * 0.13;
    vAlpha = 0.8 * smoothstep(0.4, 0.62, k) * (1.0 - k * 0.4) * (1.0 - aData.y * 4.4);
  } else if (t >= rise) {
    float b = t - rise;
    p += position * aData.w * (1.0 - exp(-2.1 * b)) / 2.1;
    p.y -= 0.2 * b * b;
    float fade = 1.0 - smoothstep(0.7 + aData.z * 0.6, 1.9 + aData.z * 0.7, b);
    fade *= 0.35 + 0.65 * smoothstep(0.0, 0.22, b);
    float twinkle = 0.72 + 0.28 * sin(b * 22.0 + aData.z * 60.0);
    vAlpha = fade * mix(1.0, twinkle, smoothstep(0.7, 1.4, b)) * (1.0 - aData.y * 4.6);
    size = 0.17 * (0.5 + 0.5 * fade) * (1.0 - aData.y * 2.5);
  }
  vColor = mix(vec3(1.0, 0.97, 0.88), aColor, smoothstep(rise, rise + 0.35, t));
  vec4 view = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * view;
  gl_PointSize = size * uScale / -view.z;
}`;

const fragmentShader = `
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float glow = pow(max(0.0, 1.0 - d), 2.2) + 0.6 * smoothstep(0.34, 0.1, d);
  gl_FragColor = vec4(vColor, min(1.0, glow * vAlpha));
  #include <colorspace_fragment>
}`;

export function createFireworks() {
  const count = SHELLS * PER;
  const direction = new Float32Array(count * 3);
  const origin = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const data = new Float32Array(count * 4);
  const v = new THREE.Vector3();
  for (let i = 0; i < SHELLS * SPARKS; i++) {
    v.randomDirection().multiplyScalar(0.72 + Math.random() * 0.28);
    const seed = Math.random();
    for (let j = 0; j < TRAIL; j++) {
      const n = i * TRAIL + j;
      v.toArray(direction, n * 3);
      data.set([-99, j * 0.032, seed, 1], n * 4);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(direction, 3));
  geometry.setAttribute('aOrigin', new THREE.BufferAttribute(origin, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
  geometry.setAttribute('aData', new THREE.BufferAttribute(data, 4));
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { uTime: { value: 0 }, uScale: { value: 1000 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  let next = 0;

  return {
    points,
    material,
    launch(x, y, z, power, time) {
      const tone = TONES[Math.floor(Math.random() * TONES.length)];
      const from = next * PER;
      for (let n = from; n < from + PER; n++) {
        origin[n * 3] = x;
        origin[n * 3 + 1] = y;
        origin[n * 3 + 2] = z;
        tone.toArray(color, n * 3);
        data[n * 4] = time;
        data[n * 4 + 3] = power;
      }
      for (const [name, size] of [['aOrigin', 3], ['aColor', 3], ['aData', 4]]) {
        geometry.attributes[name].addUpdateRange(from * size, PER * size);
        geometry.attributes[name].needsUpdate = true;
      }
      next = (next + 1) % SHELLS;
    },
  };
}
