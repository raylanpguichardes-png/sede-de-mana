// Corpos modelados (malha, pesos e texturas prontas). Quem não tem arquivo usa o corpo esculpido por código.
import * as THREE from 'three';
import { PHONE } from './util.js';
export const MODEL = {}; // id → { human, beast }
const T = { uint16: Uint16Array, int8: Int8Array, uint8: Uint8Array, int16: Int16Array };
// apoio no chão e correção de postura, em graus, somada a cada pose
const EXTRA = { bhorgram: {
  human: { ank: .105, sole: .1, toe: .17, fix: { uL: [0, 0, 15], uR: [0, 0, -15], tL: [0, 0, 4], tR: [0, 0, -4] } },
  beast: { sole: .075, hand: .30, claw: .2, fix: { hips: [-11, 0, 0], uL: [11, 0, 0], uR: [11, 0, 0], tL: [11, 0, 0], tR: [11, 0, 0], head: [-9, 0, 0] } },
} };
async function part(url) {
  const tex = async (k, srgb) => { const t = await new THREE.TextureLoader().loadAsync(`${url}_${k}.webp`); t.flipY = false; t.anisotropy = PHONE ? 2 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const [buf, map, nor] = await Promise.all([fetch(url + '.bin').then((r) => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }), tex('c', true), tex('n')]);
  const n = new DataView(buf).getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), o = 8 + n, g = new THREE.BufferGeometry(), A = (k, s, C = T[H.a[k][1]]) => new C(buf, o + H.a[k][0], H.v * s), F = (src, s, st, f) => { const r = new Float32Array(H.v * s); for (let i = 0; i < H.v; i++) for (let j = 0; j < s; j++) r[i * s + j] = f(src[i * st + j], j); return r; };
  g.setAttribute('position', new THREE.BufferAttribute(F(A('position', 4), 3, 4, (v, j) => H.min[j] + v / 65535 * H.size[j]), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(A('normal', 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(A('uv', 2), 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(A('skinIndex', 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(A('skinWeight', 4), 4, true));
  g.setAttribute('aFl', new THREE.BufferAttribute(F(A('aFl', 4), 3, 4, (v) => v / 16000), 3)); g.setAttribute('aMk', new THREE.BufferAttribute(A('aMk', 4), 4, true));
  const [a, c] = PHONE ? H.i1 : H.i0; g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, o + a, c), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3);
  return { geo: g, map, nor, off: H.off, bind: H.bind };
}
export async function loadModels(ids, base = 'modelos/') { await Promise.all(ids.map(async (id) => { try { const [human, beast] = await Promise.all([part(base + id), part(base + id + '_fera')]); Object.assign(human, EXTRA[id].human); Object.assign(beast, EXTRA[id].beast); MODEL[id] = { human, beast }; } catch (e) { console.warn('Modelo de ' + id + ' não carregou, usando o corpo padrão', e); } })); }
