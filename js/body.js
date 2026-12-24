// Corpos dos vampiros: duas formas por personagem (humanoide e bestial), esculpidas por campo de distância (SDF).
import * as THREE from 'three';
import { PHONE, V, clamp, TAU, D2R } from './util.js';
import { manaMaterial, outlineMaterial, auraMaterial } from './mana.js';
import { MODEL } from './modelo.js';
import { makeWeapons } from './weapons.js';
export { manaMaterial };

export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'uL', 'fL', 'hL', 'uR', 'fR', 'hR', 'tL', 'sL', 'kL', 'tR', 'sR', 'kR', 'pL', 'pR'];
const PARENT = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', uL: 'chest', fL: 'uL', hL: 'fL', uR: 'chest', fR: 'uR', hR: 'fR', tL: 'hips', sL: 'tL', kL: 'sL', tR: 'hips', sR: 'tR', kR: 'sR', pL: 'kL', pR: 'kR' };
// postura em que cada malha é esculpida (graus)
const BIND = {
  human: { uL: [0, 0, 90], uR: [0, 0, -90] },
  beast: { hips: [88, 0, 0], spine: [-4, 0, 0], chest: [4, 0, 0], neck: [-13, 0, 0], head: [-55, 0, 0], uL: [-68, 0, 0], fL: [-50, 0, 0], hL: [30, 0, 0], uR: [-68, 0, 0], fR: [-50, 0, 0], hR: [30, 0, 0], tL: [-123, 0, 0], sL: [73, 0, 0], kL: [-50, 0, 0], pL: [12, 0, 0], tR: [-123, 0, 0], sR: [73, 0, 0], kR: [-50, 0, 0], pR: [12, 0, 0] },
};
function offsets(p, form) {
  if (form === 'beast') { const q = p.beast, a = q.arm, l = q.leg, b = q.len, w = q.w; return { hips: [0, .8 * l, 0], spine: [0, .19 * b, 0], chest: [0, .21 * b, 0], neck: [0, .23 * b, -.02], head: [0, .19 * q.neck, 0], uL: [.125 * w, .12 * b, .035], fL: [0, -.29 * a, 0], hL: [0, -.32 * a, 0], tL: [.092 * w, -.02, .02], sL: [0, -.36 * l, 0], kL: [0, -.33 * l, 0], pL: [0, -.2 * l, 0] }; }
  const L = p.leg, hw = p.hipW || 1; return { hips: [0, .115 + .87 * L, 0], spine: [0, .12, 0], chest: [0, .17, 0], neck: [0, .25, -.004], head: [0, .085, .008], uL: [p.sw, .185, 0], fL: [0, -.285, 0], hL: [0, -.275, 0], tL: [.086 * hw, -.03, 0], sL: [0, -.44 * L, 0], kL: [0, -.43 * L, 0], pL: [0, -.058, .1] };
}
function makeSkeleton(p, form, M) {
  const off = M ? M.off : offsets(p, form); if (!M) for (const k of ['u', 'f', 'h', 't', 's', 'k', 'p']) { const o = off[k + 'L']; off[k + 'R'] = [-o[0], o[1], o[2]]; }
  const b = {}; for (const n of BONES) { const o = new THREE.Bone(); o.name = n; o.position.set(...off[n]); b[n] = o; if (PARENT[n]) b[PARENT[n]].add(o); } return b;
}
const setBind = (b, form, M) => { for (const n of BONES) { const r = (M ? M.bind : BIND[form])[n] || [0, 0, 0]; b[n].rotation.set(r[0] * D2R, r[1] * D2R, r[2] * D2R); } };

