// Poses em graus. Braço em repouso aponta para baixo; rx negativo leva o membro para a frente.
import * as THREE from 'three';
import { BONES } from './body.js';
import { V, D2R, TAU, clamp, lerp, damp, smooth } from './util.js';

const P = {};
const def = (n, o) => (P[n] = o);
export const mirror = (p) => { const o = {}; for (const k in p) { const v = p[k]; if (!Array.isArray(v)) { o[k] = v; continue; } const nk = k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') && k.length === 2 ? k.slice(0, -1) + 'L' : k; o[nk] = [v[0], -v[1], -v[2]]; } return o; };

const LUNGE = { tL: [-68, 6, 6], sL: [62, 0, 0], tR: [34, -22, -10], sR: [22, 0, 0] };
const WIDE = { tL: [-42, 14, 16], sL: [58, 0, 0], tR: [6, -28, -20], sR: [36, 0, 0] };
def('idle_katana', { hips: [10, -38, 0], spine: [8, 6, 0], chest: [6, 14, 0], neck: [-6, 6, 0], head: [-12, 12, 0], uR: [18, -20, -38], fR: [-48, 0, 0], hR: [52, 0, 0], uL: [-42, 0, 14], fL: [-78, 0, 0], hL: [0, 0, 0], tL: [-46, 24, 10], sL: [56, 0, 0], tR: [14, -20, -14], sR: [40, 0, 0] });
def('idle_bow', { hips: [4, -56, 0], spine: [2, 8, 0], chest: [0, 18, 0], neck: [0, 8, 0], head: [-6, 20, 0], uL: [-34, 10, 24], fL: [-40, 0, 0], hL: [8, 0, 0], uR: [-8, 0, -20], fR: [-74, 0, 0], tL: [-26, 34, 8], sL: [26, 0, 0], tR: [6, -8, -12], sR: [20, 0, 0] });
def('idle_fists', { hips: [6, -22, 0], spine: [8, 4, 0], chest: [12, 8, 0], neck: [-8, 4, 0], head: [-14, 6, 0], uR: [6, -6, -38], fR: [-44, 0, 0], hR: [0, 0, 0], uL: [-20, 10, 38], fL: [-54, 0, 0], hL: [0, 0, 0], tL: [-34, 24, 22], sL: [44, 0, 0], tR: [2, -26, -26], sR: [32, 0, 0] });
def('idle_sickle', { hips: [4, -34, 4], spine: [-2, 8, -4], chest: [-4, 14, 2], neck: [2, 6, 0], head: [-2, 10, -4], uR: [14, -10, -34], fR: [-26, 0, 0], hR: [30, 0, 0], uL: [-22, 10, 38], fL: [-30, 0, 0], hL: [30, 0, 0], tL: [-26, 26, 4], sL: [24, 0, 0], tR: [8, -6, -4], sR: [16, 0, 0] });
// golpes de braço direito
def('h_w', { hips: [8, -34, 0], spine: [6, -18, 0], chest: [4, -34, 0], neck: [0, 24, 0], head: [-6, 36, 0], uR: [0, -34, -92], fR: [-62, 0, 0], hR: [20, 0, 0], uL: [-58, 0, 12], fL: [-62, 0, 0], ...WIDE });
def('h_s', { hips: [12, 24, 0], spine: [8, 16, 0], chest: [8, 30, 0], neck: [0, -20, 0], head: [-8, -30, 0], uR: [0, 64, -88], fR: [-8, 0, 0], hR: [66, 0, 0], uL: [40, 0, 40], fL: [-50, 0, 0], ...LUNGE });
def('h_f', { hips: [16, 36, 0], spine: [8, 20, 0], chest: [10, 36, 0], neck: [0, -28, 0], head: [-10, -38, 0], uR: [6, 122, -74], fR: [-34, 0, 0], hR: [50, 0, 0], uL: [46, 0, 46], fL: [-40, 0, 0], ...LUNGE });
def('b_w', { hips: [10, 22, 0], spine: [6, 14, 0], chest: [6, 32, 0], neck: [0, -20, 0], head: [-8, -28, 0], uR: [-10, 118, -66], fR: [-88, 0, 0], hR: [10, 0, 0], uL: [24, 0, 34], fL: [-60, 0, 0], ...WIDE });
def('b_s', { hips: [10, -20, 0], spine: [6, -14, 0], chest: [4, -26, 0], neck: [0, 18, 0], head: [-6, 26, 0], uR: [0, 28, -88], fR: [-6, 0, 0], hR: [66, 0, 0], uL: [-40, 0, 30], fL: [-70, 0, 0], ...mirror(LUNGE) });
def('b_f', { hips: [10, -34, 0], spine: [6, -20, 0], chest: [4, -34, 0], neck: [0, 24, 0], head: [-6, 36, 0], uR: [0, -40, -84], fR: [-14, 0, 0], hR: [60, 0, 0], uL: [-50, 0, 24], fL: [-60, 0, 0], ...mirror(LUNGE) });
def('o_w', { hips: [-10, -14, 0], spine: [-14, -4, 0], chest: [-16, -8, 0], neck: [10, 0, 0], head: [10, 14, 0], uR: [-206, 0, 10], fR: [-58, 0, 0], hR: [-6, 0, 0], uL: [-120, 0, 16], fL: [-50, 0, 0], ...WIDE });
def('o_s', { hips: [26, 8, 0], spine: [18, 4, 0], chest: [22, 6, 0], neck: [-12, 0, 0], head: [-24, 0, 0], uR: [-72, 0, 6], fR: [-6, 0, 0], hR: [44, 0, 0], uL: [30, 0, 26], fL: [-40, 0, 0], ...LUNGE });
def('o_f', { hips: [32, 12, 0], spine: [22, 6, 0], chest: [28, 10, 0], neck: [-16, 0, 0], head: [-34, 0, 0], uR: [-30, 0, 14], fR: [-8, 0, 0], hR: [56, 0, 0], uL: [46, 0, 30], fL: [-40, 0, 0], ...LUNGE });
def('u_w', { hips: [22, -30, 0], spine: [16, -10, 0], chest: [16, -24, 0], neck: [-10, 18, 0], head: [-24, 28, 0], uR: [40, 0, -24], fR: [-12, 0, 0], hR: [60, 0, 0], uL: [-50, 0, 16], fL: [-60, 0, 0], tL: [-84, 10, 14], sL: [96, 0, 0], tR: [-14, -24, -18], sR: [78, 0, 0] });
def('u_s', { hips: [-6, 20, 0], spine: [-12, 10, 0], chest: [-16, 18, 0], neck: [0, -10, 0], head: [-4, -20, 0], uR: [-152, 0, 14], fR: [-10, 0, 0], hR: [40, 0, 0], uL: [30, 0, 30], fL: [-40, 0, 0], tL: [-50, 6, 6], sL: [40, 0, 0], tR: [26, -10, -8], sR: [10, 0, 0] });
def('t_w', { hips: [6, -48, 0], spine: [4, -12, 0], chest: [4, -24, 0], neck: [0, 24, 0], head: [-6, 44, 0], uR: [46, 0, -30], fR: [-104, 0, 0], hR: [58, 0, 0], uL: [-74, 0, 0], fL: [-14, 0, 0], ...WIDE });
def('t_s', { hips: [18, 26, 0], spine: [10, 12, 0], chest: [10, 26, 0], neck: [-4, -20, 0], head: [-14, -30, 0], uR: [-92, -22, -8], fR: [-4, 0, 0], hR: [84, 0, 0], uL: [50, 0, 24], fL: [-24, 0, 0], ...LUNGE, tL: [-82, 4, 6], sL: [72, 0, 0] });
def('spin', { hips: [6, 0, 0], spine: [6, 0, 0], chest: [4, 0, 0], head: [-8, 0, 0], uR: [0, 10, -94], fR: [-4, 0, 0], hR: [78, 0, 0], uL: [0, -10, 94], fL: [-14, 0, 0], tL: [-30, 0, 12], sL: [46, 0, 0], tR: [10, 0, -8], sR: [22, 0, 0] });
def('kick', { plant: 0, hips: [-16, 60, 0], spine: [-6, -14, 0], chest: [0, -20, 0], neck: [0, -10, 0], head: [0, -20, 0], uR: [-30, 0, -30], fR: [-80, 0, 0], uL: [-20, 0, 40], fL: [-60, 0, 0], tR: [-96, 0, -44], sR: [6, 0, 0], tL: [4, 0, 6], sL: [18, 0, 0] });
def('throw_w', { hips: [4, -40, 0], chest: [-4, -30, 0], head: [0, 50, 0], uL: [-40, -50, 90], fL: [-90, 0, 0], uR: [10, 0, -30], fR: [-50, 0, 0], ...WIDE });
def('throw_s', { hips: [16, -10, 0], spine: [6, -10, 0], chest: [10, -34, 0], head: [-10, 40, 0], uL: [-88, -6, 20], fL: [-4, 0, 0], hL: [-20, 0, 0], uR: [40, 0, -40], fR: [-40, 0, 0], ...LUNGE });
def('draw', { hips: [2, -72, 0], spine: [0, -6, 0], chest: [-2, -8, 0], neck: [0, 34, 0], head: [-4, 46, 0], uL: [0, 6, 88], fL: [0, 0, 0], hL: [0, 0, 0], uR: [0, 34, -96], fR: [-138, 0, 0], tL: [-30, 50, 14], sL: [26, 0, 0], tR: [12, -8, -16], sR: [20, 0, 0], bow: 1 });
def('draw_up', { hips: [-8, -72, 0], spine: [-4, -6, 0], chest: [-6, -8, 14], neck: [0, 34, 0], head: [-14, 46, 0], uL: [0, 6, 112], fL: [0, 0, 0], uR: [0, 34, -80], fR: [-138, 0, 0], tL: [-20, 40, 14], sL: [50, 0, 0], tR: [12, -8, -10], sR: [60, 0, 0], bow: 1 });
def('raise', { hips: [-4, 0, 0], spine: [-8, 0, 0], chest: [-12, 0, 0], neck: [-6, 0, 0], head: [-20, 0, 0], uR: [-170, 0, -16], fR: [-14, 0, 0], hR: [0, 0, 0], uL: [-170, 0, 16], fL: [-14, 0, 0], tL: [-14, 10, 10], sL: [20, 0, 0], tR: [6, -10, -10], sR: [14, 0, 0] });
def('block', { hips: [10, -22, 0], spine: [8, 0, 0], chest: [8, 8, 0], neck: [0, 6, 0], head: [-14, 8, 0], uR: [-72, 38, -26], fR: [-76, 0, 0], hR: [10, 0, 40], uL: [-76, -30, 20], fL: [-86, 0, 0], tL: [-46, 14, 14], sL: [60, 0, 0], tR: [0, -24, -18], sR: [44, 0, 0] });
def('charge', { hips: [10, 0, 0], spine: [4, 0, 0], chest: [-6, 0, 0], head: [-6, 0, 0], uR: [22, 0, -44], fR: [-44, 0, 0], uL: [22, 0, 44], fL: [-44, 0, 0], tL: [-34, 26, 22], sL: [58, 0, 0], tR: [-34, -26, -22], sR: [58, 0, 0] });
def('roar', { hips: [-14, 0, 0], spine: [-18, 0, 0], chest: [-22, 0, 0], neck: [-12, 0, 0], head: [-34, 0, 0], uR: [30, 0, -78], fR: [-40, 0, 0], uL: [30, 0, 78], fL: [-40, 0, 0], tL: [-36, 26, 24], sL: [54, 0, 0], tR: [-36, -26, -24], sR: [54, 0, 0] });
def('hit1', { hips: [-16, 20, 0], spine: [-14, 8, 0], chest: [-18, 18, 0], neck: [-6, 0, 0], head: [-24, 10, 0], uR: [30, 0, -50], fR: [-50, 0, 0], uL: [-20, 0, 56], fL: [-70, 0, 0], tL: [-26, 0, 10], sL: [40, 0, 0], tR: [20, 0, -12], sR: [30, 0, 0] });
def('hit2', { hips: [26, -16, 0], spine: [18, -10, 0], chest: [16, -14, 0], neck: [10, 0, 0], head: [16, -14, 0], uR: [-50, 0, -20], fR: [-60, 0, 0], uL: [-40, 0, 24], fL: [-70, 0, 0], tL: [-40, 0, 10], sL: [40, 0, 0], tR: [6, 0, -12], sR: [36, 0, 0] });
def('air', { hips: [-64, 0, 0], spine: [-10, 0, 0], chest: [-12, 0, 0], head: [-10, 0, 0], uR: [-60, 0, -60], fR: [-30, 0, 0], uL: [-60, 0, 60], fL: [-30, 0, 0], tL: [-46, 0, 14], sL: [40, 0, 0], tR: [-24, 0, -12], sR: [50, 0, 0], fly: 1 });
def('down', { hips: [-88, 0, 0], spine: [2, 0, 0], chest: [2, 0, 0], head: [6, 20, 0], uR: [-10, 0, -70], fR: [-20, 0, 0], uL: [-20, 0, 60], fL: [-30, 0, 0], tL: [-14, 0, 14], sL: [24, 0, 0], tR: [2, 0, -10], sR: [8, 0, 0], lie: 1 });
def('getup', { hips: [34, 0, 0], spine: [20, 0, 0], chest: [14, 0, 0], head: [-10, 0, 0], uR: [-70, 0, -20], fR: [-20, 0, 0], uL: [-50, 0, 20], fL: [-40, 0, 0], tL: [-100, 0, 12], sL: [110, 0, 0], tR: [-30, 0, -10], sR: [110, 0, 0] });
def('jump', { hips: [12, 0, 0], spine: [6, 0, 0], chest: [4, 0, 0], head: [-14, 0, 0], uR: [30, 0, -40], fR: [-40, 0, 0], uL: [30, 0, 40], fL: [-40, 0, 0], tL: [-74, 0, 6], sL: [88, 0, 0], tR: [-6, 0, -6], sR: [50, 0, 0], fly: 1 });
def('fall', { hips: [8, 0, 0], spine: [2, 0, 0], chest: [0, 0, 0], head: [6, 0, 0], uR: [-10, 0, -86], fR: [-30, 0, 0], uL: [-10, 0, 86], fL: [-30, 0, 0], tL: [-40, 0, 8], sL: [40, 0, 0], tR: [4, 0, -8], sR: [30, 0, 0], fly: 1 });
def('dash', { hips: [48, 0, 0], spine: [8, 0, 0], chest: [4, 0, 0], neck: [-16, 0, 0], head: [-34, 0, 0], uR: [62, 0, -22], fR: [-10, 0, 0], hR: [80, 0, 0], uL: [62, 0, 22], fL: [-10, 0, 0], tL: [-96, 0, 4], sL: [84, 0, 0], tR: [-10, 0, -4], sR: [40, 0, 0] });
def('win', { hips: [-2, 14, 0], spine: [-4, 0, 0], chest: [-8, -6, 0], neck: [-2, 0, 0], head: [-10, -10, 0], uR: [-10, 0, -34], fR: [-30, 0, 0], hR: [40, 0, 0], uL: [10, 0, 30], fL: [-100, 0, 0], tL: [-8, 8, 8], sL: [8, 0, 0], tR: [4, -10, -10], sR: [6, 0, 0] });
def('spike', { hips: [30, 0, 0], spine: [10, 0, 0], chest: [10, 0, 0], head: [-20, 0, 0], uR: [-120, 0, -6], fR: [-60, 0, 0], hR: [120, 0, 0], uL: [-120, 0, 6], fL: [-60, 0, 0], tL: [-80, 0, 10], sL: [100, 0, 0], tR: [-40, 0, -10], sR: [100, 0, 0], fly: 1 });
// punhos, foices e parede
def('stand', { hips: [0, 0, 0], uR: [4, 0, -28], fR: [-10, 0, 0], uL: [4, 0, 28], fL: [-10, 0, 0], tL: [-2, 8, 9], sL: [4, 0, 0], tR: [-2, -8, -9], sR: [4, 0, 0] });
def('p_w', { hips: [8, -36, 0], spine: [6, -14, 0], chest: [6, -28, 0], neck: [0, 22, 0], head: [-8, 38, 0], uR: [38, 0, -34], fR: [-112, 0, 0], uL: [-70, 0, 14], fL: [-84, 0, 0], ...WIDE });
def('p_s', { hips: [18, 28, 0], spine: [10, 14, 0], chest: [10, 30, 0], neck: [-4, -22, 0], head: [-14, -32, 0], uR: [-96, -18, -6], fR: [-2, 0, 0], uL: [34, 0, 34], fL: [-96, 0, 0], ...LUNGE, tL: [-80, 4, 8], sL: [70, 0, 0] });
def('p_f', { hips: [22, 42, 0], spine: [10, 18, 0], chest: [12, 36, 0], neck: [-4, -28, 0], head: [-14, -40, 0], uR: [-92, 14, -4], fR: [-6, 0, 0], uL: [42, 0, 40], fL: [-90, 0, 0], ...LUNGE, tL: [-84, 4, 8], sL: [74, 0, 0] });
def('d_w', { hips: [-16, 0, 0], spine: [-16, 0, 0], chest: [-18, 0, 0], neck: [8, 0, 0], head: [10, 0, 0], uR: [-196, 0, -12], fR: [-54, 0, 0], uL: [-196, 0, 12], fL: [-54, 0, 0], ...WIDE });
def('d_s', { hips: [34, 0, 0], spine: [22, 0, 0], chest: [26, 0, 0], neck: [-14, 0, 0], head: [-30, 0, 0], uR: [-78, 0, 8], fR: [-8, 0, 0], uL: [-78, 0, -8], fL: [-8, 0, 0], ...LUNGE });
def('d_f', { hips: [42, 0, 0], spine: [26, 0, 0], chest: [30, 0, 0], neck: [-18, 0, 0], head: [-38, 0, 0], uR: [-46, 0, 2], fR: [-10, 0, 0], uL: [-46, 0, -2], fL: [-10, 0, 0], tL: [-88, 16, 14], sL: [84, 0, 0], tR: [-30, -20, -14], sR: [70, 0, 0] });
def('x_w', { hips: [-6, 0, 0], spine: [-10, 0, 0], chest: [-14, 0, 0], neck: [4, 0, 0], head: [2, 0, 0], uR: [0, -44, -104], fR: [-36, 0, 0], hR: [30, 0, 0], uL: [0, 44, 104], fL: [-36, 0, 0], hL: [30, 0, 0], ...WIDE });
def('x_s', { hips: [22, 0, 0], spine: [14, 0, 0], chest: [16, 0, 0], neck: [-8, 0, 0], head: [-20, 0, 0], uR: [0, 74, -84], fR: [-10, 0, 0], hR: [62, 0, 0], uL: [0, -74, 84], fL: [-10, 0, 0], hL: [62, 0, 0], ...LUNGE });
def('x_f', { hips: [30, 0, 0], spine: [18, 0, 0], chest: [20, 0, 0], neck: [-10, 0, 0], head: [-26, 0, 0], uR: [0, 122, -70], fR: [-40, 0, 0], hR: [40, 0, 0], uL: [0, -122, 70], fL: [-40, 0, 0], hL: [40, 0, 0], ...LUNGE });
def('tuck', { hips: [24, 0, 0], spine: [22, 0, 0], chest: [20, 0, 0], neck: [10, 0, 0], head: [8, 0, 0], uR: [-46, 0, -30], fR: [-80, 0, 0], uL: [-46, 0, 30], fL: [-80, 0, 0], tL: [-112, 0, 8], sL: [118, 0, 0], tR: [-96, 0, -8], sR: [112, 0, 0], fly: 1 });
def('leap', { hips: [34, 0, 0], spine: [-6, 0, 0], chest: [-12, 0, 0], neck: [-6, 0, 0], head: [-20, 0, 0], uR: [56, 0, -34], fR: [-16, 0, 0], hR: [70, 0, 0], uL: [-64, 0, 34], fL: [-30, 0, 0], tL: [-92, 0, 8], sL: [70, 0, 0], tR: [30, 0, -8], sR: [26, 0, 0], fly: 1 });
def('cling_w', { hips: [10, 0, 0], spine: [-6, 0, 0], chest: [-8, 0, 0], head: [-24, 0, 0], uR: [-150, 0, -34], fR: [-46, 0, 0], uL: [-120, 0, 38], fL: [-60, 0, 0], tL: [-96, 20, 20], sL: [106, 0, 0], tR: [-52, -20, -20], sR: [96, 0, 0], fly: 1 });
// ---- forma bestial: ângulos no mundo (0 = vertical, negativo = para a frente), convertidos para cada junta
const Q4 = ({ pit = 86, sp = -4, ch = 4, nk = 6, hw = 34, y = 0, hy = 0, r = 0, L = [18, -32, 0], R = [18, -32, 0], lz = 5, rz = -5, ly = 0, ry = 0, l = [-35, 38, -12], q = [-35, 38, -12], tz = 4, ...x }) => { const a = pit + sp + ch; return { hips: [pit, y, r], spine: [sp, -y * .4, 0], chest: [ch, -y * .4, 0], neck: [nk, hy * .5, 0], head: [hw - a - nk, hy * .5, 0], uL: [L[0] - a, ly, lz], fL: [L[1] - L[0], 0, 0], hL: [L[2] - L[1], 0, 0], uR: [R[0] - a, ry, rz], fR: [R[1] - R[0], 0, 0], hR: [R[2] - R[1], 0, 0], tL: [l[0] - pit, 6, tz], sL: [l[1] - l[0], 0, 0], kL: [l[2] - l[1], 0, 0], pL: [-l[2], 0, 0], tR: [q[0] - pit, -6, -tz], sR: [q[1] - q[0], 0, 0], kR: [q[2] - q[1], 0, 0], pR: [-q[2], 0, 0], hands: 1, ...x }; };
const FLY = { hands: 0, fly: 1 };
def('idle_beast', Q4({ pit: 84, nk: 16, hw: 38, L: [2, -44, 0], R: [30, -22, 0], l: [-44, 44, -10], q: [-24, 46, 2], lz: 9, rz: -9, tz: 7 }));
const HB = { l: [-62, 44, -14], q: [-6, 62, 16], tz: 10, hands: 0 };
def('c_w', Q4({ pit: 50, sp: -10, ch: -8, nk: 4, hw: 8, y: -18, hy: 20, R: [-168, -214, -190], rz: -34, L: [10, -34, 0], ...HB }));
def('c_s', Q4({ pit: 66, sp: 2, ch: 6, nk: -6, hw: 24, y: 22, hy: -20, R: [-62, -52, -30], ry: 34, rz: 16, L: [40, -6, 20], ...HB }));
def('c_x', Q4({ pit: 68, sp: 4, ch: 8, nk: -8, hw: 26, L: [-56, -50, -30], R: [-56, -50, -30], ly: -40, ry: 40, lz: -10, rz: 10, ...HB }));
def('c_o', Q4({ pit: 26, sp: -12, ch: -12, nk: 0, hw: -6, L: [-190, -232, -200], R: [-190, -232, -200], lz: 26, rz: -26, ...HB }));
def('pounce', Q4({ pit: 82, sp: -10, ch: -10, nk: 0, hw: 10, L: [-96, -86, -60], R: [-88, -78, -50], l: [40, 62, 70], q: [30, 60, 64], lz: 10, rz: -10, ...FLY }));
def('cling', Q4({ pit: 40, sp: 6, ch: 8, nk: 0, hw: 30, L: [-84, -120, -70], R: [-84, -120, -70], l: [-90, 20, -40], q: [-90, 20, -40], lz: 20, rz: -20, tz: 22, ...FLY }));
def('B_jump', Q4({ pit: 74, sp: 6, ch: 4, nk: -4, hw: 14, L: [-50, -110, -40], R: [-36, -100, -30], l: [10, 70, 40], q: [24, 80, 54], ...FLY }));
def('B_fall', Q4({ pit: 92, sp: -8, ch: -4, nk: -10, hw: 24, L: [-30, -44, -10], R: [-18, -36, 0], l: [-30, 40, 0], q: [-14, 52, 10], ...FLY }));
def('B_leap', Q4({ pit: 80, sp: -12, ch: -10, nk: 0, hw: 10, L: [-84, -78, -50], R: [-76, -70, -44], l: [44, 66, 74], q: [34, 62, 66], ...FLY }));
def('B_tuck', Q4({ pit: 90, sp: 26, ch: 24, nk: 10, hw: 90, L: [-10, -120, -60], R: [-10, -120, -60], l: [-96, 30, -50], q: [-96, 30, -50], ...FLY }));
def('B_dash', P.pounce); def('B_block', Q4({ pit: 62, sp: 10, ch: 10, nk: 0, hw: 46, L: [-58, -118, -80], R: [-58, -118, -80], ly: -30, ry: 30, l: [-52, 48, -8], q: [-20, 56, 8], hands: 0 }));
def('B_charge', Q4({ pit: 78, sp: 8, ch: 6, nk: 4, hw: 38, L: [26, -20, 0], R: [26, -20, 0], lz: 18, rz: -18, l: [-50, 50, -8], q: [-50, 50, -8], tz: 16 }));
def('B_roar', Q4({ pit: 40, sp: -16, ch: -14, nk: -14, hw: -34, L: [-30, -70, -20], R: [-30, -70, -20], lz: 62, rz: -62, ...HB, l: [-52, 48, -8], q: [-34, 56, 2], tz: 16 }));
def('B_win', P.B_roar); def('B_hit1', Q4({ pit: 66, sp: -14, ch: -12, nk: -10, hw: -14, r: 10, L: [-40, -90, -30], R: [10, -50, 0], hands: 0 })); def('B_hit2', Q4({ pit: 92, sp: 12, ch: 8, nk: 14, hw: 70, r: -8, L: [30, -20, 10], R: [0, -60, 0] }));
def('B_air', Q4({ pit: 30, sp: -14, ch: -14, nk: -10, hw: -40, L: [-80, -110, -80], R: [-60, -100, -70], lz: 50, rz: -50, l: [-60, 0, -30], q: [-30, 30, 0], tz: 24, ...FLY })); def('B_down', { ...Q4({ pit: 96, sp: 4, ch: 0, nk: 0, hw: 96, r: 70, L: [-40, -70, -40], R: [-60, -80, -50], l: [-30, 10, -10], q: [-50, 0, -20] }), lie: 1, hands: 0 }); def('B_getup', Q4({ pit: 92, sp: 6, ch: 6, nk: 6, hw: 50, L: [50, -40, 0], R: [40, -50, 0], l: [-70, 60, -10], q: [-60, 64, -6] }));
def('B_kick', Q4({ pit: 100, sp: -10, ch: -6, nk: -10, hw: 30, L: [0, -20, 0], R: [10, -14, 0], l: [70, 84, 90], q: [58, 80, 84], tz: 10 })); def('B_spin', Q4({ pit: 80, sp: 0, ch: 0, nk: 0, hw: 20, L: [-40, -50, -30], R: [-40, -50, -30], lz: 70, rz: -70, hands: 0 }));
def('g_w', Q4({ pit: 74, sp: 8, ch: 10, nk: 0, hw: 40, L: [-44, -40, -20], R: [-44, -40, -20], lz: 24, rz: -24, ...HB })); def('g_l', Q4({ pit: 16, sp: -8, ch: -10, nk: 4, hw: 0, L: [-172, -196, -180], R: [-172, -196, -180], lz: 14, rz: -14, ...HB })); def('g_t', Q4({ pit: 72, sp: 8, ch: 10, nk: -6, hw: 24, L: [-78, -74, -50], R: [-78, -74, -50], ...HB }));
export const POSES = P;
for (const k of ['h_w', 'h_s', 'h_f', 'b_w', 'b_s', 'b_f', 'o_w', 'o_s', 'o_f', 'u_w', 'u_s', 't_w', 't_s', 'kick', 'c_w', 'c_s', 'p_w', 'p_s', 'p_f']) P[k + 'm'] = mirror(P[k]);
P.idle_beast.rest = P.B_charge.rest = 1; // patas da frente apoiadas
export const getPose = (n, beast) => (beast && P['B_' + n]) || P[n];

// corridas procedurais
function runPose(ph, sp, style) {
  const o = { plant: 0 }, s = Math.sin(ph), c = Math.cos(ph), A = lerp(24, 54, sp), lean = lerp(8, style === 'fists' ? 28 : 42, sp);
  const leg = (s, c) => [[-16 * sp - lean * .75 - A * s, 0, 0], [14 + 30 * sp + 66 * Math.max(0, c) * (.4 + .6 * sp), 0, 0]];
  const l = leg(s, c), r = leg(-s, -c);
  const s2 = Math.sin(ph * 2 + .6), wv = Math.sin(ph - .7); o.hips = [lean + s2 * 3, s * 12, c * 4]; o.spine = [5 + s2 * 3.5, -s * 8, -c * 3.5]; o.chest = [2 + Math.sin(ph * 2 - .3) * 4, -wv * 12, -c * 3]; o.neck = [-10 * sp, wv * 5, 0]; o.head = [-lean * .72 - s2 * 3, wv * 8, c * 2]; o.lift = (.5 + .5 * Math.sin(ph * 2 + .9)) * .1 * sp;
  o.tL = l[0]; o.sL = l[1]; o.tR = r[0]; o.sR = r[1];
  if (style === 'katana') { o.uR = [48 + s * 9, 0, -24 + c * 6]; o.fR = [-14 + wv * 10, 0, 0]; o.hR = [80, 0, 0]; o.uL = [48 - s * 9, 0, 24 + c * 6]; o.fL = [-14 - wv * 10, 0, 0]; o.hL = [20 + s2 * 12, 0, 0]; }
  else if (style === 'bow') { o.uL = [20 + s * 14, 0, 30]; o.fL = [-30, 0, 0]; o.hL = [50, 0, 0]; o.uR = [-s * 46 - 10, 0, -14]; o.fR = [-80, 0, 0]; }
  else if (style === 'fists') { o.uR = [s * 52 - 4, 0, -26]; o.fR = [-74 + wv * 14, 0, 0]; o.uL = [-s * 52 - 4, 0, 26]; o.fL = [-74 - wv * 14, 0, 0]; }
  else { o.uR = [50 + s * 10, 0, -34 + c * 7]; o.fR = [-16 + wv * 14, 0, 0]; o.hR = [58, 0, 0]; o.uL = [50 - s * 10, 0, 34 + c * 7]; o.fL = [-16 - wv * 14, 0, 0]; o.hL = [58, 0, 0]; }
  return o;
}
function gallop(ph, sp) { // galope rotatório: traseiras empurram, coluna dobra e estica
  const sw = lerp(24, 56, sp), hind = (p) => { const s = Math.sin(p), l = Math.max(0, Math.cos(p)); const t = -16 - sw * s, h = t + 54 + 50 * l * sp; return [t, h, h - 52 - 14 * l]; }, fore = (p) => { const s = Math.sin(p), l = Math.max(0, Math.cos(p)); const u = 6 - sw * 1.02 * s, f = u - 22 - 72 * l * (.4 + .6 * sp); return [u, f, 64 * l + 14 * Math.max(0, -s)]; };
  const g = Math.sin(ph + 2.5), e = Math.sin(ph + .5); return Q4({ pit: 86 + 9 * Math.sin(ph + .9) * sp, sp: -4 + 17 * g * sp, ch: 3 + 13 * g * sp, nk: 4 - 8 * e * sp, hw: 28 - 6 * e, r: 3 * Math.sin(ph), L: fore(ph), R: fore(ph - .62), l: hind(ph + 2.75), q: hind(ph + 2.2), lift: (.12 + .17 * Math.max(0, Math.sin(ph + 1.1))) * sp });
}

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _v = V(), _a = V(), _b = V(), _c = V(), _m = new THREE.Matrix4(), _g = V(), _h = V(), _i = V(), _p = V();
const ID = [0, 0, 0];
// cada junta é uma mola: pontas mais soltas atrasam e passam um pouco do alvo, como água dentro do corpo
const SPR = { hips: [1.25, .92], spine: [1.12, .8], chest: [1.04, .74], neck: [.95, .7], head: [.88, .66], uL: [1.05, .72], fL: [.92, .62], hL: [.8, .56], tL: [1.3, .92], sL: [1.3, .9], kL: [1.2, .85] }; SPR.pL = [1.1, .8]; for (const k of ['u', 'f', 'h', 't', 's', 'k', 'p']) SPR[k + 'R'] = SPR[k + 'L'];
const _d = new THREE.Quaternion(), _w = V();
const _s3 = [0, 0, 0], plus = (r, f) => { if (!f) return r; for (let i = 0; i < 3; i++) _s3[i] = r[i] + f[i]; return _s3; };
const quat = (r, q) => q.setFromEuler(_e.set(r[0] * D2R, r[1] * D2R, r[2] * D2R));

export class Animator {
  constructor(body, style) {
    this.body = body; this.b = body.b; this.style = style; this.phase = 0; this.time = Math.random() * 9; this.lift = 0; this.tgt = {}; for (const n of BONES) this.tgt[n] = new THREE.Quaternion(); this.om = {}; for (const n of BONES) this.om[n] = V(); this.roll = 0; this.pitch = 0; this.sq = 0; this.sqv = 0; this.long = 0;
    this.spin = 0; this.tilt = 0; this.beast = false; this.draw = 0; this.first = true;
  }
  form(beast) { this.beast = beast; this.body.setForm(beast ? 'beast' : 'human'); this.b = this.body.b; this.first = true; this.lift = 0; }
  // clip: [[t, pose], ...]; t em 0..1
  sampleClip(keys, t) {
    let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++;
    const A = keys[i], B = keys[Math.min(i + 1, keys.length - 1)], span = B[0] - A[0], u = span > 0 ? smooth(clamp((t - A[0]) / span)) : 1;
    return [getPose(A[1], this.beast), getPose(B[1], this.beast), u];
  }
  apply(a, b, u, dt, rate) {
    this.undo();
    for (const n of BONES) { const q = this.tgt[n], f = this.body.dim.fix?.[n]; quat(plus(a[n] || ID, f), q); if (b && u > 0) q.slerp(quat(plus(b[n] || ID, f), _q2), u); }
    for (const s of ['L', 'R']) for (const p of [a, b]) if (p && !p['k' + s] && !this.beast) { // pé tenta ficar paralelo ao chão
      const sum = (p.hips?.[0] || 0) + (p['t' + s]?.[0] || 0) + (p['s' + s]?.[0] || 0), fl = p.fly || p.lie; quat([fl ? 40 : clamp(-sum, -38, 55), 0, 0], _q);
      const q = this.tgt['k' + s]; if (p === a) q.copy(_q); else q.slerp(_q, u);
    }
    if (this.first || rate >= 80 || dt > .2) { for (const n of BONES) { this.b[n].quaternion.copy(this.tgt[n]); this.om[n].set(0, 0, 0); } } else if (dt > 0) this.spring(dt, rate);
    const w = b && u > .5 ? b : a; this.meta = w; this.first = false;
  }
  spring(dt, rate) {
    const N = Math.max(1, Math.ceil(dt / .006)), h = dt / N; for (const n of BONES) {
      const q = this.b[n].quaternion, t = this.tgt[n], w = this.om[n], [sk, z] = SPR[n], o = rate * 1.32 * sk, K = o * o, D = 2 * z * o;
      for (let i = 0; i < N; i++) { _d.copy(q).invert().premultiply(t); if (_d.w < 0) _d.set(-_d.x, -_d.y, -_d.z, -_d.w); const s = Math.hypot(_d.x, _d.y, _d.z), a = s > 1e-6 ? 2 * Math.atan2(s, _d.w) / s : 2; w.x += (K * _d.x * a - D * w.x) * h; w.y += (K * _d.y * a - D * w.y) * h; w.z += (K * _d.z * a - D * w.z) * h; const l = w.length(); if (l > 1e-5) { _d.setFromAxisAngle(_w.copy(w).divideScalar(l), Math.min(l, 90) * h); q.premultiply(_d).normalize(); } }
    }
  }
  // esticar e achatar, com volume preservado
  squash(dt, target) { const N = 3, h = Math.min(dt, .05) / N; for (let i = 0; i < N; i++) { this.sqv += ((target - this.sq) * 420 - this.sqv * 19) * h; this.sq += this.sqv * h; } this.sq = clamp(this.sq, -.34, .34); }
  loco(dt, speed01, moveSpeed, idleName) {
    this.time += dt;
    if (speed01 > .06) {
      this.phase += dt * (this.beast ? 6.5 + 7 * speed01 : 9.5 + 5 * speed01) * (this.beast ? 1 : clamp(moveSpeed / 7, .6, 1.4));
      const r = this.beast ? gallop(this.phase, speed01) : runPose(this.phase, speed01, this.style); this.apply(r, null, 0, dt, 20);
    } else {
      const base = P[idleName || (this.beast ? 'idle_beast' : 'idle_' + this.style)], s = Math.sin(this.time * (this.beast ? 4.2 : 2.1)), o = { ...base };
      const add = (k, x, y = 0, z = 0) => { const v = o[k] || ID; o[k] = [v[0] + x, v[1] + y, v[2] + z]; };
      add('chest', s * 2.2); add('spine', s * 1.4); add('head', -s * 2.4); add('uL', s * 2.5); add('uR', s * 2.5); add('sL', s * 2.4); add('sR', s * 2.4); add('tL', -s * 1.4); add('tR', -s * 1.4); if (this.beast) { add('kL', -s); add('kR', -s); }
      if (this.beast) { add('head', 0, Math.sin(this.time * 1.3) * 12, Math.sin(this.time * .9) * 8); add('hips', 0, Math.sin(this.time * 1.1) * 4); add('uL', Math.sin(this.time * 1.7) * 4); add('uR', -Math.sin(this.time * 1.7) * 4); }
      this.apply(o, null, 0, dt, 11);
    }
  }
  ik(up, lo, end, target, dir = -1) { // dois ossos
    const b = this.b; b[up].updateWorldMatrix(true, true);
    const A = b[up].getWorldPosition(_a), B = b[lo].getWorldPosition(_b), C = b[end].getWorldPosition(_c), l1 = A.distanceTo(B), l2 = B.distanceTo(C), d = clamp(A.distanceTo(target), .05, l1 + l2 - .002);
    const cosE = clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1); b[lo].quaternion.setFromEuler(_e.set(dir * (Math.PI - Math.acos(cosE)), 0, 0)); b[lo].updateWorldMatrix(false, true);
    b[end].getWorldPosition(_g).sub(A).normalize(); _h.copy(target).sub(A).normalize(); _q.setFromUnitVectors(_g, _h);
    b[up].getWorldQuaternion(_q2); _q2.premultiply(_q); b[up].parent.getWorldQuaternion(_q); b[up].quaternion.copy(_q.invert().multiply(_q2)); b[up].updateWorldMatrix(false, true);
  }
  undo() { if (this.sv) { for (const [o, q] of this.sv) o.quaternion.copy(q); this.sv = null; } } // o apoio no chão não contamina a mola
  finish(dt, grounded) {
    this.undo();
    const body = this.body, inner = body.inner, b = this.b, H = body.ch.body.h, m = this.meta || {}, D = body.dim;
    inner.rotation.set(this.tilt + this.pitch, this.spin, this.roll, 'YXZ'); inner.position.set(0, 0, 0); body.root.updateMatrixWorld(true);
    const ry = body.root.getWorldPosition(_p).y; let lo = 9;
    const pt = (n, x, y, z) => { _v.set(x, y, z).applyMatrix4(b[n].matrixWorld); lo = Math.min(lo, _v.y - ry); };
    if (m.lie) { pt('hips', 0, 0, -.1); pt('chest', 0, .1, -.11); pt('head', 0, .1, -.1); pt('kL', 0, 0, 0); pt('kR', 0, 0, 0); }
    else if (this.beast) { for (const s of ['pL', 'pR']) { pt(s, 0, -D.sole, 0); pt(s, 0, -D.sole, .1); } if (m.hands) for (const s of ['hL', 'hR']) { pt(s, 0, -D.hand, .02); pt(s, 0, -D.hand, .1); } }
    else for (const s of ['kL', 'kR']) { pt(s, 0, -D.sole, 0); pt(s, 0, -D.sole, D.toe); pt(s, 0, -.06, -.05); }
    const plant = grounded && !this.beast && !this.wall && m.plant !== 0 && !m.lie && !m.hands && !m.fly; let sink = 0;
    if (plant) sink = Math.min(Math.abs(b.kL.getWorldPosition(_v).y - b.kR.getWorldPosition(_c).y) * .5, .14 * H);
    if (this.tilt) lo = 0; if (this.wall) lo = .07 * H; const tgt = grounded || this.wall ? -lo - sink + (m.lift || 0) * H : m.fly && !m.lie ? 0 : -lo * .5; this.lift = Math.abs(tgt - this.lift) > 1.2 ? tgt : damp(this.lift, tgt, grounded ? 30 : 9, dt);
    const hh = .95 * H; inner.position.set(0, this.lift + hh * (1 - Math.cos(this.tilt)), -hh * Math.sin(this.tilt)); body.root.updateMatrixWorld(true);
    if (plant) for (const s of ['L', 'R']) { // pés plantados no chão
      const k = b['k' + s], t = k.getWorldPosition(_i).clone(); const dh = Math.abs(t.y - ry - D.ank * H), kw = body.model ? smooth(clamp((.5 - dh) / .28)) : dh > .5 ? 0 : 1; if (!kw) continue; t.y = lerp(t.y, ry + D.ank * H, kw); const k0 = k.getWorldQuaternion(new THREE.Quaternion()); this.ik('t' + s, 's' + s, 'k' + s, t, 1);
      b['s' + s].getWorldQuaternion(_q); _v.set(0, 0, 1).applyQuaternion(b['t' + s].getWorldQuaternion(_q2)); let yw = Math.atan2(_v.x, _v.z); if (body.model) { _v.set(1, 0, 0).applyQuaternion(b['t' + s].getWorldQuaternion(_q2)); yw = Math.atan2(-_v.z, _v.x); } // pelo eixo lateral da coxa o pé não gira de repente quando ela passa da vertical
      _q2.setFromAxisAngle(_g.set(0, 1, 0), yw); if (kw < 1) _q2.copy(k0.slerp(_q2, kw)); k.quaternion.copy(_q.invert().multiply(_q2)); k.updateWorldMatrix(false, true);
    }
    if (this.beast && body.model) { // patas da frente: nunca afundam e, paradas, encostam no chão aos poucos
      const ok = grounded && !this.wall && !this.tilt && !m.lie && !m.fly; this.of = this.of || { L: [0, 1, 2].map(() => new THREE.Quaternion()), R: [0, 1, 2].map(() => new THREE.Quaternion()) }; this.pw = damp(this.pw || 0, ok && m.rest ? 1 : 0, 9, dt); for (const s of ['L', 'R']) {
        const u = b['u' + s], f = b['f' + s], h = b['h' + s], [hq, hy, pa, pz] = D.rest['h' + s], tip = (p) => _v.copy(p).applyMatrix4(h.matrixWorld).y - ry, jy = h.getWorldPosition(_i).y - ry - hy * H, pw = this.pw * smooth(clamp(1.6 - Math.max(0, jy) / (.22 * H))), lw = Math.min(jy, tip(pa), tip(pz)), dn = Math.max(0, jy) * pw + Math.min(0, lw); const on = ok && (Math.abs(dn) > .002 || pw > .02), J = [u, f, h], q0 = J.map((o) => o.quaternion.clone()), of = this.of[s];
        if (on) { _i.y -= dn; this.ik('u' + s, 'f' + s, 'h' + s, _i.clone(), -1); const w = Math.max(pw, .8 * smooth(clamp(-lw / (.35 * H)))); f.getWorldQuaternion(_q); body.root.getWorldQuaternion(_q2); h.quaternion.slerp(_q.invert().multiply(_q2).multiply(hq), w); }
        const k = dt > .2 ? 1 : 1 - Math.exp(-(on ? 20 : 14) * dt); J.forEach((o, n) => { const T = on ? _q.copy(q0[n]).invert().multiply(o.quaternion) : _q.identity(); of[n].rotateTowards(T, dt > .2 ? 9 : Math.min(of[n].angleTo(T) * k, 14 * dt)); o.quaternion.copy(q0[n]).multiply(of[n]); }); (this.sv = this.sv || []).push(...J.map((o, n) => [o, q0[n]])); u.updateWorldMatrix(false, true);
      }
    } else { this.pw = 0; this.of = null; }
    const wp = body.weapon;
const st = wp.userData.string; if (st && !this.beast) { const r0 = wp.userData.rest, pull = r0 + (m.bow ? .36 * this.draw : 0), p = st.geometry.attributes.position; if (m.bow && this.draw > .05) { _i.set(0, pull, 0).applyMatrix4(wp.matrixWorld); this.ik('uR', 'fR', 'hR', _i.clone()); } p.setXYZ(1, 0, pull, 0); p.needsUpdate = true; }
  }
}
