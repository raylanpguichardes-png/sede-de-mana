import * as THREE from 'three';
import { PHONE, V, clamp, lerp, damp, dampAng, dist2, yawTo, rand, smooth } from './util.js';
const dirY = (y) => V(Math.sin(y), 0, Math.cos(y));
class Base {
  constructor() { this.cam = new THREE.PerspectiveCamera(52, 1, .1, 420); this.yaw = 0; this.p = V(); this.l = V(); this.fov = 52; this.hold = 0; }
  special(g, dt) { // câmeras de cinema: ult, choque, intro, fim
    const c = this.cam; let p, l, fov = 44, k = 12;
    if (g.cin) { const f = g.cin.f, u = g.cin.t / g.cin.dur, w = f.fwd, s = V(-w.z, 0, w.x), H = f.H, bk = g.cin.kind === 'beast' ? lerp(3.6, 4.3, smooth(u * 1.6)) : lerp(2.9, 2.1, u); p = f.pos.clone().addScaledVector(w, bk * H / 1.7).addScaledVector(s, lerp(1.5, -.7, smooth(u))); p.y += lerp(.55, 1.25, u) * H / 1.7; l = f.pos.clone().addScaledVector(s, -.45); l.y += H * (g.cin.kind === 'beast' ? .8 : .74); fov = 40; k = g.cin.t < .05 ? 999 : 30; }
    else if (g.cl) { const [a, b] = g.f, d = b.pos.clone().sub(a.pos).setY(0).normalize(), s = V(-d.z, 0, d.x).multiplyScalar(g.cl.side), r = 6.4 - g.cl.t * .35; p = g.cl.c.clone().addScaledVector(s, r).addScaledVector(d, Math.sin(g.cl.t * .6) * 1.4); p.y += .35; l = g.cl.c.clone(); l.y += .1; fov = 50; k = 9; }
    else if (g.phase === 'intro' && g.mode !== 'demo') { const f = g.f[g.pt < 1.25 ? 0 : 1], u = g.pt < 1.25 ? g.pt / 1.25 : (g.pt - 1.25) / 1.35, w = f.fwd, s = V(-w.z, 0, w.x); p = f.pos.clone().addScaledVector(w, 2.8).addScaledVector(s, lerp(-1.7, 1.3, u)); p.y += lerp(.5, 1.6, u); l = f.pos.clone(); l.y += f.H * .66; k = this.lastI !== f ? 999 : 14; this.lastI = f; fov = 42; if (g.pt > 2.3) return null; }
    else if ((g.phase === 'ko' || g.phase === 'end') && g.over && g.mode !== 'demo') { const w = g.pt < 2 ? g.over.opp : g.over, a = this.koA = (this.koA || this.yaw) + dt * .35, r = g.pt < 2 ? 5.2 : 3.6; if (g.pt < 2) { p = w.pos.clone().addScaledVector(dirY(a), -r); p.y += 1; l = w.mid; k = 7; } else { const d = w.fwd, s = V(-d.z, 0, d.x); p = w.pos.clone().addScaledVector(d, 3.1).addScaledVector(s, lerp(1.2, -.9, clamp((g.pt - 2) / 2.6))); p.y += 1; l = w.pos.clone(); l.y += w.H * .62; k = this.koW ? 10 : 999; this.koW = 1; } }
    else if (g.focus) { const F = g.focus; F.get?.(); this.fa = F.side ? yawTo(g.f[0].pos, g.f[1].pos) - 1.25 : (this.fa ?? this.yaw + .7) + dt * .55; p = F.p.clone().addScaledVector(dirY(this.fa), -F.r); p.y += F.up || 1.5; l = F.p.clone(); k = 9; fov = 50; }
    if (!p) { this.fa = undefined; this.koA = undefined; this.koW = 0; this.lastI = null; return null; } const fl = g.arena.floor(p.x, p.z, 99); if (p.y < fl + .35) p.y = fl + .35; return { p, l, fov, k };
  }
  put(g, dt, p, l, fov, k) { const c = this.cam; if (k > 900) { this.p.copy(p); this.l.copy(l); } else { const e = 1 - Math.exp(-k * dt); this.p.lerp(p, e); this.l.lerp(l, 1 - Math.exp(-k * 1.25 * dt)); } this.fov = damp(this.fov, fov, 9, dt); c.position.copy(this.p); const s = g.shakeV * g.shakeV * .16 * (g.settings.shake ? 1 : 0); if (s) c.position.add(V(rand(-s, s), rand(-s, s), rand(-s, s))); c.lookAt(this.l); if (s) c.rotateZ(rand(-s, s) * .2); if (Math.abs(c.fov - this.fov) > .01) { c.fov = this.fov; } c.updateProjectionMatrix(); c.updateMatrixWorld(); }
}
export class View extends Base {
  constructor(slot) { super(); this.slot = slot; }
  me(g) { return g.f[this.slot]; }
  snap(g) { const m = this.me(g); this.yaw = yawTo(m.pos, m.opp.pos); const t = this.goal(g, 0); this.p.copy(t.p); this.l.copy(t.l); this.fa = undefined; }
  goal(g, dt) {
    const m = this.me(g), o = m.opp, D = dist2(m.pos, o.pos), hid = o.pos.y > 14, my = m.pos.y > 14 ? 1 : m.pos.y; if (D > 1.5 && !hid && m.pos.y < 14) this.yaw = dampAng(this.yaw, yawTo(m.pos, o.pos), clamp(D * .75, 1.2, 5.2), dt); const w = dirY(this.yaw), r = V(-w.z, 0, w.x), oy = hid ? 0 : o.pos.y, near = clamp(1 - D / 9);
    const back = (PHONE ? 3.45 : 3.75) + near * 1.1 + Math.min(D, 20) * .05 + (m.beast ? .7 : 0) + (m.holdO || 0), p = V(m.pos.x, my, m.pos.z).addScaledVector(w, -back).addScaledVector(r, 1.15 + near * .5); p.y += 1.85 + (m.holdO || 0) * .5 + near * .35 - clamp(oy - my, -1, 2) * .35; const l = V(m.pos.x, my + 1.2, m.pos.z).lerp(V(o.pos.x, oy + 1.1, o.pos.z), clamp(2.4 / Math.max(D, 2.4) * .42 + .12, .2, .5)); const fl = g.arena.floor(p.x, p.z, 99); if (p.y < fl + .6) p.y = fl + .6; return { p, l };
  }
  update(dt, g) { const s = this.special(g, dt); if (s) { this.wasCin = !!g.cin; return this.put(g, dt, s.p, s.l, s.fov, s.k); } const t = this.goal(g, dt), m = this.me(g); this.put(g, dt, t.p, t.l, m.state === 'dash' ? 60 : 53, this.wasCin ? 999 : 10.5); this.wasCin = false; }
}
export class SharedView extends Base {
  snap(g) { this.yaw = Math.PI / 2; const t = this.goal(g, 1); this.p.copy(t.p); this.l.copy(t.l); }
  goal(g, dt) { const [a, b] = g.f, D = dist2(a.pos, b.pos), ax = yawTo(a.pos, b.pos), c1 = ax + Math.PI / 2, c2 = ax - Math.PI / 2, d = (x) => Math.abs(Math.atan2(Math.sin(x - this.yaw), Math.cos(x - this.yaw))), t = d(c1) < d(c2) ? c1 : c2; if (D > 1.6) this.yaw = dampAng(this.yaw, t, 2.4, dt); const y = (f) => (f.pos.y > 14 ? 0 : f.pos.y), l = a.pos.clone().lerp(b.pos, .5); l.y = (y(a) + y(b)) / 2 + 1; const h = Math.max(D, Math.abs(y(a) - y(b)) * 1.8), p = l.clone().addScaledVector(dirY(this.yaw), -clamp(h * .72 + 3.6, 5.2, 25)); p.y += 1.9 + h * .17; const fl = g.arena.floor(p.x, p.z, 99); if (p.y < fl + .6) p.y = fl + .6; return { p, l }; }
  update(dt, g) { const s = this.special(g, dt); if (s) { this.wasCin = !!g.cin; return this.put(g, dt, s.p, s.l, s.fov, s.k); } const t = this.goal(g, dt); this.put(g, dt, t.p, t.l, 50, this.wasCin ? 999 : 7); this.wasCin = false; }
}
