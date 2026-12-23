// Bot: joga pelos mesmos comandos do jogador, com atraso de reação por dificuldade.
import { V, rand, dist2, clamp } from './util.js';
const L = [
  { name: 'Fácil', react: .46, block: .14, dodge: .04, sub: .1, atk: .45, chain: .45, skill: .16, mash: 3.6, think: .5, ult: .3, charge: .35 },
  { name: 'Normal', react: .3, block: .38, dodge: .14, sub: .32, atk: .72, chain: .74, skill: .34, mash: 5.6, think: .32, ult: .6, charge: .55 },
  { name: 'Difícil', react: .18, block: .62, dodge: .3, sub: .6, atk: .92, chain: .92, skill: .56, mash: 7.6, think: .2, ult: .85, charge: .7 },
  { name: 'Pesadelo', react: .1, block: .8, dodge: .46, sub: .9, atk: 1, chain: 1, skill: .8, mash: 9.8, think: .12, ult: 1, charge: .8 },
];
export const LEVELS = L.map((l) => l.name);
export class AI {
  constructor(f, lvl) { this.f = f; this.p = L[lvl]; this.t = 0; this.plan = 'go'; this.seen = null; this.seenT = 0; this.mashA = 0; this.str = 1; this.stuck = 0; this.hold = {}; this.answered = null; }
  think(dt) {
    const f = this.f, o = f.opp, g = f.g, p = this.p, out = { press: [], mash: 0 }, D = f.pos.distanceTo(o.pos), d2 = dist2(f.pos, o.pos), to = V(o.pos.x - f.pos.x, 0, o.pos.z - f.pos.z).normalize(), side = V(to.z, 0, -to.x), tap = (k) => out.press.push(k), chance = (x) => Math.random() < x;
    if (g.cl) { this.mashA += p.mash * rand(.7, 1.3) * dt; const n = Math.floor(this.mashA); this.mashA -= n; out.mash = n; return out; }
    // percepção com atraso
    const sig = o.state + (o.a ? o.ci : '') + (o.sk || ''); if (sig !== this.seen) { this.seen = sig; this.seenT = 0; } this.seenT += dt; const saw = this.seenT > p.react;
    if (f.state === 'frozen' || f.helpless) { if ((f.state === 'hit' || f.state === 'air') && f.combo2 !== o.combo.n) { f.combo2 = o.combo.n; if (o.combo.n > 2 && chance(p.sub * .4)) tap('dash'); } if (f.state === 'frozen' && chance(dt * p.mash)) tap('atk'); if (f.state === 'down' && chance(dt * 3 * p.think)) tap('dash'); return out; }
    if (f.state === 'wall') { if (f.st > .16 + p.react * .6) { if (D < 13 && chance(.55)) tap('atk'); else tap('jump'); } else out.world = f.wn ? f.wn.clone().negate() : to; return out; }
    if (f.state === 'dash' && f.st > .06 && d2 > 6 && chance(p.atk * .12)) { tap('jump'); return out; }
    if (f.state === 'jumpS' && d2 < 1.8 && f.pos.y - o.pos.y > .7 && chance(p.atk * .2)) { tap('jump'); return out; }
    if (f.state === 'attack' && f.a && f.hitOk && f.a.heavy && f.st / f.dur > .5 && f.left !== f.a) { f.left = f.a; if (chance(p.dodge * .9)) { out.world = to.clone().negate().addScaledVector(side, this.str).normalize(); tap('dash'); return out; } } // bate e sai
    if (f.state === 'attack') { if (f.hitOk && f.st / f.dur > .5 && f.answered !== f.a) { f.answered = f.a; if (chance(p.chain)) { if (!f.airA && f.a?.kb === undefined && chance(.16)) tap('jump'); else if (f.mana > 60 && chance(p.skill * .3) && !f.airA) tap(chance(.5) ? 'q' : 'e'); else tap('atk'); } } else if (!f.a && f.st / f.dur > .7 && chance(p.chain * dt * 20)) tap('atk'); if (f.a && f.st / f.dur > .7 && !f.hitOk && chance(dt * 3) && D < 3) tap('atk'); return out; }
    if (f.state === 'charge') { out.charge = true; if (D < 6.5 || (o.state === 'dash' && saw) || (o.acting && saw && o.threat >= 2) || (f.mana >= 100 && (f.thirst >= 100 || f.beast || !this.greedy))) out.charge = false; if (out.charge) return out; }
    // ameaça
    const shots = g.shots.some((s) => s.o === o && !s.dead && s.pos.distanceTo(f.mid) < 7), danger = (o.state === 'attack' && !o.did && D < 4) || (o.state === 'skill' && D < 7) || shots, key = o.state + o.st.toFixed(0) + (o.a ? o.ci : '');
    if (danger && (saw || shots || o.state === 'attack') && this.answered !== key) { this.answered = key; const slow = o.state === 'attack' && Math.random() < p.react * 1.2; if (!slow) { if (o.threat >= 2 && f.mana >= 30 && D < 6 && chance(p.skill * .35)) { tap(chance(.5) ? 'q' : 'e'); return out; } if (chance(p.dodge) && f.mana > 14) { out.world = side.multiplyScalar(this.str); tap('dash'); return out; } if (chance(p.block)) this.blockT = rand(.3, .7); } }
    if (o.state === 'skill' && o.threat >= 3) { // fugir das ultimates
      if (o.ch.id === 'syvhael' && chance(dt * 9 * p.block) && f.grounded) tap('jump'); if (chance(dt * 4 * p.dodge * 2)) { out.world = side.multiplyScalar(this.str); tap('dash'); return out; } if (o.ch.id === 'bhorgram' || o.ch.id === 'ilzhae') { out.world = side.multiplyScalar(this.str); return out; } if (chance(p.block * dt * 6)) this.blockT = .5; }
    if (this.blockT > 0) { this.blockT -= dt; out.block = true; if (D > 6 && !shots) this.blockT = 0; return out; }
    if (f.thirst >= 100 && !f.beast && chance(dt * 3)) { tap('f'); return out; }
    if (f.beast && !f.cd.g && f.grounded && D > 5 && D < 20 && chance(dt * 1.6 * p.skill * (g.arena.grabbable(f.pos) ? 2.4 : .5))) { tap('g'); return out; }
    if ((this.t -= dt) <= 0) {
      this.t = p.think * rand(.7, 1.5); if (chance(.25)) this.str *= -1; const bow = f.ch.style === 'bow' && !f.beast, open = o.helpless || o.state === 'charge' || (o.state === 'skill' && o.st > .8);
      if (f.mana >= (f.beast ? 60 : 100) && D < (bow ? 16 : f.beast ? 7 : 11) && chance(p.ult * (open ? .6 : .16)) && !f.cd.r && o.state !== 'down') { tap('r'); this.greedy = 0; return out; }
      if (D > 8 && f.mana < 45 && chance(p.charge)) { this.greedy = chance(.4); this.plan = 'charge'; } else if (D > 8 && !f.beast && f.thirst > 45 && f.thirst < 100 && chance(p.charge * .7)) { this.greedy = 1; this.plan = 'charge'; } else if (bow) this.plan = D < 5 ? (chance(.55) ? 'back' : 'go') : D > 13 ? 'go' : 'shoot'; else this.plan = o.state === 'down' ? 'circle' : chance(p.atk) ? 'go' : 'circle';
      const sk = { vhezkar: { q: [0, 5.5], e: [5, 15] }, ilzhae: { q: [0, 3.8], e: [5, 18] }, bhorgram: { q: [3, 11], e: [4, 12] }, syvhael: { q: [3, 14], e: [4, 17] } }[f.ch.id], bs = { q: [4, 13], e: [0, 4] };
      if (o.state !== 'down' && o.inv <= 0) for (const k of chance(.5) ? ['q', 'e'] : ['e', 'q']) { const [a, b] = (f.beast ? bs : sk)[k]; if (!f.cd[k] && f.mana >= f.skillInfo(k).cost + 6 && D >= a && D <= b && chance(p.skill * .5)) { tap(k); return out; } }
      if (this.plan === 'go' && D > 5 && f.mana > 30 && chance(p.atk * .4)) { tap('dash'); return out; } if (this.plan === 'shoot' && chance(p.atk)) tap('atk');
    }
    if (this.plan === 'charge') { if (D > 7 && f.grounded) { out.charge = true; return out; } this.plan = 'go'; }
    if (this.plan === 'go') { if (d2 > 2.1) out.world = to; else if (Math.abs(o.pos.y - f.pos.y) < 1.8 && o.state !== 'down' && chance(p.atk * dt * 14)) tap('atk'); if (o.pos.y > f.pos.y + 1.1 && d2 < 6 && chance(dt * 5)) tap('jump'); }
    else if (this.plan === 'back') { out.world = to.clone().negate().addScaledVector(side, this.str * .6).normalize(); if (chance(dt * 1.5 * p.dodge * 3) && f.mana > 20) tap('dash'); }
    else if (this.plan === 'circle' || this.plan === 'shoot') { out.world = side.multiplyScalar(this.str).addScaledVector(to, d2 > 7 ? .5 : -.25).normalize(); if (d2 < 2.4 && chance(dt * 4 * p.atk)) tap('atk'); }
    if (out.world && f.touch) { this.stuck += dt; if (this.stuck > .3) { this.stuck = 0; if (f.touch.hp && f.touch.hp < 130 && chance(.5)) tap('atk'); else { tap('jump'); if (chance(.3)) this.str *= -1; } } } else this.stuck = 0;
    if (f.state === 'jumpS' && f.touch && f.vel.y < 1 && f.jumps < 2) tap('jump'); return out;
  }
}
