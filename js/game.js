// Partida: acertos, projéteis, choque de habilidades, câmera cinematográfica, rounds.
import * as THREE from 'three';
import { V, clamp, lerp, damp, angDiff, rand, dist2, yawTo, TAU, smooth } from './util.js';
import { Fighter } from './fighter.js';
import { Arena } from './arena.js';
import { FX, warmKinds } from './fx.js';
import { AI } from './ai.js';
import { aim } from './skills.js';
import { View, SharedView } from './camera.js';

export class Game {
  constructor(opt) { // {scene, chars:[a,b], arena, mode:'bot'|'p2'|'demo', level, rounds, split, ui, audio, onEnd, input, settings}
    Object.assign(this, opt); this.scene = opt.scene; this.fx = new FX(this.scene); this.fx.density = opt.settings.quality === 0 ? .5 : 1; this.arena = new Arena(this.scene, opt.arena, this.fx, { r: opt.R?.r, quality: opt.settings.quality }); this.fx.floor = (...x) => this.arena.splat(...x); this.time = 0; this.f = []; this.f = [new Fighter(this, opt.chars[0], 0), new Fighter(this, opt.chars[1], 1)];
    if (opt.chars[0].id === opt.chars[1].id) { const b = this.f[1].body; for (const m of new Set([b.mat, b.matB, b.wmat])) { m.uniforms.uDeep.value.lerp(new THREE.Color('#ffffff'), .22); m.uniforms.uBase.value.lerp(new THREE.Color('#ffffff'), .34); } b.omat.uniforms.uC.value.set('#ffffff'); }
    this.ai = [this.mode === 'demo' ? new AI(this.f[0], 2) : null, this.mode !== 'p2' ? new AI(this.f[1], this.mode === 'demo' ? 2 : this.level) : null];
    this.views = this.mode === 'p2' ? (this.split ? [new View(0), new View(1)] : [new SharedView()]) : [new View(0)]; this.shots = []; this.round = 0; this.slow = 1; this.slowT = 0; this.shakeV = 0; this.cin = null; this.cl = null; this.clashCd = 0; this.clank = 0; this.post = { dark: 0, flash: 0, flashC: new THREE.Color(), imp: 0, radial: 0 }; this.darkT = 0; this.darkV = 0; this.fx.movers = this.f; this.log = {}; this.totalT = 0; this.startRound();
  }
  sfx(n, f) { this.audio?.play(n, f ? { pitch: { vhezkar: 1.08, ilzhae: 1.28, bhorgram: .72, syvhael: 1 }[f.ch.id], pan: 0 } : {}); }
  shake(k) { this.shakeV = Math.min(1.8, Math.max(this.shakeV, k)) * 1; }
  flash(c, k) { if (this.settings.flash) { this.post.flash = Math.max(this.post.flash, k); this.post.flashC.set(c); } }
  impact() { if (this.settings.flash) this.post.imp = .13; this.stopAll(.13); }
  dark(k, t) { this.darkV = k; this.darkT = t; }
  stopAll(t) { for (const f of this.f) f.stop = Math.max(f.stop, t); }
  camYaw(slot) { return (this.views[slot] || this.views[0]).yaw; }
  startRound() {
    this.round++; this.live = false; this.over = null; this.phase = 'intro'; this.pt = 0; this.timer = 99; this.fx.clear(); for (const s of this.shots) this.scene.remove(s.m); this.shots = []; if (this.cl) this.ui.clash(null); this.cl = null; this.cin = null; this.focus = null;
    this.f[0].reset(V(0, 0, -5.2), 0); this.f[1].reset(V(0, 0, 5.2), Math.PI); for (const v of this.views) v.snap(this); this.ui.round(this);
  }

