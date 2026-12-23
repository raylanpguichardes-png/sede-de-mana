// Teclado, mouse e controle. Jogador 1: WASD + mouse. Jogador 2: setas + J K L ou teclado numérico, ou controle.
const K1 = { KeyQ: 'q', KeyE: 'e', KeyR: 'r', KeyF: 'f', KeyG: 'g', ShiftLeft: 'dash', Space: 'jump' };
const K1S = { ...K1, ShiftRight: 'dash' }; // contra bot, os dois Shifts servem
const K2 = { KeyJ: 'atk', KeyL: 'dash', KeyM: 'jump', KeyU: 'q', KeyI: 'e', KeyO: 'r', KeyH: 'f', KeyN: 'g', Numpad8: 'g', Numpad1: 'atk', Numpad3: 'dash', Numpad0: 'jump', Numpad4: 'q', Numpad5: 'e', Numpad6: 'r', Numpad9: 'f' };
const PAD = { 2: 'atk', 0: 'jump', 1: 'dash', 4: 'q', 5: 'e', 3: 'r', 11: 'f', 10: 'f', 12: 'g' };
export class Input {
  constructor(el) {
    this.down = new Set(); this.q = [[], []]; this.solo = true; this.pads = {}; this.listeners = []; this.m = [0, 0, 0];
    addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return; if (/^(Arrow|Space|Tab|Numpad|Key[A-Z])/.test(e.code) && !e.ctrlKey && !e.metaKey && this.capture) e.preventDefault(); if (e.repeat) return; this.down.add(e.code); const a = (this.solo ? K1S : K1)[e.code]; if (a) this.q[0].push(a); if (!this.solo && K2[e.code]) this.q[1].push(K2[e.code]); if (this.solo && e.code === 'KeyJ') this.q[0].push('atk'); });
    addEventListener('keyup', (e) => this.down.delete(e.code)); addEventListener('blur', () => { this.down.clear(); this.m = [0, 0, 0]; this.onBlur?.(); });
    addEventListener('mousedown', (e) => { if (!this.capture || this.touch && !this.touch.el.hidden) return; this.m[e.button] = 1; if (e.button === 0) this.q[0].push('atk'); if (e.button === 1) e.preventDefault(); }); addEventListener('mouseup', (e) => { this.m[e.button] = 0; }); addEventListener('contextmenu', (e) => { if (this.capture) e.preventDefault(); });
  }
  clear() { this.q = [[], []]; }
  pad(i) { try { return (navigator.getGamepads?.() || []).filter(Boolean)[i] || null; } catch { return null; } }
  read(s) {
    const d = this.down, has = (...k) => k.some((c) => d.has(c)), o = { x: 0, y: 0, press: this.q[s], block: false, charge: false }; this.q[s] = [];
    if (s === 0) { o.x = has('KeyD') - has('KeyA'); o.y = has('KeyW') - has('KeyS'); if (this.solo) { o.x = o.x || has('ArrowRight') - has('ArrowLeft'); o.y = o.y || has('ArrowUp') - has('ArrowDown'); if (has('KeyK')) o.block = true; } o.block = o.block || !!this.m[2]; o.charge = has('KeyC'); }
    else { o.x = has('ArrowRight') - has('ArrowLeft'); o.y = has('ArrowUp') - has('ArrowDown'); o.block = has('KeyK', 'Numpad2'); o.charge = has('KeyP', 'Numpad7'); }
    if (s === 0) this.touch?.read(o); const p = this.pad(this.solo ? 0 : s === 1 ? 0 : 1); if (p) { const z = (v) => (Math.abs(v) > .25 ? v : 0), x = z(p.axes[0] || 0), y = z(p.axes[1] || 0); if (x || y) { o.x = x; o.y = -y; } const b = (i) => p.buttons[i]?.pressed, pr = this.pads[s] || {}; for (const i in PAD) { if (b(i) && !pr[i]) o.press.push(PAD[i]); pr[i] = b(i); } if (b(7)) o.block = true; if (b(6)) o.charge = true; this.pads[s] = pr; }
    return o;
  }
}
