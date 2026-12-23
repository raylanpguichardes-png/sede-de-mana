// Controles de toque: analógico flutuante à esquerda e botões à direita. Dá para deslizar o dedo de um botão para outro.
import { clamp } from './util.js';
const I = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, P = (d, f) => `<path d="${d}"${f ? ' class="f"' : ''}/>`;
export const ICON = {
  atk: I(P('M4 20C12 18 18 12 20 3 21 13 15 20 4 20Z', 1) + P('M3 13C8 12 12 8 13 3')),
  jump: I(P('M5 13l7-8 7 8') + P('M5 20l7-8 7 8')), dash: I(P('M4 5l7 7-7 7') + P('M12 5l7 7-7 7')), block: I(P('M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6Z')),
  charge: I(P('M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z') + P('M12 18v-6m-2.5 2.5L12 12l2.5 2.5')), beast: I(P('M5 4c1 6 1 11-1 16M10 3c1 7 1 12-1 18M15 3c1 7 1 12-1 18M20 4c1 6 1 11-1 16')),
  grab: I(P('M8 21l-4-5 3-6 7-1 4 5-2 6Z', 1) + P('M12 5l4-2M16 8l5-2')), pause: I(P('M8 5v14M16 5v14')),
  vhezkar_q: I(P('M4 7c4-4 12-4 16 0M6 12c3-3 9-3 12 0M8 17c2-2 6-2 8 0M11 21h2')), vhezkar_e: I(P('M12 21L10 6l2-4 2 4Z', 1) + P('M8 20L3 8l1-3 3 2ZM16 20l5-12-1-3-3 2Z')), vhezkar_r: I('<circle cx="12" cy="12" r="6"/>' + P('M2 20L22 4M4 3l16 18')),
  ilzhae_q: I(P('M9 2v16M15 2v16M12 2v14') + '<ellipse cx="12" cy="19" rx="9" ry="3"/>'), ilzhae_e: I(P('M4 20L19 5M12 5h7v7') + P('M4 13c1-3 4-4 6-7M11 20c3-1 4-4 7-6')), ilzhae_r: I('<circle cx="12" cy="12" r="4.5" class="f"/>' + P('M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3')),
  bhorgram_q: I(P('M2 20h20') + P('M5 20l2-7 3 7M10 20l3-14 3 14M16 20l2-8 3 8')), bhorgram_e: I('<ellipse cx="6" cy="18" rx="3.4" ry="2.4" transform="rotate(-45 6 18)"/><ellipse cx="11" cy="13" rx="3.4" ry="2.4" transform="rotate(-45 11 13)"/>' + P('M13 11c1-7 8-8 8-2 0 3-3 4-4 2')), bhorgram_r: I('<circle cx="8" cy="16" r="5" class="f"/>' + P('M12 10l8-8M14 14l7-6M9 8l5-6')),
  syvhael_q: I(P('M2 20h20M4 20L6 9l3 11M9 20l4-17 3 17M15 20l4-9 2 9')), syvhael_e: I(P('M9 3l5 9-5 9-5-9Z', 1) + P('M15 3l5 9-5 9')), syvhael_r: I(P('M12 2v20M3 7l18 10M21 7L3 17M9 4l3 3 3-3M9 20l3-3 3 3')),
  beast_q: I(P('M3 19C5 8 13 5 19 11M19 4v7h-7')), beast_e: I(P('M4 4l12 16M9 3l11 14M3 10l8 11')), beast_r: I(P('M3 5c6 3 12 3 18 0l-3 6-2 9-2-8h-4l-2 8-2-9Z', 1)),
};
// posição do centro (a partir do canto) e diâmetro, em centésimos da altura da tela
const B = [['atk', 'r', 16, 18, 24, 'Atacar'], ['jump', 'r', 37, 12, 16, 'Pular'], ['dash', 'r', 34, 30, 16, 'Dash'], ['block', 'r', 16, 40, 16, 'Defender'], ['q', 'r', 54, 12, 14.5], ['e', 'r', 51, 29, 14.5], ['r', 'r', 34, 49, 17], ['f', 'r', 52, 46, 14.5, 'Fera'], ['charge', 'l', 50, 13, 15, 'Carregar']];
const HOLD = { block: 1, charge: 1 };
export class Touch {
  constructor(input, o) {
    this.in = input; this.o = o; input.touch = this; this.x = this.y = 0; this.held = new Set(); this.pt = new Map(); const el = this.el = document.createElement('div'); el.id = 'touch'; el.hidden = true;
    el.innerHTML = `<div class="stk"><i></i></div>${B.map(([k, s, x, y, d, n]) => `<div class="tb ${k}" data-k="${k}" style="--d:${d};${s === 'r' ? `right:calc(var(--sr) + var(--u)*${x - d / 2})` : `left:calc(var(--sl) + var(--u)*${x - d / 2})`};bottom:calc(var(--sb) + var(--u)*${y - d / 2})"><div class="in"><u></u>${ICON[k] || ICON.beast}</div>${n ? `<span>${n}</span>` : ''}</div>`).join('')}<div class="tb pz" data-k="pause"><div class="in">${ICON.pause}</div></div>`; document.body.append(el);
    this.stk = el.querySelector('.stk'); this.kn = this.stk.firstChild; this.b = {}; el.querySelectorAll('.tb').forEach((e) => { this.b[e.dataset.k] = { e, k: e.dataset.k, c: e.querySelector('.in'), u: e.querySelector('u') }; });
    const ev = (n, f) => el.addEventListener(n, (e) => { if (e.cancelable) e.preventDefault(); f(e); }, { passive: false }); ev('touchstart', () => {}); ev('touchmove', () => {}); ev('contextmenu', () => {}); ev('pointerdown', (e) => this.down(e)); ev('pointermove', (e) => this.move(e)); for (const n of ['pointerup', 'pointercancel']) ev(n, (e) => this.up(e));
  }
  show(g, first) { this.g = g; this.el.hidden = false; this.el.classList.toggle('lab', !!first); this.lt = first ? 24 : 0; this.reset(); this.measure(); this.ic = {}; this.el.style.setProperty('--ac', g.f[0].ch.accent); }
  hide() { this.el.hidden = true; this.reset(); this.g = null; }
  reset() { this.x = this.y = 0; this.held.clear(); this.pt.clear(); this.rep = 0; for (const k in this.b) this.b[k].e.classList.remove('on'); this.stk.classList.remove('on'); this.stk.style.translate = this.kn.style.translate = ''; }
  measure() { this.u = Math.min(innerHeight / 100, innerWidth * .0056, 5.2); for (const k in this.b) { const r = this.b[k].e.getBoundingClientRect(); Object.assign(this.b[k], { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }); } this.stk.style.translate = ''; const r = this.stk.getBoundingClientRect(); this.sx = r.left + r.width / 2; this.sy = r.top + r.height / 2; }
  at(x, y, k) { let b = null, m = k; for (const n in this.b) { const q = this.b[n], d = Math.hypot(x - q.x, y - q.y) / q.r; if (d < m) { m = d; b = q; } } return b; }
  press(p, b) { p.b = b; b.e.classList.add('on'); const k = b.k; if (k === 'pause') { this.buzz(8); this.o.pause(); return; } if (HOLD[k]) this.held.add(k); else { const f = this.g?.f[0]; this.in.q[0].push(k === 'f' && f?.beast > 0 ? 'g' : k); if (k === 'atk') this.rep = .26; } this.buzz(7); }
  rel(p) { if (!p.b) return; p.b.e.classList.remove('on'); this.held.delete(p.b.k); if (p.b.k === 'atk') this.rep = 0; p.b = null; }
  buzz(n) { if (this.o.buzz()) try { navigator.vibrate?.(n); } catch { /* sem vibração */ } }
  down(e) {
    const x = e.clientX, y = e.clientY, p = { t: 'b' }; if (this.g?.cl) { this.in.q[0].push('atk'); this.buzz(5); return; }
    const left = x < innerWidth * .44, b = this.at(x, y, left ? 1.12 : 1.4); this.pt.set(e.pointerId, p); if (b) return this.press(p, b); if (!left || [...this.pt.values()].some((q) => q.t === 's')) return; p.t = 's'; const m = this.u * 15; p.x = Math.max(m, x); p.y = Math.min(innerHeight - m * .8, y); this.stk.classList.add('on'); this.stick(p, x, y);
  }
  stick(p, x, y) { const R = this.u * 12; let dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d > R * 1.5) { const k = (d - R * 1.5) / d; p.x += dx * k; p.y += dy * k; dx = x - p.x; dy = y - p.y; d = R * 1.5; } const c = d > R ? R / d : 1; this.stk.style.translate = `${p.x - this.sx}px ${p.y - this.sy}px`; this.kn.style.translate = `${dx * c}px ${dy * c}px`; if (d < R * .22) this.x = this.y = 0; else { this.x = dx / d; this.y = -dy / d; } }
  move(e) { const p = this.pt.get(e.pointerId); if (!p) return; const x = e.clientX, y = e.clientY; if (p.t === 's') return this.stick(p, x, y); const b = this.at(x, y, .92); if (b && b !== p.b && b.k !== 'pause') { this.rel(p); this.press(p, b); } }
  up(e) { const p = this.pt.get(e.pointerId); if (!p) return; this.pt.delete(e.pointerId); if (p.t === 's') { this.x = this.y = 0; this.stk.classList.remove('on'); this.stk.style.translate = this.kn.style.translate = ''; } else this.rel(p); }
  read(o) { if (this.x || this.y) { o.x = this.x; o.y = this.y; } if (this.held.has('block')) o.block = true; if (this.held.has('charge')) o.charge = true; }
  set(b, k, ok, lv) { if (b.s !== k) { b.s = k; b.c.lastElementChild.outerHTML = ICON[k]; } if (b.ok !== ok) { b.ok = ok; b.e.classList.toggle('off', !ok); } const q = Math.round(clamp(lv) * 40) / 40; if (b.lv !== q) { b.lv = q; b.u.style.transform = `scaleY(${q})`; } }
  update(g, dt) {
    if (this.el.hidden || !g) return; const f = g.f[0], bst = f.beast > 0; if (this.rep > 0 && !g.cl && (this.rep -= dt) <= 0) { this.in.q[0].push('atk'); this.rep = .16; }
    if (this.lt > 0 && g.live && (this.lt -= dt) <= 0) this.el.classList.remove('lab'); const dim = !!g.cin; if (dim !== this.dim) { this.dim = dim; this.el.classList.toggle('dim', dim); } const cl = !!g.cl; if (cl !== this.wcl) { this.wcl = cl; this.el.classList.toggle('cl', cl); if (cl) this.held.clear(); }
    for (const k of ['q', 'e', 'r']) { const i = f.skillInfo(k); this.set(this.b[k], (bst ? 'beast' : f.ch.id) + '_' + k, f.mana >= i.cost && !f.cd[k], f.cd[k] / i.cd); }
    const b = this.b.f; if (bst !== this.wb) { this.wb = bst; b.e.lastElementChild.textContent = bst ? 'Arremessar' : 'Fera'; } if (bst) this.set(b, 'grab', f.cd.g <= 0, f.cd.g / 3.5); else this.set(b, 'beast', f.thirst >= 100, 1 - f.thirst / 100); const hot = !bst && f.thirst >= 100; if (hot !== this.hot) { this.hot = hot; b.e.classList.toggle('hot', hot); } const gr = bst && f.cd.g <= 0 && !!g.arena.grabbable(f.pos); if (gr !== this.gr) { this.gr = gr; b.e.classList.toggle('grb', gr); } const ul = this.b.r.ok && f.mana >= 99.9; if (ul !== this.ul) { this.ul = ul; this.b.r.e.classList.toggle('rdy', ul); }
    const h = f.hp; if (this.hp !== undefined && h < this.hp - 12) this.buzz(h < this.hp - 60 ? 45 : 18); this.hp = h;
  }
}
