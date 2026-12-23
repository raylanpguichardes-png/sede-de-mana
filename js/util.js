import * as THREE from 'three';
// aparelho em que o toque é a entrada principal
export const PHONE = matchMedia('(pointer:coarse)').matches || /[?&]toque\b/.test(location.search);
export const TAU = Math.PI * 2, D2R = Math.PI / 180;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = (a) => a[(Math.random() * a.length) | 0];
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
export const smooth = (t) => t * t * (3 - 2 * t);
export const outCubic = (t) => 1 - (1 - t) ** 3;
export const inCubic = (t) => t * t * t;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const col = (h) => new THREE.Color(h);
export const hdr = (h, m = 1) => new THREE.Color(h).multiplyScalar(m);
// distância e ângulo no plano do chão
export const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vnoise(p);p=p*2.03+7.1;a*=.5;}return s;}
`;

const hh = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise3(x, y, z = 0) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = smooth(x - i), g = smooth(y - j), h = smooth(z - k), L = (a, b, t) => a + (b - a) * t; return L(L(L(hh(i, j, k), hh(i + 1, j, k), f), L(hh(i, j + 1, k), hh(i + 1, j + 1, k), f), g), L(L(hh(i, j, k + 1), hh(i + 1, j, k + 1), f), L(hh(i, j + 1, k + 1), hh(i + 1, j + 1, k + 1), f), g), h); }
export function fbm3(x, y, z = 0, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 5.3; a *= .5; } return s; }
export const ridge = (x, y, z = 0, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { const n = 1 - Math.abs(noise3(x, y, z) * 2 - 1); s += a * n * n; x = x * 2.1 + 9.2; y = y * 2.1 + 1.7; a *= .5; } return s; };
// junta geometrias com position/normal/uv/color
export function merge(list) { // [{g, m?:Matrix4, c?:Color}]
  const P = [], N = [], U = [], C = []; const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const { g, m, c } of list) { const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal, u = q.attributes.uv, vc = q.attributes.color; if (m) nm.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i); if (m) v.applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); const k = c || null; if (vc) C.push(vc.getX(i) * (k ? k.r : 1), vc.getY(i) * (k ? k.g : 1), vc.getZ(i) * (k ? k.b : 1)); else C.push(k ? k.r : 1, k ? k.g : 1, k ? k.b : 1); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return o;
}