/* ---------- SDF ---------- */
// primitiva: [tipo, x,y,z, bx,by,bz, ra,rb, k] cone arredondado (0) ou elipsoide (1: centro, raios, -, -, k)
const cone = (a, b, ra, rb, k = .02) => [0, a.x, a.y, a.z, b.x - a.x, b.y - a.y, b.z - a.z, ra, rb, k];
const ell = (c, x, y, z, k = .02) => [1, c.x, c.y, c.z, x, y, z, 0, 0, k];
function prim(q, x, y, z) {
  const px = x - q[1], py = y - q[2], pz = z - q[3];
  if (q[0]) { const a = px / q[4], b = py / q[5], c = pz / q[6], k0 = Math.sqrt(a * a + b * b + c * c), d = a / q[4], e = b / q[5], f = c / q[6], k1 = Math.sqrt(d * d + e * e + f * f); return k1 > 1e-6 ? k0 * (k0 - 1) / k1 : -Math.min(q[4], q[5], q[6]); }
  const bx = q[4], by = q[5], bz = q[6], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-9)), dx = px - bx * h, dy = py - by * h, dz = pz - bz * h; return Math.sqrt(dx * dx + dy * dy + dz * dz) - (q[7] + (q[8] - q[7]) * h);
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const group = (g, x, y, z) => { let d = 9; for (let i = 0; i < g.length; i++) d = smin(d, prim(g[i], x, y, z), g[i][9]); return d; };
const at = (v, x = 0, y = 0, z = 0) => V(v.x + x, v.y + y, v.z + z), mix = (a, b, t) => a.clone().lerp(b, t);

