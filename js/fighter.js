// Lutador: estados, movimento, combos, mana, dano recebido.
import * as THREE from 'three';
import { V, clamp, lerp, damp, dampAng, angDiff, rand, dist2, yawTo, TAU, smooth } from './util.js';
const _s = V(), _u = V(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _y = V(0, 1, 0);
import { Body } from './body.js';
import { Animator } from './anim.js';
import { Trail } from './fx.js';
import { Props } from './props.js';
import { Streams } from './stream.js';
import { SKILLS } from './skills.js';
import { BEAST_SKILLS } from './roster.js';

const C = (a, b, c, o = {}) => ({ keys: [[0, a], [.32, b], [.6, c], [1, c]], hit: .36, can: .54, ...o });
// cada golpe: duração, dano, alcance, avanço, corte visual
export const COMBOS = {
  katana: [
    C('h_w', 'h_s', 'h_f', { d: .3, dmg: 26, r: 2.8, go: 12, side: 1, s: { tilt: .18, dir: 1 } }),
    C('b_w', 'b_s', 'b_f', { d: .28, dmg: 26, r: 2.8, go: 12, side: -1, s: { tilt: -.35, dir: -1 } }),
    C('h_w', 'spin', 'h_f', { d: .38, dmg: 34, r: 3, go: 14, side: 1, spin: TAU, s: { tilt: .05, dir: 1, r: 2.2 } }),
    C('u_w', 'u_s', 'u_s', { d: .36, dmg: 30, r: 2.8, go: 8, s: { tilt: 1.3, dir: -1, r: 2 } }),
    C('b_w', 'spin', 'b_f', { d: .56, dmg: 58, r: 3.4, go: 18, spin: TAU * 2, kb: 15, up: 4, heavy: 1, s: { tilt: -.12, dir: 1, r: 2.9 }, s2: { tilt: .5, dir: 1, r: 2.5 } }),
  ],
  bow: [
    C('h_wm', 'h_sm', 'h_fm', { d: .33, dmg: 24, r: 2.6, go: 8, s: { tilt: -.15, dir: -1 } }),
    C('b_wm', 'b_sm', 'b_fm', { d: .33, dmg: 24, r: 2.6, go: 8, s: { tilt: .35, dir: 1 } }),
    C('h_w', 'kick', 'kick', { d: .38, dmg: 32, r: 2.4, go: 9, s: null }),
    C('b_wm', 'spin', 'h_fm', { d: .56, dmg: 54, r: 2.9, go: 6, spin: -TAU, kb: 16, up: 4, heavy: 1, s: { tilt: 0, dir: -1, r: 2.6 } }),
  ],
  fists: [
    C('p_w', 'p_s', 'p_f', { d: .38, dmg: 40, r: 2.9, go: 12, heavy: .5, side: 1, s: { punch: 1 } }),
    C('p_wm', 'p_sm', 'p_fm', { d: .38, dmg: 40, r: 2.9, go: 12, heavy: .5, arm: 1, side: -1, s: { punch: 1 } }),
    C('h_w', 'h_s', 'h_f', { d: .44, dmg: 46, r: 3.0, go: 12, heavy: .5, arm: 1, spin: TAU, s: { tilt: .1, dir: 1, r: 2.2 } }),
    C('d_w', 'd_s', 'd_f', { d: .7, dmg: 80, r: 3.5, go: 15, hit: .42, kb: 13, up: 8, heavy: 1, arm: 1, slam: 3, s: { tilt: 1.45, dir: 1, r: 2.6 } }),
  ],
  sickle: [
    C('h_w', 'h_s', 'h_f', { d: .3, dmg: 25, r: 3.0, go: 11, side: 1, s: { tilt: .35, dir: 1, r: 2 } }),
    C('h_wm', 'h_sm', 'h_fm', { d: .28, dmg: 25, r: 3.0, go: 11, side: -1, s: { tilt: -.35, dir: -1, r: 2 } }),
    C('x_w', 'x_s', 'x_f', { d: .36, dmg: 32, r: 3.2, go: 13, s: { tilt: .7, dir: 1, r: 2.1 }, s2: { tilt: -.7, dir: -1, r: 2.1 } }),
    C('h_w', 'spin', 'h_f', { d: .46, dmg: 34, r: 4.0, go: 9, spin: TAU, sling: 1.5, s: { tilt: .08, dir: 1, r: 3.4 } }),
    C('b_w', 'spin', 'x_f', { d: .62, dmg: 58, r: 4.6, go: 10, kb: 14, up: 5, heavy: 1, spin: TAU * 2, sling: 2.2, s: { tilt: -.12, dir: 1, r: 4.1 }, s2: { tilt: .25, dir: 1, r: 3.6 } }),
  ],
  beast: [
    C('c_w', 'c_s', 'c_s', { d: .23, dmg: 27, r: 2.7, go: 15, s: { tilt: .5, dir: 1, r: 1.8, claw: 1 } }),
    C('c_wm', 'c_sm', 'c_sm', { d: .22, dmg: 27, r: 2.7, go: 15, s: { tilt: -.5, dir: -1, r: 1.8, claw: 1 } }),
    C('c_w', 'c_s', 'c_s', { d: .21, dmg: 27, r: 2.7, go: 15, s: { tilt: -.2, dir: 1, r: 1.9, claw: 1 } }),
    C('c_wm', 'kick', 'kick', { d: .3, dmg: 38, r: 2.7, go: 16, spin: TAU, s: { tilt: 0, dir: 1, r: 1.9 } }),
    C('c_o', 'c_x', 'c_x', { d: .46, dmg: 66, r: 3.1, go: 20, kb: 17, up: 5, heavy: 1, s: { tilt: 1.1, dir: 1, r: 2.4, claw: 1 }, s2: { tilt: -1.1, dir: -1, r: 2.4, claw: 1 } }),
  ],
};
const LAUNCH = { keys: [[0, 'u_w'], [.35, 'u_s'], [1, 'u_s']], hit: .34, can: .5, d: .4, dmg: 34, r: 3, go: 6, up: 12.5, launch: 1, heavy: 1, s: { tilt: 1.45, dir: -1, r: 2.4 } };
const AIR = [
  C('h_w', 'h_s', 'h_f', { d: .32, dmg: 24, r: 3, go: 7, air: 1, up: 4.6, s: { tilt: .4, dir: 1 } }),
  C('b_w', 'b_s', 'b_f', { d: .32, dmg: 24, r: 3, go: 7, air: 1, up: 4.6, s: { tilt: -.4, dir: -1 } }),
  C('spike', 'o_s', 'o_f', { d: .5, dmg: 52, r: 3.3, go: 6, air: 1, up: -20, kb: 7, heavy: 1, s: { tilt: 1.45, dir: 1, r: 2.4 } }),
];
// variações por arma
const byStyle = (a, st) => ({ ...a, keys: a.keys.map(([t, p]) => [t, st === 'bow' ? (/^[hbo]_/.test(p) ? p + 'm' : p) : st === 'fists' ? ({ h_w: 'p_w', h_s: 'p_s', h_f: 'p_f', b_w: 'p_wm', b_s: 'p_sm', b_f: 'p_fm', spike: 'd_w', o_s: 'd_s', o_f: 'd_f', t_w: 'p_w', t_s: 'p_s' }[p] || p) : st === 'sickle' ? ({ b_w: 'h_wm', b_s: 'h_sm', b_f: 'h_fm', spike: 'x_w', o_s: 'x_s', o_f: 'x_f', t_w: 'x_w', t_s: 'x_s' }[p] || p) : p]) });
// golpe de passagem: corta e atravessa o inimigo sem parar de correr
const PASS = { keys: [[0, 'h_w'], [.22, 'h_s'], [.6, 'h_f'], [1, 'h_f']], hit: .2, can: .6, d: .42, dmg: 38, r: 2.5, go: 31, pass: 1, kb: 2.5, heavy: .5, s: { tilt: .12, dir: 1, r: 2.3 } };
const PASSB = { ...PASS, keys: [[0, 'c_w'], [.2, 'c_s'], [1, 'pounce']], d: .34, go: 38, dmg: 40, s: { tilt: .3, dir: 1, r: 2.1, claw: 1 } };
// ataque lançado da parede
const WALLATK = { keys: [[0, 'spike'], [.3, 'o_s'], [1, 'o_f']], hit: .3, can: .6, d: .44, dmg: 48, r: 3.3, go: 32, air: 1, dive: 1, kb: 9, up: 5, heavy: .5, s: { tilt: .9, dir: 1, r: 2.5 } };
const DASHATK = { keys: [[0, 't_w'], [.25, 't_s'], [1, 't_s']], hit: .25, can: .7, d: .42, dmg: 40, r: 3.1, go: 22, kb: 9, up: 3, heavy: .5, s: { tilt: .1, dir: 1, r: 2.2 } };
const SHOT = { d: .34, can: .78 };

export const G = 25;
export class Fighter {
  constructor(game, ch, slot) {
    this.g = game; this.ch = ch; this.slot = slot; this.body = new Body(ch, ['human', 'beast']); game.scene.add(this.body.root); this.anim = new Animator(this.body, ch.style);
    this.ribbons = new Props(game.scene, this.body); this.trail = new Trail(game.scene, ch.fx); this.streams = new Streams(game.scene, this.body, ch.fx); this.col = new THREE.Color(ch.fx.edge); this.body.set('uSun', game.arena.U.uSun.value); this.fp = V(); this.run = 0; this.emi = 0; this.pulse = 0; this.pos = V(); this.vel = V(); this.kbv = V(); this.H = 1.72 * ch.body.h; this.rad = .42 * Math.max(.9, ch.body.thick);
    this.maxHp = Math.round(ch.hp * 1.85); this.inp = null; this.wins = 0; this.combo = { n: 0, t: 0, dmg: 0 }; this.stats = { hits: 0, best: 0, dmg: 0 }; this.reset(V(), 0);
  }
  get opp() { return this.g.f[1 - this.slot]; }
  get mid() { return V(this.pos.x, this.pos.y + this.H * .58, this.pos.z); }
  get fwd() { return V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  get acting() { return this.state === 'attack' || this.state === 'skill'; }
  get helpless() { return ['hit', 'air', 'down', 'frozen', 'held', 'stagger', 'dead'].includes(this.state); }
  reset(p, yaw) {
    this.pos.copy(p); this.vel.set(0, 0, 0); this.kbv.set(0, 0, 0); this.yaw = yaw; this.hp = this.maxHp; this.mana = 55; this.thirst = 20; this.guard = 100; this.beast = 0; this.em = 0; this.mom = 0; this.flip = 0; this.wcd = 0; this.wst = 0; this.beastV = 0; this.cd = { q: 0, e: 0, r: 0, sub: 0, dash: 0, g: 0 }; this.buf = {}; this.inv = 0; this.armor = 0; this.burn = 0; this.burnT = 0; this.stop = 0; this.threat = 0; this.gen = null; this.fly = false; this.jumps = 0; this.airDash = 0; this.ci = 0; this.ct = 0; this.grounded = true; this.hitF = 0; this.noMana = 0; this.airHits = 0; this.dizz = 0; this.vis = 1;
    this.streams.cut(); this.fp.copy(p); this.run = 0; this.anim.form(false); this.anim.sq = this.anim.sqv = this.anim.roll = this.anim.pitch = this.anim.long = 0; this.anim.spin = 0; this.anim.tilt = 0; this.anim.first = true; for (const u of ['uBeast', 'uIce', 'uBurn', 'uHit', 'uDissolve']) this.body.set(u, 0); this.body.root.visible = true; for (const r of this.ribbons.r) r.init = false; this.set('idle');
  }
  set(s, o = {}) { this.endState?.(); this.endState = null; this.state = s; this.st = 0; this.clip = null; this.tick = null; this.gen = null; this.threat = 0; this.fly = false; this.anim.oneHand = false; if (s !== 'attack' && s !== 'skill') { this.anim.spin = 0; this.anim.tilt = 0; } Object.assign(this, o); }
  play(keys, dur, o = {}) { this.clip = { keys: typeof keys === 'string' ? [[0, keys]] : keys, t: 0, dur, rate: o.rate || 26, spin: o.spin || 0 }; }
  gain(a) { const m = this.mana + a; if (m > 100) { if (!this.beast) this.thirst = Math.min(100, this.thirst + (m - 100) * 1.6); this.mana = 100; } else this.mana = Math.max(0, m); }
  spend(c) { if (this.mana < c - .01) { this.noMana = .5; this.g.sfx('no'); return false; } this.mana -= c; return true; }
  faceOpp(k = 1) { const y = yawTo(this.pos, this.opp.pos); this.yaw = k >= 1 ? y : this.yaw + angDiff(this.yaw, y) * k; }
  dir() { const i = this.inp; if (i?.world) return i.world.clone(); if (!i || (!i.x && !i.y)) return null; const yw = this.g.camYaw(this.slot), s = Math.sin(yw), c = Math.cos(yw), x = -c * i.x + s * i.y, z = s * i.x + c * i.y, l = Math.hypot(x, z); return V(x / l, 0, z / l); }
  take(k) { if (this.buf[k] > 0) { this.buf[k] = 0; return true; } return false; }

  update(dt) {
    const g = this.g, i = this.inp || {}; for (const k in this.buf) this.buf[k] -= dt; if (i.press) for (const k of i.press) this.buf[k] = .26;
    if (this.stop > 0) { this.stop -= dt; this.animate(0); return; }
    this.st += dt; for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt); this.inv = Math.max(0, this.inv - dt); this.armor = Math.max(0, this.armor - dt); this.hitF = Math.max(0, this.hitF - dt * 6); this.noMana = Math.max(0, this.noMana - dt); this.ct -= dt; this.mom = Math.max(0, this.mom - dt); this.wcd = Math.max(0, this.wcd - dt); this.em = Math.max(0, this.em - dt * (Math.hypot(this.vel.x, this.vel.z) > 6 || this.state === 'attack' ? .07 : .3)); if (g.live && !this.beast) this.thirst = Math.min(100, this.thirst + 1.1 * dt); this.dizz = Math.max(0, this.dizz - dt);
    if (this.combo.t > 0 && (this.combo.t -= dt) <= 0) this.combo.n = 0;
    if (this.state !== 'block') this.guard = Math.min(100, this.guard + 16 * dt); if (g.live && this.state !== 'charge') this.gain0(3.2 * dt);
    if (this.burn > 0 && g.live) { this.burn -= dt; this.burnT -= dt; if (this.burnT <= 0) { this.burnT = .25; g.dot(this, 4.5); } g.fx.p({ at: this.mid, n: 1, c: '#ff9a1f', hdr: 2.4, r: .35, ry: .7, sp: 1, up: 3, s: .32, life: .4, grow: .1 }); }
    if (this.beast > 0 && g.live) { this.beast -= dt; if (this.beast <= 0) this.endBeast(); }
    this[this.state]?.(dt, i); this.physics(dt); this.animate(dt);
  }
  // embalo: cresce com saltos de parede, impulsos e golpes em movimento; dá velocidade, força e sede
  flow(k) { const o = this.em; this.em = Math.min(1, this.em + k); if (o < 1 && this.em >= 1) { this.g.ui.pop(this.slot, 'Embalo máximo'); this.g.sfx('perfect'); this.g.fx.ring(this.mid, this.ch.fx, { r: 2.6, rx: .01 }); } if (!this.beast) this.thirst = Math.min(100, this.thirst + 4 * k * 4); }
  gain0(a) { this.mana = Math.min(100, this.mana + a); } // regeneração passiva não enche a sede

  /* ---------- estados ---------- */
  actions(i, air) { // tudo que pode começar a partir do neutro
    const g = this.g; if (!g.live) return false;
    if (this.take('f') && this.thirst >= 100 && !this.beast) { this.goBeast(); return true; }
    if (this.beast && !air && this.take('g') && this.throwObj()) return true;
    for (const k of ['r', 'q', 'e']) if (this.buf[k] > 0) { this.buf[k] = 0; if (this.trySkill(k)) return true; }
    if (air && this.buf.jump > 0 && this.stomp()) return true;
    if (this.take('dash') && this.tryDash(i)) return true;
    if (this.take('atk')) { this.beginAttack(air); return true; }
    if (this.take('jump')) { if (!air || this.jumps < 2) { this.jump(); return true; } }
    if (!air && i.block) { this.set('block'); return true; }
    if (!air && i.charge) { this.set('charge'); return true; }
    return false;
  }
  idle(dt, i) { if (this.actions(i, !this.grounded)) return; this.walk(dt, 1); if (!this.grounded) this.set('jumpS'); }
  walk(dt, k, ctl = 9.5) {
    const d = this.g.live ? this.dir() : null, air = !this.grounded; this.run = d ? Math.min(1, this.run + dt * .9) : Math.max(0, this.run - dt * 3); let sp = this.ch.speed * (this.beast ? 1.42 : 1) * k * (1 + .2 * smooth(this.run) + .2 * this.em); const cur = Math.hypot(this.vel.x, this.vel.z);
    if (air) { ctl = this.mom > 0 ? 1.1 : d ? 4 : .9; if (d && cur > sp) sp = cur * (1 - .25 * dt); } else if (!d) ctl *= .6; if (d) this.yaw = dampAng(this.yaw, Math.atan2(d.x, d.z), air && this.mom > 0 ? 5 : 12, dt); else if (this.grounded && this.g.live && this.st > .25) this.yaw = dampAng(this.yaw, yawTo(this.pos, this.opp.pos), 6, dt);
    if (air && !d && this.mom > 0) return; this.vel.x = damp(this.vel.x, d ? d.x * sp : 0, ctl, dt); this.vel.z = damp(this.vel.z, d ? d.z * sp : 0, ctl, dt);
  }
  // pisa no inimigo para ganhar altura
  stomp() { const o = this.opp, dy = this.pos.y - o.pos.y; if (dist2(this.pos, o.pos) > 1.9 || dy < .5 || dy > 3 || o.inv > 0 || o.state === 'dead') return false; this.buf.jump = 0; this.set('jumpS'); this.vel.y = 12.4; const d = this.dir(); if (d) { this.vel.x = d.x * 11; this.vel.z = d.z * 11; } this.mom = .3; this.jumps = 1; this.airDash = 0; this.flip = 1; this.anim.sqv += 4; this.g.hit(this, o, { dmg: 16, stun: .38, kb: 2 }); this.flow(.25); this.g.sfx('jump'); this.g.fx.ring(this.pos.clone(), this.ch.fx, { r: 1.6, rx: .01 }); return true; }
  // impulso: pulo no meio do dash conserva a velocidade
  leap() { const d = this.dd.clone(), sp = this.beast ? 23 : 19.5; this.set('jumpS'); this.vel.set(d.x * sp, 8.8, d.z * sp); this.grounded = false; this.jumps = 1; this.mom = .42; this.flip = 0; this.anim.sqv += 3.5; this.flow(.18); this.g.sfx('jump'); this.g.sfx('dash'); this.g.fx.splash(this.pos.clone().setY(this.pos.y + .2), this.ch.fx, 20, 7, d.clone().negate(), 3); this.g.fx.ringFacing(this.mid, d, this.ch.fx, { r: 1.1, life: .25 }); }

  /* ---------- parede: escalar, correr em volta, saltar ---------- */
  tryWall(o) {
    if (this.wcd > 0 || !this.g.live || this.fly || !(this.state === 'jumpS' || this.state === 'dash')) return false; const top = o.y0 + o.h - this.pos.y; if (top < 1.05 || (o.kind === 'urna' || o.kind === 'cristal')) return false;
    const s = this.g.arena.surf(o, this.pos), dash = this.state === 'dash', d = dash ? this.dd : this.dir(); if (!d || d.dot(s.n) > -.22) return false; const tx = V(s.n.z, 0, -s.n.x), al = d.dot(tx), v0 = this.vel.y; this.set('wall', { wo: o, wn: s.n, fly: true, wdash: dash ? .28 : 0, wup: Math.max(dash ? 11 : 7.5, Math.min(12, v0)), wal: Math.abs(al) > .45 ? Math.sign(al) : 0 }); if (this.lastWall !== o) this.wst = 0; this.lastWall = o; this.jumps = 0; this.airDash = 0; this.anim.sqv -= 3; this.flow(.12); this.g.sfx('cling', this); this.g.fx.splash(this.mid.addScaledVector(s.n, -this.rad), this.ch.fx, 12, 4, s.n, 2); return true;
  }
  wall(dt, i) {
    this.fly = true; const A = this.g.arena, o = this.wo, s = A.surf(o, this.pos), n = this.wn = s.n, tx = V(n.z, 0, -n.x), d = this.dir(), into = d ? -d.dot(n) : 0, al = d ? d.dot(tx) : 0, B = this.beast ? 1.35 : 1; this.wst += dt; this.wdash = Math.max(0, this.wdash - dt);
    if (!o.alive || s.d > this.rad + .5) { this.set('jumpS'); this.mom = .25; this.wcd = .12; return; }
    if (this.take('jump')) return this.wallJump(n, d); if (this.buf.atk > 0) { this.buf.atk = 0; return this.wallStrike(n); } if (this.buf.dash > 0) { this.buf.dash = 0; this.wcd = .2; this.cd.dash = 0; const back = !d || into > .2 ? V(this.opp.pos.x - this.pos.x, 0, this.opp.pos.z - this.pos.z).normalize() : d; if (back.dot(n) < 0) back.addScaledVector(n, -back.dot(n) + .3).normalize(); this.forceDir = back; const ok = this.tryDash(i); this.forceDir = null; if (ok) return; } for (const k of ['r', 'q', 'e']) if (this.buf[k] > 0) { this.buf[k] = 0; this.wcd = .3; if (this.trySkill(k)) return; }
    const tired = this.beast ? 0 : clamp((this.wst - 1.15) / .7); let up = (into > .15 || this.wdash > 0 ? 8.2 : Math.abs(al) > .3 ? 1.6 : -1.2) * B * (1 + .2 * this.em); up = lerp(up, -5, tired); if (this.wdash > 0) up = 12.5 * B; if (into < -.45 && this.st > .12) return this.wallJump(n, d);
    this.wup = damp(this.wup, up, 9, dt); const sp = 9.5 * B * (1 + .2 * this.em); this.wal = damp(this.wal, al, 8, dt); this.vel.set(tx.x * this.wal * sp - n.x * 3, this.wup, tx.z * this.wal * sp - n.z * 3); this.yaw = Math.abs(this.wal) > .5 && this.wup < 5 ? Math.atan2(tx.x * this.wal, tx.z * this.wal) : Math.atan2(-n.x, -n.z);
    if (Math.random() < dt * 20) this.g.fx.splash(this.pos.clone().addScaledVector(n, -this.rad).setY(this.pos.y + .3), this.ch.fx, 3, 2.5, n, 1);
    const top = o.y0 + o.h; if (this.pos.y > top - .25) { this.set('jumpS'); this.wcd = .25; this.flip = 1; if (o.edge) { this.vel.set(n.x * 10, 8.5, n.z * 10); this.mom = .4; } else { this.pos.y = Math.max(this.pos.y, top + .02); this.vel.set(-n.x * 6.5, 6.4, -n.z * 6.5); this.mom = .16; } this.jumps = 0; this.flow(.1); this.g.sfx('jump'); return; }
    if (this.grounded && this.st > .15) { this.wst = 0; this.set('idle'); return; } if (tired >= 1 && this.st > .3) { this.set('jumpS'); this.wcd = .3; }
  }
  wallJump(n, d) { const o = this.opp, to = V(o.pos.x - this.pos.x, 0, o.pos.z - this.pos.z).normalize(); let v = d && d.dot(n) > -.25 ? d.clone() : to.dot(n) > -.35 ? to : n.clone(); v = v.multiplyScalar(.85).addScaledVector(n, .55).normalize(); const sp = this.beast ? 18 : 15; this.set('jumpS'); this.vel.set(v.x * sp, 9.8, v.z * sp); this.yaw = Math.atan2(v.x, v.z); this.mom = .4; this.jumps = 1; this.airDash = 0; this.wcd = .2; this.wst *= .4; this.flip = 1; this.anim.sqv += 4.5; this.flow(.28); this.g.sfx('jump'); const at = this.mid.addScaledVector(n, -this.rad); this.g.fx.splash(at, this.ch.fx, 22, 7, n, 1); this.g.fx.ringFacing(at, n, this.ch.fx, { r: .95, life: .24 }); this.g.fx.wave(at, 2.2, .6, .3); }
  wallStrike(n) { this.wcd = .3; const D = this.pos.distanceTo(this.opp.pos); this.flow(.2); if (this.ch.style === 'bow' && !this.beast && D > 6) { this.set('jumpS'); this.vel.set(n.x * 8, 8, n.z * 8); this.mom = .5; this.jumps = 1; return this.shoot(true); } if (D > 15) return this.wallJump(n, null); const a = this.beast ? { ...WALLATK, keys: [[0, 'c_o'], [.3, 'c_x'], [1, 'pounce']], s: { tilt: .8, dir: 1, r: 2.4, claw: 1 }, s2: { tilt: -.8, dir: -1, r: 2.4, claw: 1 } } : byStyle(WALLATK, this.ch.style); this.startAtk({ ...a, d: .3 + D * .021 }, true); this.g.sfx('dash'); this.g.ghost(this); this.g.fx.ringFacing(this.mid.addScaledVector(n, -this.rad), n, this.ch.fx, { r: 1, life: .24 }); }

  jump() { const d = this.jumps; this.set('jumpS'); this.flip = d ? 1 : 0; if (d) { const q = this.dir(); if (q) { const v = Math.max(Math.hypot(this.vel.x, this.vel.z), 7); this.vel.x = q.x * v; this.vel.z = q.z * v; } } this.vel.y = d ? 9.6 : 10.8; this.jumps++; this.anim.sqv += 3.4; { const f = this.ch.fx, v = this.vel; this.g.fx.splash(this.pos.clone().setY(this.pos.y + .1), f, 14, 5, V(-v.x * .05, .5, -v.z * .05), 2); this.g.fx.p({ at: this.pos, n: 16, k: 'streak', c: f.edge, hdr: 1.6, r: .5, shell: 1, up: 8, s: .24, life: .4 }); this.g.fx.wave(this.pos, 1.8, .45, .3); } this.grounded = false; this.g.sfx('jump'); this.g.fx.ring(this.pos.clone().setY(this.pos.y + .05), this.ch.fx, { r: d ? 1.3 : .9, life: .28 }); }
  jumpS(dt, i) { if (this.actions(i, true)) return; this.walk(dt, .95, 4.5); if (this.grounded && this.vel.y <= 0) { this.wst = 0; this.lastWall = null; this.set('idle'); this.land(); } }
  land() { const v = clamp((this.landV || 6) / 14, .35, 1.5), f = this.ch.fx, p = this.pos.clone(); p.y += .08; this.anim.sqv -= 5.5 * v; this.g.fx.splash(p, f, 18 * v | 0, 5 * v, null, 3.5 * v); this.g.fx.ring(p, f, { r: 1.7 * v, life: .4 }); this.g.fx.p({ at: p, n: 5, nor: 1, k: 'smoke', c: this.g.arena.T.stone, sp: 3, flat: .1, s: .35, life: .5, grow: 2.4, a: .4 }); }
  block(dt, i) {
    this.faceOpp(.25); this.vel.x = damp(this.vel.x, 0, 14, dt); this.vel.z = damp(this.vel.z, 0, 14, dt);
    if (this.take('dash') && this.tryDash(i)) return; if (this.take('jump')) return this.jump(); if (!i.block && this.st > .12) this.set('idle');
  }
  charge(dt, i) {
    this.vel.x = damp(this.vel.x, 0, 12, dt); this.vel.z = damp(this.vel.z, 0, 12, dt); this.faceOpp(.1);
    if (this.st > .12) { if (this.mana < 100 && !this.beast) this.thirst = Math.min(100, this.thirst + 20 * dt); this.gain(34 * dt); const f = this.ch.fx, over = this.mana >= 100 && !this.beast; if (this.st - dt <= .12) { this.g.sfx('charge', this); this.g.fx.ring(this.pos.clone().setY(this.pos.y + .06), f, { r: 2.4 }); }
      this.g.fx.p({ at: this.pos.clone().setY(this.pos.y + .1), n: 2, k: 'streak', c: over ? '#ff2b4a' : f.dark ? f.edge : f.edge, hdr: 1.8, r: 1.2, shell: 1, up: over ? 11 : 7, s: .26, life: .5, drag: 1 }); if (Math.random() < dt * 5) this.g.fx.ring(this.pos.clone().setY(this.pos.y + .05), over ? { core: '#ffd0d6', edge: '#ff2b4a' } : f, { r: 1.7, life: .4 }); if (f.dark) this.g.fx.p({ at: this.pos, n: 1, nor: 1, k: 'smoke', c: '#0a0712', r: .8, up: 4, s: .5, life: .6, grow: .1 }); }
    if (!i.charge || i.block) { this.set('idle'); return; } if (this.buf.dash > 0 || this.buf.jump > 0 || this.buf.atk > 0 || this.buf.f > 0 || this.buf.r > 0 || this.buf.q > 0 || this.buf.e > 0) this.set('idle');
  }
  tryDash(i, free) {
    if (this.cd.dash > 0 && !free) return false; if (!this.grounded && this.airDash > 1) return false; if (!free && !this.spend(5)) return false;
    let d = this.forceDir || this.dir(); const o = this.opp, home = !d || d.dot(V(o.pos.x - this.pos.x, 0, o.pos.z - this.pos.z).normalize()) > .8; if (!d) d = V(Math.sin(yawTo(this.pos, o.pos)), 0, Math.cos(yawTo(this.pos, o.pos)));
    if (!this.grounded) this.airDash++; this.set('dash', { dd: d, home, inv: .17, pd: 0 }); this.cd.dash = .22; this.yaw = Math.atan2(d.x, d.z); this.g.sfx('dash'); this.g.ghost(this); this.g.fx.splash(this.mid, this.ch.fx, 16, 6, d.clone().negate(), 1); this.g.fx.wave(this.mid, 2.2, .6, .3); this.run = 1; this.flow(.05); return true;
  }
  dash(dt, i) {
    if (this.st > .05 && this.buf.jump > 0) { this.buf.jump = 0; return this.leap(); }
    const o = this.opp, T = this.beast ? .24 : .2, sp = this.beast ? 31 : 27; if (this.home) { const y = yawTo(this.pos, o.pos), D = dist2(this.pos, o.pos); if (D < 1.9) { this.vel.set(0, 0, 0); this.st = T; } else { this.dd.set(Math.sin(y), 0, Math.cos(y)); this.yaw = y; } if (Math.abs(o.pos.y - this.pos.y) > .6 && D < 9) this.vel.y = clamp((o.pos.y - this.pos.y) * 5, -14, 14); else this.vel.y = Math.max(0, this.vel.y * .5); } else this.vel.y = 0;
    this.vel.x = this.dd.x * sp; this.vel.z = this.dd.z * sp; this.g.fx.p({ at: this.mid, n: 2, k: 'streak', c: this.ch.fx.edge, hdr: 1.6, r: .3, ry: .6, dir: this.dd.clone().negate(), sp: 5, s: .22, life: .3 }); if (this.ch.fx.dark) this.g.fx.p({ at: this.mid, n: 2, nor: 1, k: 'smoke', c: '#0a0712', r: .3, ry: .5, s: .55, life: .35, grow: .1 });
    if (this.buf.atk > 0 && this.st > .06) { this.buf.atk = 0; const D = dist2(this.pos, o.pos); if (this.ch.style === 'bow' && !this.beast && D > 5.5) return this.beginAttack(!this.grounded); return this.startAtk(this.beast ? PASSB : !this.grounded ? byStyle(DASHATK, this.ch.style) : byStyle(PASS, this.ch.style), !this.grounded); }
    if (this.st >= T) { const kp = this.dir() ? .55 : .25; this.vel.x *= kp; this.vel.z *= kp; this.g.fx.splash(this.mid, this.ch.fx, 9, 5, this.dd, 1); this.set(this.grounded ? 'idle' : 'jumpS'); }
  }
  substitute() { // dissipar: escapa do combo reaparecendo atrás do atacante
    if (this.cd.sub > 0 || this.mana < 30 || this.state === 'held' || this.state === 'frozen' || !this.g.live) return false; this.mana -= 30; this.cd.sub = 7; const g = this.g, o = this.opp, f = this.ch.fx; this.burst(); g.ghost(this, .5); const b = o.fwd; this.pos.set(o.pos.x - b.x * 2.3, Math.max(o.pos.y, 0), o.pos.z - b.z * 2.3); this.vel.set(0, 0, 0); this.kbv.set(0, 0, 0); g.arena.collide(this.pos, this.rad, this.H); this.set(this.pos.y > .3 ? 'jumpS' : 'idle'); this.faceOpp(); this.inv = .45; this.burst(); g.sfx('sub'); g.ui.pop(this.slot, 'Dissipou'); for (const r of this.ribbons.r) r.init = false; return true;
  }
  burst(n = 26) { const f = this.ch.fx; this.g.fx.p({ at: this.mid, n, c: f.edge, hdr: 2, sp: 7, s: .35, life: .5, r: .3, ry: .8 }); this.g.fx.p({ at: this.mid, n: 12, nor: 1, k: 'smoke', c: f.dark ? '#0a0712' : f.edge, sp: 3, s: .8, life: .6, r: .3, ry: .7 }); }

  beginAttack(air) {
    const o = this.opp, D = this.pos.distanceTo(o.pos), st = this.ch.style, sp = Math.hypot(this.vel.x, this.vel.z), d = this.dir(), to = V(o.pos.x - this.pos.x, 0, o.pos.z - this.pos.z).normalize(); if (this.ct < 0) this.ci = 0;
    if (st === 'bow' && !this.beast && D > 5.2) return this.shoot(air);
    if (!air && this.ci === 0 && this.run > .5 && sp > this.ch.speed * .9 && D > 2.6 && D < 8.5 && d && d.dot(to) > .6) return this.startAtk(this.beast ? PASSB : byStyle(PASS, st), false);
    if (this.beast) return this.startAtk(COMBOS.beast[this.ci++ % 5], air); if (air) return this.startAtk(byStyle(AIR[Math.min(this.ci++, 2) % 3], st), true); const L = COMBOS[st]; this.startAtk(L[this.ci++ % L.length], false);
  }
  mirrorAtk(a) { return this.beast ? a : byStyle(a, this.ch.style); }
  startAtk(a, air) {
    const sp = this.ch.atkSpeed * (this.beast ? 1.15 : 1) * (1 + .12 * this.em), vx = this.vel.x, vz = this.vel.z; this.set('attack', { a, did: 0, hitOk: false, airA: air, lj: 0 }); this.vel.x = vx; this.vel.z = vz; this.dur = a.d / sp; this.play(a.keys, this.dur, { spin: a.spin, rate: 36 }); this.threat = a.heavy === 1 ? 1.5 : 1; if (a.arm) this.armor = this.dur * .6; this.hx = null;
    const D = dist2(this.pos, this.opp.pos); if (D < 11) this.faceOpp(); else { const d = this.dir(); if (d) this.yaw = Math.atan2(d.x, d.z); } if (a.pass || a.dive) this.pd3 = this.opp.pos.clone().sub(this.pos).normalize(); this.g.sfx(a.heavy ? 'swingH' : 'swing', this);
  }
  // arranca um objeto do cenário e arremessa
  throwObj() { if (this.cd.g > 0) return false; const o = this.g.arena.grabbable(this.pos); this.set('skill', { sk: 'g' }); this.cd.g = o ? 1.2 : 3.5; this.threat = 0; this.wait = 0; this.gen = SKILLS.beast_g(this, this.g, o); return true; }
  shoot(air) { const vx = this.vel.x, vz = this.vel.z; this.ci = (this.ci + 1) % 4; const heavy = this.ci === 0; this.set('attack', { a: null, did: 0, airA: air, hitOk: false }); this.vel.x = vx; this.vel.z = vz; this.dur = (heavy ? .5 : SHOT.d) / this.ch.atkSpeed; this.play(air ? 'draw_up' : 'draw', this.dur, { rate: 30 }); this.faceOpp(); this.shot = heavy; }

  physics(dt) {
    const p = this.pos, A = this.g.arena; if (this.state === 'dead' && this.gone) return; if (!this.fly) { const gr = this.state === 'attack' && this.a?.dive ? 0 : this.state === 'attack' && this.airA ? .32 : this.state === 'air' ? .82 : Math.abs(this.vel.y) < 3.2 ? .66 : this.vel.y < 0 ? 1.12 : 1; this.vel.y -= G * gr * dt; if (this.state === 'attack' && this.airA && this.vel.y < -3) this.vel.y = -3; }
    const vx = this.vel.x + this.kbv.x, vz = this.vel.z + this.kbv.z, sp = Math.hypot(vx, vz), n = Math.max(1, Math.ceil(sp * dt / .3)); let hit = null;
    if (this.state !== 'frozen' && this.state !== 'held') for (let k = 0; k < n; k++) { p.x += vx * dt / n; p.z += vz * dt / n; hit = A.collide(p, this.rad, this.H) || hit; }
    this.kbv.multiplyScalar(Math.exp(-(this.grounded ? 5.5 : 2.2) * dt)); if (this.state !== 'held') p.y += this.vel.y * dt;
    const o = this.opp; if (o && !this.fly && !o.fly && o.vis && Math.abs(o.pos.y - p.y) < 1.4 && !(this.state === 'attack' && this.a && (this.a.pass || this.a.dive)) && !(o.state === 'attack' && o.a && (o.a.pass || o.a.dive)) && this.state !== 'dash' && this.state !== 'down' && o.state !== 'down') { const d = dist2(p, o.pos), m = this.rad + o.rad; if (d < m && d > .001) { const k = (m - d) * .5 / d, x = (p.x - o.pos.x) * k, z = (p.z - o.pos.z) * k; p.x += x; p.z += z; } }
    if (hit) { // bater em coisas arremessado quebra e machuca
      const kb = this.kbv.length(); if (this.helpless && kb > 9 && !this.splat) { this.splat = 1; const d = this.kbv.clone().normalize(); if (hit.hp) A.damage(hit, 140, d); this.g.dot(this, 34); this.g.shake(.5); this.g.sfx('crash'); this.g.fx.ringFacing(this.mid, d, this.ch.fx, { r: 2.4 }); this.kbv.multiplyScalar(-.25); if (this.state === 'hit') { this.vel.y = 5; this.set('air'); } }
      else if (hit.h && this.tryWall(hit)) { /* agarrou a parede */ }
      else if (hit.h && !hit.edge && !this.helpless && !this.grounded && !this.fly && this.vel.y < 6) { const top = hit.y0 + hit.h - p.y; if (top > 0 && top < 1.25 && this.dir()) { this.vel.y = 7.5; } } // sobe na beirada
      else if (hit.hp && this.state === 'dash') { if ((hit.kind === 'urna' || hit.kind === 'cristal' || hit.kind === 'bloco') && A.damage(hit, this.beast ? 120 : 60, this.dd, this)) this.g.broke(this, hit); }
      this.touch = hit;
    } else this.touch = null;
    const f = A.floor(p.x, p.z, p.y); if (p.y <= f && this.vel.y <= 0 || (this.grounded && this.vel.y <= 0 && p.y - f < .5 && !this.fly)) { if (!this.grounded) this.landV = -this.vel.y; p.y = f; this.vel.y = 0; this.grounded = true; this.jumps = 0; this.airDash = 0; } else this.grounded = false;
    if (p.y < f) p.y = f; if (!this.helpless) this.splat = 0;
  }

  /* ---------- transformação ---------- */
  goBeast() { this.set('skill'); this.thirst = 0; const g = this.g; this.inv = 1.9; this.gen = (function* (f) { f.vel.set(0, 0, 0); f.play('charge', 1); g.cine(f, 'Forma bestial', 1.55, 'beast'); yield .5; f.anim.form(true); f.beast = 30; f.play('roar', 1, { rate: 20 }); g.sfx('roar', f); g.shake(1); g.flash(f.ch.fx.edge, .6); g.fx.dome(f.mid, f.ch.fx, 6, .7); g.fx.ring(f.pos.clone().setY(f.pos.y + .1), f.ch.fx, { r: 9, life: .7 }); g.fx.crack(f.pos, f.ch.fx, 4); f.burst(60); f.mana = 100; if (f.opp.pos.distanceTo(f.pos) < 7) g.hit(f, f.opp, { dmg: 30, kb: 18, up: 6, heavy: 1, unblock: 1 }); yield .75; f.play('idle_beast', 1, { rate: 14 }); yield .28; f.set('idle'); f.cd.q = f.cd.e = f.cd.r = 0; })(this); this.wait = 0; }
  endBeast() { this.beast = 0; this.anim.form(false); this.burst(30); this.cd.q = this.cd.e = this.cd.r = 1; this.g.sfx('sub'); this.ci = 0; }
  skillInfo(k) { return this.beast ? BEAST_SKILLS[k] : this.ch.skills[k]; }
  trySkill(k) { const s = this.skillInfo(k); if (this.cd[k] > 0) return false; const id = (this.beast ? 'beast' : this.ch.id) + '_' + k; if (!this.spend(s.cost)) return false; this.set('skill', { sk: k }); this.cd[k] = s.cd; this.faceOpp(); this.threat = k === 'r' && !this.beast ? 3 : 2; this.wait = 0; this.gen = SKILLS[id](this, this.g); return true; }
  skill(dt) {
    if (!this.fly) { this.vel.x = damp(this.vel.x, 0, this.grounded ? 9 : 2, dt); this.vel.z = damp(this.vel.z, 0, this.grounded ? 9 : 2, dt); } const gen = this.gen; this.tick?.(dt); if (this.gen !== gen) return;
    this.wait -= dt; let guard = 0; while (this.wait <= 0 && this.gen === gen && guard++ < 50) { const r = gen.next(); if (this.gen !== gen) return; if (r.done) { this.set(this.grounded ? 'idle' : 'jumpS'); return; } this.wait += r.value; }
    if (this.buf.dash > 0 && this.canCancel && this.st > .2) { this.canCancel = false; this.buf.dash = 0; this.set('idle'); this.tryDash(this.inp); }
  }
  attack(dt, i) {
    const g = this.g, a = this.a, u = this.st / this.dur;
    if (!a) { const d = this.dir(), k = this.ch.speed * .72; this.vel.x = damp(this.vel.x, d ? d.x * k : 0, this.airA ? 1.5 : 6, dt); this.vel.z = damp(this.vel.z, d ? d.z * k : 0, this.airA ? 1.5 : 6, dt); this.anim.draw = u < .45 ? u / .45 : 0; if (!this.did) this.faceOpp(); if (u > .45 && !this.did) { this.did = 1; g.arrow(this, this.shot); } }
    else {
      const D = dist2(this.pos, this.opp.pos), f = this.fwd, o = this.opp, q = this.dir(), EM = 1 + .2 * this.em;
      if (a.pass || a.dive) { // atravessa: direção travada, sem frear no alvo
        if (u < a.hit && D > 1.6) { this.pd3 = o.pos.clone().sub(this.pos).normalize(); this.faceOpp(.5); } const k = u < .62 ? 1 : 1 - (u - .62) / .38 * .55; this.vel.x = this.pd3.x * a.go * k * EM; this.vel.z = this.pd3.z * a.go * k * EM; if (a.dive) this.vel.y = u < .7 ? this.pd3.y * a.go : Math.max(this.vel.y, -6); if (Math.random() < .5) this.g.ghost(this, .2);
        if (!this.did && (u >= a.hit || D < a.r * .75) && this.pos.distanceTo(o.pos) < a.r + .4) { this.did = 1; if (a.s) g.swing(this, a); if (a.s2) g.swing(this, { ...a, s: a.s2 }); const r = g.melee(this, { ...a, wide: 1 }); if (this.state !== 'attack') return; this.hitOk = r === 'hit' || r === 'armor'; if (this.hitOk) this.flow(.22); }
      } else {
        const go = u < a.hit + .14 ? (D > 3.4 && D < 8.5 ? Math.max(a.go, 22) : a.go) : 0, k = go && D < 9 ? clamp((D - 1.35) / 1.1) : go ? .5 : 0, sd = a.side && D < 4 ? a.side * 4.2 * (1 - u) : 0, qx = q ? q.x * 3.2 : 0, qz = q ? q.z * 3.2 : 0; this.vel.x = damp(this.vel.x, (f.x * go * k + f.z * sd) * EM + qx, go ? 24 : 9, dt); this.vel.z = damp(this.vel.z, (f.z * go * k - f.x * sd) * EM + qz, go ? 24 : 9, dt); if (u < a.hit + .1 && D < 11) this.faceOpp(.35);
        if (this.airA && o.state === 'air' && D < 3.8) this.vel.y = clamp((o.pos.y - this.pos.y) * 7, -5, 8);
        if (u >= a.hit && !this.did) { this.did = 1; if (a.s) g.swing(this, a); const r = g.melee(this, a); if (this.state !== 'attack') return; this.hitOk = r === 'hit' || r === 'armor'; if (this.hitOk) this.flow(this.airA ? .09 : .045); if (a.slam) { const p = this.pos.clone().addScaledVector(f, 1.9); g.fx.crack(p, this.ch.fx, a.slam, 3); g.fx.ring(p.setY(p.y + .08), this.ch.fx, { r: a.slam * 1.3 }); g.shake(.4); g.sfx('slam'); } }
      }
      if (a.s2 && u >= a.hit + .16 && this.did === 1) { this.did = 2; g.swing(this, { ...a, s: a.s2 }); }
      if (a.launch && this.hitOk && this.did && !this.lj) { this.lj = 1; this.airA = true; this.grounded = false; this.vel.y = 11.2; this.jumps = 1; }
    }
    if (u > (a ? a.hit : .5)) { // cancelamentos deixam a luta fluida
      if (a && this.hitOk && !this.airA && !a.launch && this.take('jump')) { this.lj = 0; return this.startAtk(this.mirrorAtk(LAUNCH), false); }
      for (const k of ['r', 'q', 'e']) if (this.buf[k] > 0) { this.buf[k] = 0; if (this.trySkill(k)) return; } if (this.buf.dash > 0) { this.buf.dash = 0; if (this.tryDash(i, this.hitOk)) return; } if (this.airA && this.buf.jump > 0) { if (this.stomp()) return; if (this.jumps < 2) { this.buf.jump = 0; return this.jump(); } } if (i.block && this.grounded && !(a && a.heavy === 1 && u < .8)) return this.set('block');
    }
    if (u > (a ? a.can : SHOT.can) && this.buf.atk > 0 && !(a && a.heavy === 1 && u < .88)) { this.buf.atk = 0; this.ct = .5; return this.beginAttack(!this.grounded); }
    if (u >= 1) { this.ct = .32; this.ci = a && (a.kb && a.heavy === 1) ? 0 : this.ci; this.set(this.grounded ? 'idle' : 'jumpS'); }
  }

  /* ---------- apanhando ---------- */
  hit(dt) { this.vel.x = damp(this.vel.x, 0, 10, dt); this.vel.z = damp(this.vel.z, 0, 10, dt); if (this.take('dash') && this.substitute()) return; if (this.st > this.stun) this.set(this.grounded ? 'idle' : 'jumpS'); }
  stagger(dt) { this.vel.x = damp(this.vel.x, 0, 8, dt); this.vel.z = damp(this.vel.z, 0, 8, dt); if (this.st > this.stun) this.set('idle'); }
  air(dt) { this.vel.x = damp(this.vel.x, 0, 1.5, dt); this.vel.z = damp(this.vel.z, 0, 1.5, dt); if (this.take('dash') && this.substitute()) return; if (this.grounded && this.st > .12) { if (this.landV > 15) { this.g.fx.crack(this.pos, this.ch.fx, 2.2, 3); this.g.shake(.45); this.g.sfx('slam'); } else this.g.sfx('fall'); this.g.fx.p({ at: this.pos, n: 14, nor: 1, k: 'smoke', c: this.g.arena.T.stone, sp: 6, flat: .15, s: .6, life: .6, grow: 2, a: .6 }); this.set('down'); } }
  down(dt) { this.airHits = 0; this.vel.x = damp(this.vel.x, 0, 7, dt); this.vel.z = damp(this.vel.z, 0, 7, dt); if (this.st > .3) this.inv = Math.max(this.inv, .1); const i = this.inp || {}; if (this.st > .75 || (this.st > .42 && (i.x || i.y || i.world || this.buf.jump > 0 || this.buf.dash > 0))) { this.set('getup'); this.inv = .55; } }
  getup() { if (this.st > .26) this.set('idle'); }
  frozen(dt) { this.vel.x = this.vel.z = 0; if (this.inp?.press?.length) this.froze -= .035 * this.inp.press.length; if (this.st > this.froze) { this.g.shatter(this); this.set('idle'); } }
  held() { this.vel.set(0, 0, 0); if (this.st > 4) this.set('idle'); }
  clash() { this.fly = false; this.clip = null; this.vel.set(0, 0, 0); this.kbv.set(0, 0, 0); this.faceOpp(); }
  dead(dt) { this.vel.x = damp(this.vel.x, 0, 3, dt); this.vel.z = damp(this.vel.z, 0, 3, dt); }
  win() { this.vel.x = this.vel.z = 0; }

  /* ---------- visual ---------- */
  animate(dt) {
    const a = this.anim, b = this.body, s = this.state, sp = Math.hypot(this.vel.x, this.vel.z), g = this.g; let gr = this.grounded;
    a.wall = s === 'wall'; if (a.wall && this.wn) { const n = this.wn, tx = V(n.z, 0, -n.x), F = V(tx.x * this.wal * 9.5, this.wup, tx.z * this.wal * 9.5); if (F.length() < 1.5) F.set(0, 1, 0); F.normalize(); const U = n.clone().multiplyScalar(.92).add(V(0, .28 * Math.abs(this.wal), 0)); U.addScaledVector(F, -U.dot(F)).normalize(); _q.setFromRotationMatrix(_m.makeBasis(U.clone().cross(F), U, F)); b.root.position.copy(this.pos).addScaledVector(n, -this.rad * .95); b.root.position.y += .45; } else { _q.setFromAxisAngle(_y, this.yaw); b.root.position.copy(this.pos); }
    const wk = this.wasW = a.wall ? 1 : Math.max(0, (this.wasW || 0) - dt * 4.5); if (wk > 0 && dt > 0) b.root.quaternion.slerp(_q, 1 - Math.exp(-(a.wall ? 22 : 14) * dt)); else if (wk <= 0) b.root.quaternion.copy(_q); b.root.visible = this.vis > 0;
    const fl = s === 'jumpS' && this.flip && a.tilt < TAU - .5, pose = { jumpS: fl ? 'tuck' : this.mom > .02 && sp > 10 ? 'leap' : this.vel.y > 1 ? 'jump' : 'fall', block: 'block', charge: 'charge', dash: 'dash', hit: this.hv || 'hit1', stagger: 'hit2', air: 'air', down: 'down', getup: 'getup', held: 'hit1', win: 'win', dead: this.grounded ? 'down' : 'air', frozen: 'hit1' }[s];
    if (dt > 0 || a.first) {
      if (this.clip) { const c = this.clip; c.t += dt; const [A, B, u] = a.sampleClip(c.keys, clamp(c.t / c.dur)); a.apply(A, B, u, dt, c.rate); if (c.spin) { const k = clamp((c.t / c.dur - .1) / .55); a.spin = c.spin * k * k * (3 - 2 * k); } }
      else if (s === 'clash') a.apply(...a.sampleClip([[0, this.beast ? 'c_x' : { fists: 'd_s', sickle: 'x_s' }[this.ch.style] || 't_s']], 1), dt, 18);
      else if (pose) { a.oneHand = s === 'air' || s === 'down' || s === 'dead'; if (s !== 'frozen' || this.st < .06) a.apply(...a.sampleClip([[0, pose]], 1), dt, s === 'hit' ? 30 : s === 'air' ? 13 : 19); a.tilt = s === 'jumpS' && this.flip ? Math.min(TAU, a.tilt + dt * (this.beast ? 11 : 13.5)) : 0; }
      else if (s === 'wall') a.loco(dt, clamp(Math.hypot(this.wal * 9.5, this.wup) / 8, .3, 1), 8);
      else a.loco(dt, clamp(sp / (this.ch.speed * (this.beast ? 1.4 : 1))), sp);
    }
    if (a.beast && s === 'idle') a.oneHand = true;
    // corpo líquido: inclina nas curvas, estica no salto e no dash, achata ao cair
    const v3 = Math.hypot(this.vel.x + this.kbv.x, this.vel.y, this.vel.z + this.kbv.z), top = this.ch.speed * (this.beast ? 1.4 : 1), act = s === 'attack' || s === 'skill', dash = s === 'dash', loco = s === 'idle' || s === 'jumpS';
    if (dt > 0) { const yr = angDiff(this.py ?? this.yaw, this.yaw) / dt; this.py = this.yaw; const ac = clamp((sp - (this.psp || 0)) / dt * .006, -.16, .16); this.psp = sp; a.roll = damp(a.roll, loco && gr ? clamp(-yr * sp * .009, -.42, .42) : 0, 8, dt); a.pitch = damp(a.pitch, loco && gr ? ac : s === 'jumpS' ? clamp(-this.vel.y * .012, -.12, .16) : 0, 7, dt); a.squash(dt, dash ? -.07 : !gr && !this.fly ? clamp(Math.abs(this.vel.y) * .011, 0, .15) : 0); a.long = damp(a.long, dash ? .3 : act && this.st < .16 ? .07 : 0, dash ? 24 : 9, dt); }
    this.beastV = damp(this.beastV, this.beast ? 1 : 0, 7, dt); { const H = this.ch.body.h * (1 + .07 * this.beastV), y = 1 + a.sq, w = 1 / Math.sqrt(y); b.inner.scale.set(H * w, H * y, H * w * (1 + a.long)); }
    if (b.weapons.length > 1 && this.ch.style === 'sickle') { const sl = s === 'attack' && this.a?.sling ? this.a.sling * Math.sin(clamp((this.st / this.dur - .08) / .72) * Math.PI) : 0; b.weapons.forEach((w, i) => { w.position.y = -.088 - sl * (i ? .75 : 1); w.rotation.x = sl > .02 ? -1.2 * Math.min(1, sl) : 0; }); }
    a.finish(Math.max(dt, .0001), gr && !this.fly); this.ribbons.alpha(this.vis > 0 ? 1 : 0); this.ribbons.update(Math.max(dt, .004), 0, dash ? .1 : act ? .45 : 1 - .45 * clamp(v3 / top));
    const bw = b.weapon, fx = this.ch.fx; this.trail.update(this.beast ? b.b.hR : bw, this.beast ? (b.model ? V(0, -.22, .26) : V(-.03, -.13, .3)) : bw.userData.tip, this.beast ? V(0, -.09, .1) : bw.userData.base, (s === 'attack' && this.a) || s === 'skill', dt);
    const en = (dash ? 2.1 : s === 'charge' ? 1.5 : s === 'skill' ? (g.cin && g.cin.f === this && this.beast ? .55 : 1.45) : s === 'attack' ? 1.25 : s === 'clash' ? 1.9 : s === 'frozen' || s === 'dead' ? 0 : clamp(v3 / top) * .95) + this.beastV * .35; _s.set(this.vel.x + this.kbv.x, this.vel.y, this.vel.z + this.kbv.z); if (this.vis <= 0 || this.fly && v3 > 40) _s.set(0, 0, 0);
    b.flow(dt, this.ch.look.style === 'magma' ? en * (this.beast ? .5 : .68) : en, _s, dash ? .02 : .0125); this.melt = damp(this.melt || 0, dash ? .62 : 0, dash ? 30 : 9, dt); b.set('uMelt', this.melt); this.streams.m.visible = this.vis > 0; if (this.vis > 0) this.streams.update(dt, (dash ? 1.5 : act ? .8 : .3 + .75 * clamp(v3 / top)) * (1 + .35 * this.em), act ? .9 : 0); else this.streams.cut();
    b.set('uBeast', this.beastV); b.set('uTime', g.time); b.set('uHit', this.hitF); b.set('uIce', s === 'frozen' ? 1 : 0); b.set('uBurn', this.burn > 0 ? 1 : 0);
    if (dt > 0 && this.vis > 0 && s !== 'frozen') {
      // mana que se solta da pele
      this.emi += dt * (7 + 34 * clamp(v3 / top) + (dash ? 130 : 0) + (act ? 34 : 0) + this.beastV * 22) * (s === 'dead' ? .3 : 1); let n = 0; while (this.emi > 1 && n++ < 8) { this.emi--; b.surface(_u); const fast = v3 > 3; if (fx.dark && Math.random() < .4) g.fx.p({ at: _u, n: 1, nor: 1, k: 'smoke', c: '#0a0616', up: .7, sp: .3, dir: _s, spread: 0, s: .2, life: .5, grow: .2, sp0: 0 }); else g.fx.p({ at: _u, n: 1, k: fast ? 'drop' : 'soft', c: Math.random() < .3 && !fx.dark ? fx.core : fx.edge, hdr: 1.5, dir: fast ? _s.clone().multiplyScalar(.022) : null, sp: fast ? 7 : .25, spread: .3, up: fast ? .8 : .75, s: fast ? .10 : .07, life: fast ? .5 : 1.1, grow: .25, drag: 1.6 }); }
      // chão reage: rastro de mana e ondas na água
      if (this.pos.y < .3) { const k = (.007 + .0105 * Math.min(sp, 12) + (dash ? .16 : 0)) * dt * 60 * (fx.dark ? .8 : 1) * (1 + .5 * this.beastV); if (this.fp.distanceTo(this.pos) > 3) this.fp.copy(this.pos); g.arena.splat(this.fp, this.pos, dash ? .5 : .34, -(.0035 * Math.min(sp, 14) + (dash ? .05 : 0)), this.col, k); if ((this.pulse -= dt) < 0) { this.pulse = 1.35; if (sp < 1) g.arena.splat(this.pos, this.pos, .55, -.10, this.col, .22); } } this.fp.copy(this.pos);
    }
    if (this.beast && dt > 0 && fx.dark) g.fx.p({ at: this.mid, n: 1, nor: 1, k: 'smoke', c: '#0a0712', r: .3, ry: .4, up: 1.5, s: .5, life: .45, grow: .1 });
  }
  dispose() { this.body.dispose(); this.ribbons.dispose(); this.trail.dispose(); this.streams.dispose(); }
}