  /* ---------- acertos ---------- */
  hit(a, d, h) {
    const dirv = V(d.pos.x - a.pos.x, 0, d.pos.z - a.pos.z); if (dirv.lengthSq() < .001) dirv.copy(a.fwd); dirv.normalize(); if (!this.live && this.mode !== 'demo') return 'miss'; if (d.state === 'dead' || this.cl) return 'miss';
    if (!h.sure) {
      if (d.inv > 0) { if (d.state === 'dash' && !h.ult && !d.pd) { d.pd = 1; d.gain(9); this.ui.pop(d.slot, 'Esquiva perfeita'); this.slowmo(.35, .28); this.sfx('perfect'); } return 'miss'; } if (d.state === 'held') return 'miss';
      if ((h.lvl || 0) >= 2 && d.threat >= 2 && this.clashCd <= 0 && !h.proj) { this.startClash(a, d, h.lvl === 3 || d.threat === 3 ? 230 : 130); return 'clash'; }
      if (d.state === 'block' && !h.unblock) {
        const face = Math.abs(angDiff(d.yaw, yawTo(d.pos, a.pos))) < 1.9; if (face) {
          const at = d.mid.addScaledVector(d.fwd, .7); if (d.st < .17 && !h.ult) { this.fx.ringFacing(at, dirv, { core: '#fff', edge: '#fff' }, { r: 2 }); this.fx.p({ at, n: 24, k: 'streak', c: '#fff', hdr: 2.5, sp: 14, s: .28, life: .35 }); this.sfx('parry'); this.ui.pop(d.slot, 'Aparo'); d.gain(12); if (!h.proj) { a.set('stagger', { stun: .75 }); a.kbv.copy(dirv).multiplyScalar(-7); } this.slowmo(.3, .25); return 'parry'; }
          d.guard -= h.dmg * (h.ult ? .5 : .42) * (a.beast ? 1.3 : 1); this.dot(d, h.dmg * (h.ult ? .3 : .1)); d.kbv.copy(dirv).multiplyScalar(h.heavy ? 8 : 4); this.sfx('block'); this.fx.p({ at, n: 9, k: 'streak', c: d.ch.fx.edge, hdr: 2, sp: 9, s: .2, life: .25 }); this.fx.ringFacing(at, dirv, d.ch.fx, { r: .9, life: .2 }); a.stop = Math.max(a.stop, .03);
          if (d.guard <= 0) { d.guard = 60; d.set('stagger', { stun: 1.25 }); this.ui.pop(d.slot, 'Defesa quebrada'); this.sfx('shatter'); this.fx.dome(d.mid, d.ch.fx, 1.8, .4); this.shake(.5); } return 'block';
        }
      }
    }
    // dano
    a.combo.n = a.combo.t > 0 ? a.combo.n + 1 : 1; if (a.combo.n === 1) a.combo.dmg = 0; a.combo.t = 1.5; const scale = h.ult ? 1 : Math.max(.42, 1 - (a.combo.n - 1) * .045), dmg = h.dmg * a.ch.power * (1 + .15 * a.em) * (a.beast ? 1.32 : 1) * (d.beast ? .88 : 1) * scale;
    a.combo.dmg += dmg; a.stats.hits++; a.stats.best = Math.max(a.stats.best, a.combo.n); a.stats.dmg += dmg; if (!h.ult) a.gain(clamp(dmg * .13, 1.2, 9)); d.gain0(dmg * .045); if (a.beast) a.hp = Math.min(a.maxHp, a.hp + dmg * .14); d.thirst = d.beast ? 0 : Math.min(100, d.thirst + dmg * .10); if (!a.beast) a.thirst = Math.min(100, a.thirst + dmg * .12 * (1 + a.em));
    const at = d.mid.addScaledVector(dirv, -.35); this.fx.hit(at, dirv, a.ch.fx, h.heavy, d.ch.fx); d.hitF = 1; this.sfx(h.heavy ? 'hitH' : 'hit'); const hs = h.stop ?? (h.heavy === 1 ? .085 : h.proj ? .02 : .03); a.stop = Math.max(a.stop, h.proj ? 0 : hs); d.stop = Math.max(d.stop, hs); this.shake(h.heavy ? .42 : .14); if (h.heavy) this.post.radial = Math.max(this.post.radial, .5); if (h.burn) { d.burn = h.burn; d.burnT = .25; }
    d.hp -= dmg; this.ui.dmg?.(d, dmg); if (d.hp <= 0) { this.kill(a, d, dirv, h); return 'hit'; }
    if (d.armor > 0 && !h.ult && !h.freeze && !(h.heavy === 1 && h.lvl >= 2)) return 'armor';
    const nk = d.state === 'air' || !d.grounded || d.state === 'frozen'; if (h.freeze) { d.set('frozen', { froze: h.freeze }); d.vel.set(0, 0, 0); d.kbv.set(0, 0, 0); for (let i = 0; i < 7; i++) { const t = i / 7 * TAU; this.fx.spike(d.pos.clone().add(V(Math.cos(t) * .6, 0, Math.sin(t) * .6)), ICE_(), { h: rand(.7, 1.5), w: .5, life: h.freeze, lx: Math.sin(t) * .5, lz: -Math.cos(t) * .5 }); } this.sfx('ice'); return 'hit'; }
    d.yaw = yawTo(d.pos, a.pos); if (h.pull) { const k = V(a.pos.x - d.pos.x, 0, a.pos.z - d.pos.z).multiplyScalar(3 * h.pull); d.kbv.copy(k); } else d.kbv.copy(dirv).multiplyScalar(h.kb ?? 3.2);
    if (h.up || nk) { d.airHits++; d.set('air'); d.grounded = false; d.vel.y = (h.up ?? 3.4) * (h.up < 0 ? 1 : Math.max(.45, 1 - d.airHits * .07)); if (h.up < 0) d.vel.y = h.up; } else { d.set('hit', { stun: h.stun || .36, hv: Math.random() < .5 ? 'hit1' : 'hit2' }); d.anim.first = false; }
    return 'hit';
  }
  dot(d, n) { if (this.cl || d.state === 'dead') return; d.hp -= n; if (d.hp <= 0) { if (d.state === 'held') d.hp = 1; else this.kill(d.opp, d, d.fwd.negate(), {}); } }
  melee(a, h) {
    const d = a.opp, p = a.pos; const wd = a.fwd; for (const o of this.arena.near(p, h.r * .8, a.H)) { if (V(o.x - p.x, 0, o.z - p.z).normalize().dot(wd) > .25) { if (this.arena.damage(o, h.dmg * a.ch.power * 1.1, wd, a)) this.broke(a, o); else this.sfx('stone'); } }
    if (this.live && d.state === 'attack' && d.a && !d.did && Math.abs(d.st / d.dur - d.a.hit) * d.dur < .11 && p.distanceTo(d.pos) < Math.max(h.r, d.a.r) && this.clashCd <= 0) return this.clankHit(a, d);
    if (p.distanceTo(d.pos) > h.r + .25 || Math.abs(d.pos.y - p.y) > (h.air ? 2.6 : 2.1)) return null; const ang = Math.abs(angDiff(a.yaw, yawTo(p, d.pos))); if (!h.wide && ang > 1.35 && dist2(p, d.pos) > .9) return null; return this.hit(a, d, { ...h, lvl: h.lvl || 0 });
  }
  clankHit(a, d) { // duas lâminas ao mesmo tempo
    d.did = 1; const m = a.mid.lerp(d.mid, .5); this.fx.p({ at: m, n: 34, k: 'streak', c: '#fff4d0', hdr: 3, sp: 16, s: .26, life: .4, g: 12 }); this.fx.ringFacing(m, a.fwd, { core: '#fff', edge: '#ffd890' }, { r: 2.2 }); this.sfx('parry'); this.shake(.4); this.stopAll(.09); this.clank = this.clankT > 0 ? this.clank + 1 : 1; this.clankT = 2.6;
    if (this.clank >= 2 || (a.a?.heavy === 1 && d.a?.heavy === 1)) { this.clank = 0; this.startClash(a, d, 95); return 'clash'; } const v = a.fwd; for (const [f, s] of [[a, -1], [d, 1]]) { f.set('stagger', { stun: .22 }); f.kbv.copy(v).multiplyScalar(9 * s); } return 'clank';
  }
  area(a, p, r, h) { const d = a.opp; if (dist2(p, d.pos) > r + d.rad * .6 || d.pos.y - p.y > (h.tall === 1 ? 99 : h.tall ? 2.6 : 2.3) || p.y - d.pos.y > 2.6) return null; const x = this.hit(a, d, h); return x === 'miss' ? null : x; }
  breakNear(a, r, n) { this.breakAt(a, a.pos, r, n); }
  breakAt(a, p, r, n) { for (const o of this.arena.near(p, r, 3)) if (this.arena.damage(o, n, V(o.x - p.x, 0, o.z - p.z).normalize(), a)) this.broke(a, o); }
  broke(a, o) { this.sfx(o.kind === 'cristal' ? 'shatter' : 'crash'); this.shake(.35); this.log.broke = (this.log.broke || 0) + 1; if (o.kind === 'cristal') { a.gain(35); this.ui.pop(a.slot, 'Mana +35'); const at = V(o.x, 1, o.z), s = a.pos; this.fx.p({ at, n: 24, c: this.arena.T.crystal.edge, hdr: 2.4, sp: 5, s: .34, life: .9, seek: { get x() { return s.x; }, get y() { return s.y + 1; }, get z() { return s.z; } } }); } else if (o.kind === 'urna' || o.kind === 'bloco') a.gain(8); else { const d = a.opp; if (Math.hypot(d.pos.x - o.x, d.pos.z - o.z) < 3.2 && d.pos.y < 2 && !d.helpless) this.hit(a, d, { dmg: 28, kb: 6, stun: .5, lvl: 0, proj: 1 }); } }
  shatter(f) { this.fx.p({ at: f.mid, n: 34, k: 'shard', c: '#cdf6ff', hdr: 1.3, sp: 9, g: 14, s: .26, life: .7 }); this.sfx('shatter'); }
  swing(f, a) {
    const s = a.s; if (!s) return; if (s.punch) { const d = f.fwd, p = f.mid.addScaledVector(d, 1.35); this.fx.ringFacing(p, d, f.ch.fx, { r: 1.25, life: .22 }); this.fx.line(f.mid.addScaledVector(d, .4), p.clone().addScaledVector(d, .9), f.ch.fx, .09, .12); this.fx.p({ at: p, n: 9, k: 'shard', c: f.ch.fx.edge, hdr: 1.5, sp: 9, dir: d, spread: .6, g: 12, s: .16, life: .4 }); return; } const at = f.mid.addScaledVector(f.fwd, .35); if (s.thrust) { const d = f.fwd, p = f.mid; this.fx.line(p.clone().addScaledVector(d, .2), p.clone().addScaledVector(d, a.r + .6), f.ch.fx, .34, .2); this.fx.ringFacing(p.clone().addScaledVector(d, a.r * .8), d, f.ch.fx, { r: 1, life: .22 }); return; }
    const n = s.claw ? 3 : 1; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * .24; this.fx.slash(at.clone().add(V(0, o * Math.cos(s.tilt), 0)), f.yaw, f.ch.fx, { r: (s.r || 1.8) * (1 - Math.abs(o) * .3), tilt: s.tilt, dir: s.dir, life: s.claw ? .18 : .24 }); }
  }
  ghost(f, life = .32) { // silhueta deixada para trás
    if (this.fx.density < 1 && Math.random() < .5) return; if (f.gt && this.time - f.gt < .035) return; f.gt = this.time; const m = { material: GP.pop() || GH.clone() }; m.material.uniforms.c.value.set(f.ch.fx.edge).multiplyScalar(f.ch.fx.dark ? .5 : .9); const S = f.body.mesh, sk = new THREE.SkinnedMesh(S.geometry, m.material), bones = S.skeleton.bones.map((b) => { const o = new THREE.Bone(); o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; o.matrixWorld.copy(b.matrixWorld); return o; }); sk.bind(new THREE.Skeleton(bones, S.skeleton.boneInverses), new THREE.Matrix4()); sk.bindMode = 'detached'; sk.frustumCulled = false; this.fx.item(sk, life, (k) => { sk.material.uniforms.a.value = (1 - k) * (f.ch.fx.dark ? .26 : .38); }, () => { GP.push(sk.material); sk.skeleton.dispose(); });
  }
  // cria um de cada efeito antes da luta, para nenhum shader compilar no meio dela
  warm() { const o = V(0, -50, 0), f = this.f[0].ch.fx; for (const k of warmKinds()) this.fx.mesh(k, OCT, f, 9, (m) => m.position.copy(o)); this.fx.line(o, V(1, -50, 0), f, .1, 9); this.fx.spike(o, ICE, { life: 9 }); this.fx.spike(o, BLOOD, { life: 9 }); this.ghost(this.f[0], 9); this.fx.chunk(o, this.arena.mats.stone2, { s: .1, v: V() }); this.shot({ o: this.f[0], kind: 'dagger', pos: o.clone(), dir: V(1, 0, 0), sp: 1, r: .1, life: 9, lvl: 1, hit: {} }); }
  unwarm() { this.fx.clear(); for (const s of this.shots) this.scene.remove(s.m); this.shots = []; }
  slowmo(k, t) { this.slow = k; this.slowT = t; }

  /* ---------- projéteis ---------- */
  arrow(f, heavy) { const d = aim(f, f.yaw, .02), p = f.mid.add(V(0, f.H * .16, 0)).addScaledVector(d, .8); if (heavy) for (const k of [-.16, 0, .16]) { const q = d.clone().applyAxisAngle(V(0, 1, 0), k); this.shot({ o: f, kind: 'arrow', pos: p.clone(), dir: q, sp: 46, r: .75, home: 1.4, life: 1, lvl: 1, hit: { dmg: 17, stun: .34, kb: 6 } }); } else this.shot({ o: f, kind: 'arrow', pos: p, dir: d, sp: 48, r: .8, home: 1.8, life: 1, lvl: 1, hit: { dmg: 17, stun: .28 } }); this.sfx('shot', f); this.fx.ringFacing(p, d, f.ch.fx, { r: .7, life: .2 }); }
  shot(s) {
    if (s.kind === 'object') { s.m = s.mesh; s.v = s.dir.clone().multiplyScalar(s.sp); s.t = 0; this.shots.push(s); return; }
    const fx = s.o.ch.fx, g = new THREE.Group(), edge = new THREE.MeshBasicMaterial({ color: new THREE.Color(fx.dark ? fx.edge : fx.core).multiplyScalar(2.4) }), core = new THREE.MeshBasicMaterial({ color: fx.dark ? '#0a0712' : new THREE.Color(fx.edge).multiplyScalar(1.8) }), big = s.kind === 'solar' ? 2.3 : 1;
    if (s.kind === 'dagger') { const a = new THREE.Mesh(OCT, core); a.scale.set(.075, .03, .42); const b = new THREE.Mesh(OCT, edge); b.scale.set(.09, .012, .47); g.add(a, b); } else { const a = new THREE.Mesh(OCT, edge); a.scale.set(.06 * big, .06 * big, .85 * big); const b = new THREE.Mesh(OCT, core); b.scale.set(.15 * big, .15 * big, .4 * big); b.position.z = .3 * big; g.add(a, b); if (big > 1) { const c = new THREE.Mesh(new THREE.TorusGeometry(.42, .03, 5, 24), edge); g.add(c); s.ring = c; } }
    s.m = g; s.v = s.dir.clone().multiplyScalar(s.sp); s.t = 0; g.position.copy(s.pos); g.lookAt(s.pos.clone().add(s.v)); this.scene.add(g); this.shots.push(s);
  }
  updShots(dt) {
    for (const s of this.shots) {
      if (s.dead) continue; s.t += dt; const o = s.o.opp, to = o.mid.sub(s.pos), D = to.length(); if (s.home && D > 1 && to.dot(s.v) > 0 && !(o.inv > 0)) { const sp = s.v.length(); s.v.lerp(to.normalize().multiplyScalar(sp), clamp(s.home * dt)).setLength(sp); }
      const n = Math.ceil(s.v.length() * dt / .4); for (let i = 0; i < n && !s.dead; i++) { s.pos.addScaledVector(s.v, dt / n); const m = o.mid; if (Math.hypot(s.pos.x - m.x, s.pos.z - m.z) < s.r * .55 + o.rad * .7 && Math.abs(s.pos.y - m.y) < s.r * .4 + o.H * .52) { if (o.inv > 0 && o.state !== 'dash') continue; const r = this.hit(s.o, o, { ...s.hit, proj: 1 }); if (r !== 'miss') s.dead = r; else if (o.state === 'dash') s.pass = 1; }
        for (const b of this.arena.obs) if (b.alive && s.pos.y < b.y0 + b.h && (b.t === 'box' ? Math.abs(s.pos.x - b.x) < b.hx + .1 && Math.abs(s.pos.z - b.z) < b.hz + .1 : Math.hypot(s.pos.x - b.x, s.pos.z - b.z) < b.r + .1)) { if (b.hp && this.arena.damage(b, s.lvl > 1 ? 120 : 14, s.v.clone().normalize(), s.o)) this.broke(s.o, b); if (!(b.kind === 'urna')) s.dead = 'wall'; }
        if (s.pos.y < (s.big ? .4 : .05)) s.dead = 'wall'; }
      for (const q of this.shots) if (q !== s && !q.dead && !s.dead && q.o !== s.o && q.pos.distanceTo(s.pos) < 1.1) { if (q.lvl > 1 && s.lvl > 1 && this.clashCd <= 0) { s.dead = q.dead = 'c'; this.startClash(s.o, q.o, 130); break; } if (q.lvl <= s.lvl) { q.dead = 'x'; this.fx.hit(q.pos.clone(), V(0, 1, 0), q.o.ch.fx); } if (s.lvl <= q.lvl) s.dead = 'x'; this.sfx('block'); }
      if (s.t > s.life) s.dead = s.dead || 'end'; if (s.big) { s.m.position.copy(s.pos); s.m.rotation.x += dt * (s.big.long ? 0 : 7); s.m.rotation.y += dt * (s.big.long ? 13 : 3); const f = s.o.ch.fx; this.fx.p({ at: s.pos, n: 3, c: f.edge, hdr: 1.6, r: .5, sp: 1, s: .4, life: .35, grow: .2 }); this.fx.p({ at: s.pos, n: 2, nor: 1, k: 'smoke', c: this.arena.T.stone, r: .4, sp: 1, s: .5, life: .5, grow: 1.6, a: .5 }); if (s.dead) { this.scene.remove(s.m); this.arena.debris(s.big, s.pos.x, Math.max(0, s.pos.y - s.big.h / 2), s.pos.z, s.v.clone().normalize()); this.fx.ringFacing(s.pos.clone(), s.v.clone().normalize(), f, { r: 2.6 }); this.fx.wave(s.pos, 4, 1, .4); this.sfx('crash'); this.sfx('boom'); this.shake(.7); if (s.dead === 'wall' || s.dead === 'end') this.area(s.o, s.pos.clone().setY(Math.max(0, s.pos.y - 1)), 2.4, s.hit); } continue; } s.m.position.copy(s.pos); s.m.lookAt(s.pos.clone().add(s.v)); s.m.rotateZ(s.t * 18); const f = s.o.ch.fx; this.fx.p({ at: s.pos, n: s.lvl > 1 ? 3 : 1, c: f.edge, hdr: 2, r: s.lvl > 1 ? .2 : .04, sp: .6, s: s.lvl > 1 ? .5 : .2, life: s.lvl > 1 ? .4 : .22, grow: .1 });
      if (s.dead) { this.scene.remove(s.m); if (s.dead !== 'end') { this.fx.p({ at: s.pos, n: 10, k: 'streak', c: f.edge, hdr: 2, sp: 8, s: .2, life: .3 }); if (s.boom && s.dead !== 'c') { this.fx.dome(s.pos.clone(), f, s.boom, .45); this.sfx('boom'); this.shake(.5); if (s.dead === 'wall') this.area(s.o, s.pos, s.boom, s.hit); } } }
    } this.shots = this.shots.filter((s) => !s.dead);
  }

  /* ---------- choque ---------- */
  ultClash(f) { const o = f.opp; if (o.state === 'skill' && o.threat >= 3 && this.clashCd <= 0) { this.startClash(f, o, 230); return true; } return false; }
  startClash(a, b, pow) {
    this.log.clash = (this.log.clash || 0) + 1; for (const f of [a, b]) { f.set('clash'); f.stop = 0; f.vis = 1; f.ribbons.alpha(1); f.anim.spin = 0; f.mash = 0; } let d = V(b.pos.x - a.pos.x, 0, b.pos.z - a.pos.z); if (d.length() < .1) d = a.fwd; d.normalize(); const m = a.pos.clone().lerp(b.pos, .5), R = Math.hypot(m.x, m.z), L = this.arena.R - 4.5; if (R > L) { m.x *= L / R; m.z *= L / R; } m.y = Math.min(this.arena.floor(m.x, m.z, 1), .5);
    a.pos.set(m.x - d.x * 2.7, m.y, m.z - d.z * 2.7); b.pos.set(m.x + d.x * 2.7, m.y, m.z + d.z * 2.7); for (const f of [a, b]) { for (const o of this.arena.near(f.pos, 1, 2)) this.arena.damage(o, 999, d, f); this.arena.collide(f.pos, f.rad, f.H); f.pos.y = Math.max(m.y, this.arena.floor(f.pos.x, f.pos.z, 1.4)); f.vel.set(0, 0, 0); f.kbv.set(0, 0, 0); }
    const [p, q] = this.f, c = m.clone().setY(m.y + 1.1); this.cl = { v: 0, t: 0, dur: 4.2, pow, c, m: c.clone(), side: 1 }; const ends = (f) => () => [f.mid.addScaledVector(f.fwd, .7), this.cl ? this.cl.m : c, .85 + .2 * Math.sin(this.time * 40)]; this.cl.fx = [this.fx.beamLine(p.ch.fx, .3, 9, ends(p)), this.fx.beamLine(q.ch.fx, .3, 9, ends(q)), this.fx.mesh('dome', new THREE.IcosahedronGeometry(1, 4), { core: '#ffffff', edge: '#ffffff' }, 9, (o) => { o.position.copy(this.cl?.m || c); o.scale.setScalar(.5 + .1 * Math.sin(this.time * 50) + (this.cl?.t || 0) * .06); o.material.uniforms.uK.value = .1; o.material.uniforms.uB.value.set(this.cl?.v > 0 ? p.ch.fx.edge : q.ch.fx.edge); })];
    this.flash('#ffffff', .5); this.shake(1); this.sfx('clash'); this.dark(.6, 4.2); this.fx.ring(m.clone().setY(m.y + .1), a.ch.fx, { r: 7 }); this.fx.crack(m, b.ch.fx, 4); this.ui.clash(this.cl, this); this.clT = 0;
  }
  updClash(dt) {
    const c = this.cl, [a, b] = this.f; c.t += dt; for (const [f, s] of [[a, 1], [b, -1]]) { const n = (f.inp?.press || []).filter((k) => k === 'atk').length + (f.inp?.mash || 0); if (n) { c.v += .062 * n * s; f.mash += n; this.ui.mash(f.slot); this.fx.p({ at: f.mid, n: 4, k: 'streak', c: f.ch.fx.edge, hdr: 2, dir: f.fwd, spread: .4, sp: 10, s: .25, life: .3 }); } }
    c.v = clamp(c.v * Math.exp(-.12 * dt), -1, 1); const A = a.mid, B = b.mid; c.m.lerpVectors(A, B, .5 + c.v * .32); c.m.y = c.c.y; this.shake(.22); this.fx.p({ at: c.m, n: 4, k: 'streak', c: Math.random() < .5 ? a.ch.fx.edge : b.ch.fx.edge, hdr: 2.6, sp: 15, s: .28, life: .35 }); if ((this.clT -= dt) <= 0) { this.clT = .22; this.sfx('spark'); this.fx.ring(c.c.clone().setY(a.pos.y + .1), c.v > 0 ? a.ch.fx : b.ch.fx, { r: 4, life: .35 }); }
    this.ui.clashV(c.v, c.t / c.dur); if (Math.abs(c.v) >= .999 || c.t > c.dur) { const w = c.v === 0 ? (rand() < .5 ? a : b) : c.v > 0 ? a : b, l = w.opp; for (const i of c.fx) i.dead = true; this.cl = null; this.clashCd = 5; this.ui.clash(null); w.set('idle'); l.set('idle'); this.impact(); this.sfx('boom'); this.fx.dome(l.mid, w.ch.fx, 4, .6); this.log.cw = w.slot; this.hit(w, l, { dmg: c.pow / w.ch.power, kb: 19, up: 8, heavy: 1, sure: 1, unblock: 1, ult: 1 }); this.ui.pop(w.slot, 'Venceu o choque'); w.play('t_s', .5); }
  }

  /* ---------- cinema ---------- */
  cine(f, title, dur, kind) { this.cin = { f, t: 0, dur, kind }; this.ui.cut(f, title, dur, kind); this.sfx(kind === 'beast' ? 'growl' : 'ult'); }
  kill(a, d, dir, h) {
    if (this.over || d.state === 'dead') return; d.hp = 0; d.set('dead', { gone: 0 }); d.stop = 0; d.vis = 1; d.ribbons.alpha(1); d.vel.y = 8; d.grounded = false; d.kbv.copy(dir).multiplyScalar(13); if (this.mode === 'demo') { this.over = a; this.pt = 0; this.phase = 'ko'; return; }
    this.over = a; this.live = false; this.phase = 'ko'; this.pt = 0; this.slowmo(.18, 1.5); this.impact(); this.sfx('ko'); this.ui.ko(this, a); a.wins++; this.focus = null;
  }
  update(raw) {
    raw = Math.min(raw, .05); if (this.slowT > 0) { this.slowT -= raw; if (this.slowT <= 0) this.slow = 1; } const dt = raw * this.slow; this.time += dt; this.pt += raw; this.totalT += raw; const [a, b] = this.f; this.clashCd -= dt; this.clankT = (this.clankT || 0) - dt;
    const inp = [this.ai[0] ? this.ai[0].think(dt) : this.input.read(0, this), this.ai[1] ? this.ai[1].think(dt) : this.input.read(1, this)]; if (this.mode === 'bot' && this.live && this.autoP1) inp[0] = this.autoP1.think(dt); for (let i = 0; i < 2; i++) this.f[i].inp = this.phase === 'fight' ? inp[i] : { x: 0, y: 0, press: [] };
    if (this.phase === 'intro' && this.pt > (this.mode === 'demo' ? .1 : 2.6)) { this.phase = 'fight'; this.live = true; this.ui.go(); this.sfx('go'); }
    if (this.cin) { this.cin.t += raw; const f = this.cin.f; if (this.cin.kind === 'beast') f.update(raw); else { f.update(raw * .001 || .0001); f.animate(raw * .9); } if (!this.cin) this.cin = { t: 9, dur: 0, f }; this.fx.p({ at: f.pos, n: 3, k: 'streak', c: f.ch.fx.edge, hdr: 2, r: 1.5, shell: 1, up: 9, s: .3, life: .4 }); if (this.cin.t >= this.cin.dur) this.cin = null; this.fx.update(raw); }
    else {
      if (this.cl) { this.updClash(dt); } if (this.live && !this.cl && this.mode !== 'demo') { this.timer -= dt; if (this.timer <= 0) { this.timer = 0; const w = a.hp / a.maxHp >= b.hp / b.maxHp ? a : b; this.kill(w, w.opp, w.fwd, {}); } }
      const n = dt > .02 ? 2 : 1; for (let i = 0; i < n; i++) { for (const f of this.f) { f.update(dt / n); if (i === 0 && f.inp) f.inp = { ...f.inp, press: [] }; } this.updShots(dt / n); } this.fx.update(dt);
    }
    if (this.phase === 'ko') { if (this.pt > 2.1 && this.mode !== 'demo' && !this.posed && this.over.grounded) { this.posed = 1; this.over.set('win'); } if (this.pt > (this.mode === 'demo' ? 3 : 4.6)) { this.posed = 0; if (this.mode === 'demo') { this.round = 0; this.startRound(); } else if (this.over.wins >= this.rounds) { this.phase = 'end'; this.onEnd(this.over.slot, this); } else this.startRound(); } }
    this.arena.update(dt, this.time, [a, b], this.views.map((v) => ({ cam: v.cam, at: v.me ? v.me(this).mid : a.mid })));
    if (this.focus && (this.focus.t -= dt) <= 0) this.focus = null; this.shakeV = Math.max(0, this.shakeV - raw * 2.6); for (const v of this.views) v.update(raw, this); if (this.cin) for (const f of this.f) if (f !== this.cin.f && f.mid.distanceTo(this.views[0].cam.position) < 3.2) f.body.root.visible = false;
    const P = this.post; this.darkT -= dt; P.dark = damp(P.dark, this.cin ? .8 : this.darkT > 0 ? this.darkV : 0, 8, raw); P.flash = Math.max(0, P.flash - raw * 2.6); P.imp = Math.max(0, P.imp - raw); P.radial = damp(P.radial, this.cin ? .8 : this.cl ? .5 : this.f.some((f) => f.state === 'dash') ? .3 : 0, 7, raw); this.ui.hud(this, raw);
  }
  dispose() { for (const f of this.f) f.dispose(); this.fx.clear(); for (const s of this.shots) this.scene.remove(s.m); for (const m of [this.fx.add.mesh, this.fx.nor.mesh]) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } this.arena.dispose(); }
}
import { ICE, BLOOD } from './skills.js'; const GP = []; const ICE_ = () => ICE;
const OCT = new THREE.OctahedronGeometry(1);
const GH = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color() }, a: { value: 1 } }, vertexShader: `#include <common>
#include <skinning_pars_vertex>
varying float vF; void main(){
#include <skinbase_vertex>
vec3 objectNormal=normal;
#include <skinnormal_vertex>
vec3 transformed=position;
#include <skinning_vertex>
vec4 v=viewMatrix*modelMatrix*vec4(transformed,1.); vF=1.-abs(dot(normalize(mat3(viewMatrix)*objectNormal),normalize(v.xyz))); gl_Position=projectionMatrix*v; }`, fragmentShader: `uniform vec3 c; uniform float a; varying float vF; void main(){ gl_FragColor=vec4(c*(.6+vF*1.6),a*(.25+vF)); }` });