function humanField(b, p) {
  const w = (n) => b[n].getWorldPosition(V()), T = p.thick, Q = p.quad || 1 + (T - 1) * .5, H = w('hips'), S = w('spine'), C = w('chest'), N = w('neck'), D = w('head'), cw = p.chest, hw = p.hipW || 1, wa = p.waist || 1, fem = p.fem, F = p.foot || 1, bothX = (f) => [f(1), f(-1)].flat(), hs = p.head;
  const Z = 1.2, core = [cone(at(H, -.042 * hw, -.01), at(H, .042 * hw, -.01), .08 * Q * hw, .08 * Q * hw, .05), cone(H, S, .078 * Q, .066 * wa, .05), cone(S, at(C, 0, .03, .004), .066 * wa, .098 * cw, .05), cone(at(C, -.068 * cw, .11, .005), at(C, .068 * cw, .11, .005), .08 * cw, .08 * cw, .04), cone(at(C, -p.sw * .8, .178, -.008), at(C, p.sw * .8, .178, -.008), .046 * T, .046 * T, .04), cone(at(C, 0, .17, -.008), N, .056 * T, .037 * p.neckW, .05), cone(N, at(D, 0, .025, -.012), .036 * p.neckW, .034 * p.neckW, .03)];
  const mus = [...bothX((s) => [cone(at(N, s * .012, -.03, -.018), at(C, s * p.sw * .78, .2, -.012), .036 * T, .03 * T, .03), cone(at(C, s * .098 * cw, .085, -.024), at(S, s * .055 * wa, .0, -.016), .05 * T, .026, .028), ell(at(H, s * .05 * hw, -.052, -.05), .066 * hw * Q, .064 * Q, .06 * Q, .03), cone(at(S, s * .062 * wa, .0, .016), at(H, s * .07 * hw, .03, .02), .03 * wa, .036 * Q, .026)]), ...(fem ? bothX((s) => [ell(at(C, s * .052 * cw, .094, .064 * cw), .049 * cw, .046, .041, .026)]) : bothX((s) => [ell(at(C, s * .063 * cw, .108, .064 * cw), .07 * cw, .049 * Math.sqrt(cw), .036 * cw, .014)])), ...bothX((s) => [0, 1, 2].map((j) => ell(at(S, s * .025 * wa, -.02 + j * .052, .052 * wa + j * .008), .025 * wa, .025, fem ? .012 : .02, .012)))];
  const arm = (s) => { const u = w('u' + s), f = w('f' + s), h = w('h' + s), d = h.clone().sub(f).normalize(), o = (v, l, y, z) => v.clone().addScaledVector(d, l).add(V(0, y, z)), G = p.armW || T; return [ell(o(u, .008, .004, 0), .066 * T, .068 * T, .062 * T, .03), cone(u, f, .044 * G, .033 * G, .03), cone(o(u, .1, .002, .018 * G), o(u, .2, 0, .015 * G), .036 * G, .032 * G, .014), cone(o(u, .06, .004, -.02 * G), o(u, .2, 0, -.015 * G), .035 * G, .027 * G, .014), cone(f, h, .034 * G, .021 * G, .02), cone(o(f, .035, .008, .012 * G), o(f, .13, .002, .006 * G), .034 * G, .026 * G, .014), cone(o(f, .03, -.004, -.014 * G), o(f, .14, 0, -.006 * G), .03 * G, .022 * G, .014), ell(o(h, .042, 0, 0), .05, .0175 * G, .035 * G, .02)]; };
  const leg = (s) => { const g = s === 'L' ? 1 : -1, t = w('t' + s), k = w('s' + s), a = w('k' + s), m = (q, x, z) => at(mix(t, k, q), g * x, 0, z); return [cone(t, k, .072 * Q * hw, .043 * Q, .03), cone(m(.12, .022, .02), m(.72, .016, .018), .054 * Q, .034 * Q, .018), ell(m(.8, -.02 * Q, .02), .029 * Q, .05, .026 * Q, .014), cone(m(.14, -.01, -.03), m(.8, 0, -.02), .05 * Q, .03 * Q, .02), ell(at(k, 0, .004, .028 * Q), .028 * Q, .034, .02 * Q, .012), cone(k, a, .038 * Q, .0245 * Math.sqrt(Q), .02), cone(at(k, g * .013 * Q, -.06, -.024 * Q), at(k, g * .01, -.2, -.014), .038 * Q, .022 * Q, .014), cone(at(k, -g * .015 * Q, -.05, -.02 * Q), at(k, -g * .01, -.22, -.012), .036 * Q, .02 * Q, .014), cone(at(a, 0, -.04, -.036), at(a, 0, -.06, .07), .03 * F, .026 * F, .02), cone(a, at(a, 0, -.052, .1), .026 * Math.sqrt(F), .021 * F, .025), cone(at(a, 0, -.062, .08), at(a, 0, -.072, .175 * Math.sqrt(F)), .024 * F, .009 * F, .02)]; };
  const headC = [cone(at(D, 0, .15 * hs, -.01), at(D, 0, .048 * hs, .036 * hs), .102 * hs, .038 * hs, .02)], aL = arm('L'), aR = arm('R'), lL = leg('L'), lR = leg('R');
  return (x, y, z) => { let d = group(core, x, y, z * Z); for (const q of mus) d = smin(d, prim(q, x, y, z), q[9]); d = smin(d, group(headC, x, y, z), .016); if (Math.abs(x) > p.sw * .4) d = smin(d, group(x > 0 ? aL : aR, x, y, z), .035); if (y < H.y + .12) d = smin(smin(d, group(lL, x, y, z), .035), group(lR, x, y, z), .012); return d; };
}
function beastField(b, p) {
  const w = (n) => b[n].getWorldPosition(V()), q = p.beast, H = w('hips'), S = w('spine'), C = w('chest'), N = w('neck'), D = w('head'), m = q.mass, W = q.w, AR = q.armW, LR = q.legW, PW = q.paw, two = (f) => [f(1), f(-1)].flat();
  const body = [cone(at(H, 0, 0, -.03), H, .098 * m, .102 * m, .04), cone(H, S, .1 * m, .08 * m, .05), cone(S, C, .08 * m, .118 * m, .06), ell(at(mix(C, N, .45), 0, -.055 * m, -.02), .122 * W * m, .165 * m, .2 * q.len, .05), cone(at(C, 0, .045 * m, .02), at(N, 0, .03, -.03), .085 * m, .075 * m, .04), cone(at(N, 0, 0, -.03), at(D, 0, .02, -.03), .08 * q.nk, .052 * q.nk, .05), ...two((s) => [cone(at(H, s * .05 * W, .055 * m, -.01), at(C, s * .055 * W, .075 * m, 0), .034 * m, .04 * m, .022), cone(at(S, s * .075 * W * m, -.03, .02), at(C, s * .1 * W * m, -.06, .06), .03 * m, .045 * m, .02), ell(at(N, s * .055 * W, -.09 * m, .02), .06 * m, .07 * m, .075 * m, .022)])];
  const fore = (s) => { const g = s === 'L' ? 1 : -1, u = w('u' + s), f = w('f' + s), h = w('h' + s); return [ell(at(u, g * .012, .045, -.02), .056 * AR, .125 * m, .088 * m, .03), cone(u, f, .062 * AR, .042 * AR, .03), cone(at(mix(u, f, .15), g * .012, 0, .03 * AR), at(mix(u, f, .8), 0, 0, .02), .042 * AR, .032 * AR, .016), cone(at(mix(u, f, .1), 0, 0, -.034 * AR), at(f, 0, .02, -.02 * AR), .042 * AR, .034 * AR, .016), cone(f, h, .044 * AR, .029 * AR * q.wrist, .02), cone(at(mix(f, h, .1), g * .014 * AR, 0, .012), at(mix(f, h, .62), g * .008, 0, .008), .04 * AR, .027 * AR * q.wrist, .014), cone(at(mix(f, h, .08), -g * .012 * AR, 0, -.016), at(mix(f, h, .55), 0, 0, -.012), .036 * AR, .025 * AR, .014), cone(h, at(h, 0, -.075, .02), .03 * PW, .036 * PW, .02), ell(at(h, 0, -.09, .05 * PW), .054 * PW, .032 * PW, .066 * PW, .02), ...[-1.5, -.5, .5, 1.5].map((i) => ell(at(h, i * .027 * PW, -.096, .1 * PW), .0165 * PW, .021 * PW, .034 * PW, .01))]; };
  const hind = (s) => { const g = s === 'L' ? 1 : -1, t = w('t' + s), k = w('s' + s), a = w('k' + s), o = w('p' + s), P = q.hpaw || 1; return [ell(at(mix(t, k, .35), g * .012, .02, -.012), .062 * LR, .15 * LR, .105 * LR, .03), cone(t, k, .088 * LR, .05 * LR, .03), cone(at(mix(t, k, .3), g * .02, 0, .04 * LR), at(k, 0, .03, .012), .05 * LR, .036 * LR, .016), cone(k, a, .046 * LR, .025 * LR, .02), cone(at(mix(k, a, .1), 0, 0, -.026 * LR), at(mix(k, a, .6), 0, 0, -.014), .042 * LR, .022 * LR, .014), ell(at(a, 0, 0, -.016), .021 * LR, .032 * LR, .026 * LR, .014), cone(a, o, .024 * LR, .027 * LR, .016), ell(at(o, 0, -.022, .042 * P), .042 * P, .026 * P, .056 * P, .02), ...[-1, 0, 1].map((i) => ell(at(o, i * .029 * P, -.03, .085 * P), .0165 * P, .018 * P, .03 * P, .01))]; };
  const hs = p.head * 1.04, R = b.head.matrixWorld, hp = (x, y, z) => V(x, y, z).applyMatrix4(R), headC = [cone(hp(0, .14 * hs, -.012), hp(0, .0, .05 * hs), .098 * hs, .034 * hs, .02), cone(hp(0, .02, .04 * hs), hp(0, -.045 * hs, .062 * hs), .036 * hs, .012, .02)], A = fore('L'), B = fore('R'), E = hind('L'), G = hind('R');
  return (x, y, z) => { let d = group(body, x, y, z); d = smin(d, group(headC, x, y, z), .014); d = smin(d, group(x > 0 ? A : B, x, y, z), .035); d = smin(smin(d, group(E, x, y, z), .035), group(G, x, y, z), .014); return d; };
}

function surfaceNets(f, min, max, s) {
  const nx = Math.ceil((max.x - min.x) / s) + 1, ny = Math.ceil((max.y - min.y) / s) + 1, nz = Math.ceil((max.z - min.z) / s) + 1, g = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => i + nx * (j + ny * k), B = 5, lim = s * B * .9 + .02;
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) { // blocos longe da pele são pulados
    const c = f(min.x + (I + B / 2) * s, min.y + (J + B / 2) * s, min.z + (K + B / 2) * s), far = Math.abs(c) > lim; for (let k = K; k < Math.min(nz, K + B); k++) for (let j = J; j < Math.min(ny, J + B); j++) for (let i = I; i < Math.min(nx, I + B); i++) g[id(i, j, k)] = far ? c : f(min.x + i * s, min.y + j * s, min.z + k * s);
  }
  const vi = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [], c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { c[q] = g[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (let a = 0; a < 8; a++) for (let e = 1; e < 8; e <<= 1) { const d = a | e; if (d === a) continue; if ((c[a] < 0) === (c[d] < 0)) continue; const t = c[a] / (c[a] - c[d]); x += (a & 1) + (e === 1 ? t : 0); y += (a >> 1 & 1) + (e === 2 ? t : 0); z += (a >> 2) + (e === 4 ? t : 0); n++; }
    vi[id(i, j, k)] = pos.length / 3; pos.push(min.x + (i + x / n) * s, min.y + (j + y / n) * s, min.z + (k + z / n) * s);
  }
  const quad = (a, b, c2, d, flip) => { if (a < 0 || b < 0 || c2 < 0 || d < 0) return; if (flip) idx.push(a, c2, b, b, c2, d); else idx.push(a, b, c2, b, d, c2); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = g[id(i, j, k)] < 0; if (a !== g[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j - 1, k)], vi[id(i, j, k)], !a); if (a !== g[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k - 1)], vi[id(i, j, k)], !a); if (a !== g[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i - 1, j, k)], vi[id(i, j, k)], !a); }
  return { pos, idx };
}

/* ---------- geometria completa ---------- */
const cache = {};
export function buildGeometry(ch, form) {
  const key = ch.id + form; if (cache[key]) return cache[key]; const p = ch.body, beast = form === 'beast', b = makeSkeleton(p, form), root = new THREE.Group(); root.add(b.hips); setBind(b, form); root.updateMatrixWorld(true);
  const W = (k, x = 0, y = 0, z = 0) => b[k].getWorldPosition(V()).add(V(x, y, z)), f = beast ? beastField(b, p) : humanField(b, p); let min, max; if (beast) { const q = p.beast, h = W('head'), k = .25 * Math.max(q.mass, q.armW * .8, 1); min = V(-k - .05, W('pL').y - .1, W('hips').z - .24 * q.mass); max = V(k + .05, Math.max(h.y, W('chest').y) + .3, h.z + .26); } else { const k = p.sw + .7; min = V(-k, -.03, -.2 * Math.max(1, p.thick)); max = V(k, W('head').y + .32, .32); }
  const { pos, idx } = surfaceNets(f, min, max, (p.thick > 1.2 ? .0165 : .0145) * (PHONE ? 1.3 : 1)), n = pos.length / 3, nor = [], si = [], sw = [], fl = [], mk = [], e = .005, wx = (k) => W(k);
  const hand = (s) => (beast ? [wx('h' + s), W('h' + s, 0, -.1, .06)] : [wx('h' + s), W('h' + s, s === 'L' ? .09 : -.09)]), foot = (s) => (beast ? [wx('k' + s), wx('p' + s)] : [W('k' + s, 0, -.03), W('k' + s, 0, -.055, .08)]), toe = (s) => (beast ? [W('p' + s, 0, -.02), W('p' + s, 0, -.03, .09)] : [W('p' + s, 0, 0, .02), W('p' + s, 0, 0, .08)]);
  const seg = { hips: [W('hips', 0, 0, beast ? -.06 : 0), beast ? mix(W('hips'), W('spine'), .5) : W('hips', 0, .06)], spine: [wx('spine'), wx('chest')], chest: [wx('chest'), mix(W('chest'), W('neck'), .85)], neck: [wx('neck'), wx('head')], head: [W('head', 0, .03), W('head', 0, .2, beast ? .03 : 0)] }; for (const s of ['L', 'R']) { seg['u' + s] = [wx('u' + s), wx('f' + s)]; seg['f' + s] = [wx('f' + s), wx('h' + s)]; seg['h' + s] = hand(s); seg['t' + s] = [W('t' + s, 0, -.04), wx('s' + s)]; seg['s' + s] = [wx('s' + s), wx('k' + s)]; seg['k' + s] = foot(s); seg['p' + s] = toe(s); }
  const segs = BONES.map((k) => cone(seg[k][0], seg[k][1], 0, 0));
  // fluxo por osso: [início, fim, eixo] eixo 0: (x,z), 1: (y,z), 2: (x,y)
  const ax = beast ? 2 : 0, FR = { hips: [.34, .24, ax], spine: [.2, .02, ax], chest: [0, .15, ax], neck: [.15, .22, ax], head: [.22, .5, 0], u: [.15, .45, beast ? 0 : 1], f: [.45, .75, beast ? 0 : 1], h: [.75, .92, beast ? 0 : 1], t: [.32, .76, 0], s: [.76, 1.2, 0], k: [1.2, 1.36, 0], p: [1.36, 1.45, 0] };
  const flowAt = (k, x, y, z) => { const q = segs[k], h = clamp(((x - q[1]) * q[4] + (y - q[2]) * q[5] + (z - q[3]) * q[6]) / (q[4] ** 2 + q[5] ** 2 + q[6] ** 2 + 1e-9)), nm = BONES[k], R = FR[nm] || FR[nm[0]], rx = x - q[1] - q[4] * h, ry = y - q[2] - q[5] * h, rz = z - q[3] - q[6] * h; return [R[0] + (R[1] - R[0]) * h, R[2] === 1 ? ry : rx, R[2] === 2 ? ry : rz]; };
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], g = V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); nor.push(g.x, g.y, g.z);
    const ds = segs.map((s, k) => [prim(s, x, y, z), k]).sort((a, c) => a[0] - c[0]).slice(0, 4), d0 = ds[0][0]; let sum = 0; const ws = ds.map(([d]) => { const w = Math.max(0, 1 - (d - d0) / .06) ** 2; sum += w; return w; }), F = [0, 0, 0]; let hd = 0; for (let q = 0; q < 4; q++) { si.push(ds[q][1]); sw.push(ws[q] / sum); if (ws[q] > 0) { const a = flowAt(ds[q][1], x, y, z); for (let j = 0; j < 3; j++) F[j] += a[j] * ws[q] / sum; if (ds[q][1] === 4) hd += ws[q] / sum; } } fl.push(...F); mk.push(hd, 0, 0);
  }
  const tube = (bone, pts, rad, o = {}) => { // peça afinada, rígida a um osso
    const m = b[bone].matrixWorld, bi = BONES.indexOf(bone), S = o.sides || 7, P = pts.map((q) => (o.world ? q : q.clone().applyMatrix4(m))), base = pos.length / 3, ref = o.ref ? (o.world ? o.ref.clone() : o.ref.clone().transformDirection(m)) : V(0, 0, 1), K = o.mask || [0, 0, 0];
    for (let i = 0; i < P.length; i++) { const t = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize(), u = ref.clone().addScaledVector(t, -ref.dot(t)).normalize(), v = t.clone().cross(u), [ra, rb] = Array.isArray(rad[i]) ? rad[i] : [rad[i], rad[i]]; for (let s = 0; s < S; s++) { const a = s / S * TAU, c = Math.cos(a), q = Math.sin(a), w = P[i].clone().addScaledVector(u, c * ra).addScaledVector(v, q * rb), nn = u.clone().multiplyScalar(c * rb).addScaledVector(v, q * ra).normalize(); pos.push(w.x, w.y, w.z); nor.push(nn.x, nn.y, nn.z); fl.push((o.s0 ?? .85) + (o.s1 ?? .15) * i / (P.length - 1), c * .03, q * .03); mk.push(...K); si.push(bi, 0, 0, 0); sw.push(1, 0, 0, 0); if (i) { const A = base + (i - 1) * S + s, B = base + (i - 1) * S + (s + 1) % S, C = A + S, D = B + S; idx.push(A, B, C, B, D, C); } } }
  };
  const hs = p.head; for (const s of [1, -1]) {
    // orelha: lâmina longa, reta e afiada
    const L = p.ear * (beast ? 1.08 : 1), d = beast ? V(s * .8, p.earUp * .7 + .12, -.56).normalize() : V(s * .965, p.earUp, -.2).normalize(), N = 8, pts = [], rad = []; for (let i = 0; i <= N; i++) { const t = i / N, q = (1 - t) ** 1.05 * (i === 0 ? .7 : 1); pts.push(V(s * .076 * hs, .115 * hs, -.012).addScaledVector(d, L * t).add(V(0, .018 * L * Math.sin(t * Math.PI), 0))); rad.push([Math.max(.001, p.earW * q), Math.max(.0008, .012 * q)]); } tube('head', pts, rad, { ref: V(0, 1, -.1), sides: 6, s0: .4, s1: .6, mask: [0, 0, 1] });
    const h = s > 0 ? 'hL' : 'hR', T = Math.min(1.2, p.armW || p.thick);
    if (!beast) for (let i = 0; i < 4; i++) { const z = (1.5 - i) * .0165 * T, l = (i === 0 || i === 3 ? .86 : 1) * T; tube(h, [V(0, -.07 * T, z), V(-s * .004, -.07 * T - .036 * l, z * 1.2), V(-s * .022, -.07 * T - .066 * l, z * 1.3), V(-s * .046, -.07 * T - .084 * l, z * 1.3)], [.0098 * T, .0088 * T, .0072 * T, .0016 * T], { s0: .9, s1: .1 }); }
    if (!beast) tube(h, [V(0, -.022, .022), V(-s * .012, -.052, .046 * T), V(-s * .024, -.09, .052 * T)], [.0115 * T, .0095 * T, .002]);
    if (beast) { const q = p.beast, K = [0, 1, 0], c = q.claw; for (const i of [-1.5, -.5, .5, 1.5]) { const x = i * .027 * q.paw, z = .118 * q.paw, y = -.088; tube(h, [V(x, y, z), V(x * 1.2, y + .03 * c, z + .05 * c), V(x * 1.34, y - .004 * c, z + .115 * c), V(x * 1.4, y - .062, z + .15 * c)], [.0135 * c, .0125 * c, .0085 * c, .0005], { sides: 6, mask: K }); } tube(h, [V(-s * .03 * q.paw, -.05, .03), V(-s * .055 * q.paw, -.055, .07), V(-s * .06 * q.paw, -.1, .11)], [.011 * c, .008 * c, .0005], { sides: 5, mask: K }); const P = q.hpaw || 1; for (const i of [-1, 0, 1]) { const x = i * .029 * P; tube(s > 0 ? 'pL' : 'pR', [V(x, -.026, .1 * P), V(x * 1.2, -.008, .135 * P), V(x * 1.3, -.05, .175 * P)], [.0115, .009, .0005], { sides: 5, mask: K }); } }
  }
  if (beast) { // cauda curta e crina
    const q = p.beast, H = W('hips'); tube('hips', [at(H, 0, .06 * q.mass, -.07), at(H, 0, .04, -.15 * q.mass), at(H, 0, -.08, -.21 * q.mass), at(H, 0, -.24, -.23 * q.mass)], [[.045 * q.mass, .03], [.036 * q.mass, .022], [.022, .014], [.001, .001]], { world: true, ref: V(1, 0, 0), sides: 6, s0: .4, s1: .7 });
    const spine = [W('head', 0, .02, -.05), W('neck'), mix(W('chest'), W('neck'), .4), W('chest'), W('spine')], bones = ['neck', 'neck', 'chest', 'chest', 'spine']; if (q.mane) for (let r = 0; r < q.mane; r++) { const t = r / (q.mane - 1) * 3.9, i = Math.min(3, t | 0), c = mix(spine[i], spine[i + 1], t - i), k = Math.sin((r + 1.2) / (q.mane + .6) * Math.PI) ** .7; for (const x of q.row) { const l = q.spike * k * (x ? .72 : 1), y0 = .075 * q.mass, o = V(x * .075 * q.mass, 1, -.95 - .25 * r / q.mane).normalize(), a = at(c, x * .062 * q.mass, y0 - Math.abs(x) * .03 * q.mass, 0); tube(bones[i], [a, a.clone().addScaledVector(o, l * .45).add(V(0, .012, 0)), a.clone().addScaledVector(o, l).add(V(x * .03, .05 * l / .2, -.02))], [[.042 * q.mass * (.6 + .5 * k), .026], [.026 * q.mass, .016], [.0006, .0006]], { world: true, ref: V(0, .5, 1), sides: 5, s0: .3, s1: .8, mask: [0, .0, 1] }); } }
  }
  const geo = new THREE.BufferGeometry(), F32 = THREE.Float32BufferAttribute; geo.setAttribute('position', new F32(pos, 3)); geo.setAttribute('normal', new F32(nor, 3)); geo.setAttribute('aMk', new F32(mk, 3)); geo.setAttribute('aFl', new F32(fl, 3)); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new F32(sw, 4)); geo.setIndex(idx); geo.boundingSphere = new THREE.Sphere(V(0, 1, 0), 3); return (cache[key] = geo);
}

export class Body {
  // forms: quais malhas criar. As telas de menu só precisam da humanoide.
  constructor(ch, forms = ['human']) {
    this.ch = ch; this.root = new THREE.Group(); this.inner = new THREE.Group(); this.root.add(this.inner); const look = { ...ch.look, dark: ch.fx.dark };
    this.mat = manaMaterial(look); this.amat = auraMaterial(ch.fx, ch.look); this.omat = outlineMaterial(ch.fx.dark ? '#8f8b9e' : ch.look.deep, ch.fx.dark ? .0052 : .0065); this.wmat = manaMaterial(ch.style === 'bow' ? { ...look, deep: '#d98d0c', base: '#ffd04a' } : look, { side: THREE.DoubleSide, rigid: 1 }); this.mats = [this.mat, this.omat, this.amat, this.wmat]; this.f = {}; this.ft = Math.random() * 9; this.en = 0; this.vel = V();
    const MD = this.model = MODEL[ch.id]; this.matB = this.mat; if (MD) { this.mat.dispose(); this.mat = manaMaterial(look, { model: MD.human }); this.matB = manaMaterial(look, { model: MD.beast }); this.mats[0] = this.mat; this.mats.push(this.matB); this.omat.uniforms.uC.value.set(look.rim).multiplyScalar(ch.fx.dark ? .5 : .85); this.omat.uniforms.uW.value = ch.fx.dark ? .0026 : .0034; this.amat.uniforms.uPow.value = .5; }
    for (const form of forms) {
      const M = MD?.[form], b = makeSkeleton(ch.body, form, M), g = new THREE.Group(); this.inner.add(g); g.add(b.hips); setBind(b, form, M); this.inner.updateMatrixWorld(true); const skel = new THREE.Skeleton(BONES.map((n) => b[n])), geo = M ? M.geo : buildGeometry(ch, form), F = this.f[form] = { b, g, skel, ank: M?.ank ?? .085, sole: M?.sole ?? (form === 'beast' ? .048 : .085), toe: M?.toe ?? .15, hand: M?.hand ?? .125, fix: M?.fix, rest: { hL: 0, hR: 0 } }; for (const n in F.rest) F.rest[n] = [this.inner.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(b[n].getWorldQuaternion(new THREE.Quaternion())), b[n].getWorldPosition(V()).y, ...[.04, .27].map((z) => { const w = b[n].getWorldPosition(V()); return b[n].worldToLocal(V(w.x, 0, w.z + z)); })]; // apoio original das patas
      for (const [k, m] of [['mesh', form === 'beast' ? this.matB : this.mat], ['outline', this.omat], ['aura', this.amat]]) { const s = new THREE.SkinnedMesh(geo, m); s.bind(skel, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = k === 'mesh'; if (k === 'aura') s.renderOrder = 4; g.add(s); F[k] = s; }
      for (const n of BONES) b[n].rotation.set(0, 0, 0); g.visible = false;
    }
    this.weapons = makeWeapons(ch, this.wmat, this.f.human.b, !!MD, MD?.human.grip); this.weapon = this.weapons[0]; this.hand = ch.style === 'bow' ? 'hL' : 'hR'; this.inner.scale.setScalar(ch.body.h); this.setForm(forms[0]);
  }
  setForm(n) { if (!this.f[n]) n = 'human'; this.form = n; for (const k in this.f) this.f[k].g.visible = k === n; const F = this.f[n]; this.dim = F; this.b = F.b; this.mesh = F.mesh; this.outline = F.outline; this.aura = F.aura; }
  set(name, v) { for (const m of this.mats) if (m.uniforms[name]) m.uniforms[name].value = v; }
  // en: 0 parado, 1 correndo, 2 dash. O tempo do fluxo é acumulado, então acelera sem saltos.
  flow(dt, en, vel, drag = .012) { this.en += (en - this.en) * (1 - Math.exp(-(en > this.en ? 14 : 4) * dt)); this.ft += dt * (.8 + this.en * 1.9); if (vel) this.vel.lerp(vel, 1 - Math.exp(-13 * dt)); else this.vel.multiplyScalar(Math.exp(-6 * dt)); for (const m of this.mats) { const u = m.uniforms; u.uFt.value = this.ft; u.uEn.value = this.en; u.uVel.value.copy(this.vel); u.uDrag.value = m === this.wmat ? 0 : drag; } }
  surface(out) { const n = this.mesh.geometry.attributes.position.count, i = Math.random() * n | 0; this.mesh.getVertexPosition(i, out); return out.applyMatrix4(this.mesh.matrixWorld); } // ponto aleatório da pele
  dispose() { for (const k in this.f) this.f[k].skel.dispose(); for (const w of this.weapons) { w.traverse((o) => { o.geometry?.dispose(); }); w.userData.edge?.dispose(); } this.root.removeFromParent(); for (const m of this.mats) m.dispose(); }
}
