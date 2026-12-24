// Fluxo: título, saves, menus, seleção, luta, resultado.
import * as THREE from 'three';
import { ROSTER, byId } from './roster.js';
import { ARENAS } from './arena.js';
import { Renderer } from './render.js';
import { TitleStage, SelectStage, portraits } from './stage.js';
import { Game } from './game.js';
import { HUD } from './ui.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { LEVELS } from './ai.js';
import { Touch, ICON } from './touch.js';
import { PHONE } from './util.js';
import { loadModels } from './modelo.js';

const KEY = 'sede-de-mana-v1', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { settings: { sfx: 80, music: 60, quality: PHONE ? 0 : 1, buzz: true, shake: !calm, flash: !calm }, slots: [null, null, null] };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { Object.assign(store.settings, s.settings); store.slots = s.slots || store.slots; } } catch { /* sem armazenamento: joga sem salvar */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); return true; } catch { return false; } };
const S = store.settings, ui = document.getElementById('ui'), over = document.getElementById('over');
let R, hud, title, sel, game = null, scene = null, slot = -1, imgs, mode = 'title', paused = false, cfg = { mode: 'bot', level: 1, rounds: 2, split: true, p: ['vhezkar', 'ilzhae'], arena: 0 }, camK = 0;
const input = new Input(), audio = new Sound(S), root = document.documentElement; let touch = null, tOn = false;
const fail = (m) => { ui.innerHTML = `<section class="boot"><h1 class="logo">Sede de Mana</h1><p>${m}</p></section>`; };

/* ---------- telas ---------- */
let back = null, nav = null;
function show(html, o = {}) { ui.innerHTML = html; back = o.back || null; nav = o.nav || null; ui.classList.toggle('off', !html); camK = o.k ?? 1; const b = o.focus ? ui.querySelector(o.focus) : ui.querySelector('button:not([disabled])'); b?.focus({ preventScroll: true }); }
const on = (s, f, r = ui) => r.querySelectorAll(s).forEach((e) => e.addEventListener('click', (ev) => { audio.init(); audio.play('ok'); f(e, ev); }));
ui.addEventListener('mouseover', (e) => { const b = e.target.closest('button'); if (b && !b.disabled && b !== document.activeElement && !b.closest('.select')) b.focus({ preventScroll: true }); });
document.addEventListener('focusin', (e) => { if (e.target.tagName === 'BUTTON') audio.play('tick'); });

// liga e desliga os controles de toque conforme o que a pessoa usa
function setTouch(v) { if (v === tOn) return; tOn = v; root.classList.toggle('touch', v); touch = touch || new Touch(input, { pause: () => pause(), buzz: () => S.buzz }); if (hud) hud.touch = v; if (!v) touch.hide(); else if (mode === 'fight' && !paused && game) touch.show(game); }
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') setTouch(true); else if (e.pointerType === 'mouse' && !PHONE) setTouch(false); }, true);
// tela cheia deitada, onde o navegador deixa
const alone = () => matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches || navigator.standalone;
async function wide() { if (!tOn || !PHONE) return; try { if (!document.fullscreenElement && !alone()) await root.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* o navegador não deixa: segue na janela */ } }
const upright = () => tOn && PHONE && innerHeight > innerWidth;
const turnEl = document.createElement('div'); turnEl.id = 'turn'; turnEl.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="21" y="8" width="22" height="40" rx="3"/><path d="M8 40c2 10 11 17 22 17M8 40l-4 7M8 40l7 4"/></svg><h2>Vire o celular</h2><p>A luta é com a tela deitada.</p>${root.requestFullscreen ? '<button class="btn go">Abrir em tela cheia</button>' : ''}`; document.body.append(turnEl); turnEl.querySelector('button')?.addEventListener('click', () => { audio.init(); wide(); });
let lockW = null; async function awake(v) { try { if (v && !lockW) lockW = await navigator.wakeLock?.request('screen'); else if (!v && lockW) { lockW.release(); lockW = null; } } catch { lockW = null; } }

function showTitle() {
  const any = store.slots.some(Boolean); show(`<section class="title"><div class="mid"><h1 class="logo"><span>Sede</span><span>de Mana</span></h1><nav class="menu"><button data-a="new">Novo jogo</button><button data-a="load" ${any ? '' : 'disabled'}>Carregar jogo</button><button data-a="opt">Opções</button></nav></div><p class="foot">Quatro vampiros feitos de mana. Nenhum rosto. Muita sede.</p></section>`, { k: 0, focus: any ? '[data-a=load]' : '[data-a=new]' });
  on('[data-a]', (e) => (e.dataset.a !== 'opt' && wide(), { new: () => showSlots(true), load: () => showSlots(false), opt: () => showOpt(showTitle) })[e.dataset.a]()); audio.music('menu');
}
const fmt = (t) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) + ', ' + new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const fav = (s) => { const u = Object.entries(s.use || {}).sort((a, b) => b[1] - a[1])[0]; return u ? byId(u[0])?.name : null; };
function showSlots(isNew, ask = -1) {
  show(`<section class="veil"><div class="panel"><h2>${isNew ? 'Novo jogo' : 'Carregar jogo'}</h2><div class="slots">${store.slots.map((s, i) => `<button class="slot" data-i="${i}" ${!isNew && !s ? 'disabled' : ''}><b>${i + 1}</b><div>${s ? `${s.wins} vitórias, ${s.losses} derrotas${fav(s) ? '<br><span>Mais usado: ' + fav(s) + '</span>' : ''}` : 'Espaço vazio'}</div><span>${s ? fmt(s.last) : ''}</span></button>`).join('')}</div>${ask >= 0 ? `<div class="box"><p>O espaço ${ask + 1} já tem um jogo. Começar de novo apaga esse progresso.</p><div class="row"><button class="btn go" data-yes>Apagar e começar</button><button class="btn" data-no>Manter</button></div></div>` : ''}<div class="row"><button class="btn" data-back>Voltar</button></div></div></section>`, { back: showTitle, focus: ask >= 0 ? '[data-no]' : null });
  on('.slot', (e) => { const i = +e.dataset.i; if (isNew) { if (store.slots[i]) return showSlots(true, i); create(i); } else { slot = i; showHub(); } }); on('[data-yes]', () => create(ask)); on('[data-no]', () => showSlots(true)); on('[data-back]', showTitle);
}
function create(i) { store.slots[i] = { created: Date.now(), last: Date.now(), fights: 0, wins: 0, losses: 0, use: {} }; slot = i; save(); showHub(); }
function showHub() {
  mode = 'title'; show(`<section class="title"><div class="mid"><h2>Menu principal</h2><nav class="menu"><button data-a="vs">Versus</button><button disabled>História<small>Modo PvE em construção</small></button><button data-a="help">Controles e golpes</button><button data-a="opt">Opções</button><button data-a="back">Voltar ao título</button></nav></div></section>`, { back: showTitle });
  on('[data-a]', (e) => ({ vs: showMode, help: () => showHelp(showHub), opt: () => showOpt(showHub), back: showTitle })[e.dataset.a]()); audio.music('menu');
}
function showMode() {
  const T = (k, v, l) => `<button class="btn" data-k="${k}" data-v="${v}" aria-pressed="${String(cfg[k]) === String(v)}">${l}</button>`;
  show(`<section class="veil"><div class="panel"><h2>Versus</h2><div class="box"><div class="opt"><span>Adversário</span><div class="row">${T('mode', 'bot', 'Bot')}${T('mode', 'p2', 'Player 2')}</div></div>${cfg.mode === 'bot' ? `<div class="opt"><span>Dificuldade</span><div class="row">${LEVELS.map((l, i) => T('level', i, l)).join('')}</div></div>` : `<div class="opt"><span>Tela</span><div class="row">${T('split', true, 'Dividida')}${T('split', false, 'Compartilhada')}</div></div>`}<div class="opt"><span>Vitórias para vencer</span><div class="row">${T('rounds', 1, '1')}${T('rounds', 2, '2')}${T('rounds', 3, '3')}</div></div>${cfg.mode === 'p2' ? tOn ? '<p class="tapwarn">Você joga pelo toque. O Player 2 precisa de um controle ou teclado ligado ao aparelho.</p>' : '<p class="tapwarn">Player 2 joga com um controle ou no teclado: setas para andar, J ataca, K defende, L dá dash, M pula, U e I habilidades, O ultimate, P carrega, H transforma, N arremessa.</p>' : ''}</div><div class="row"><button class="btn go" data-go>Escolher personagens</button><button class="btn" data-back>Voltar</button></div></div></section>`, { back: showHub, focus: '[data-go]' });
  on('[data-k]', (e) => { const v = e.dataset.v; cfg[e.dataset.k] = v === 'true' ? true : v === 'false' ? false : isNaN(v) ? v : +v; const q = `[data-k=${e.dataset.k}][data-v="${v}"]`; showMode(); ui.querySelector(q)?.focus(); }); on('[data-go]', showSelect); on('[data-back]', showHub);
}
const HELP = [['Andar', '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>'], ['Atacar e emendar combo', '<kbd>Clique esquerdo</kbd>'], ['Defender', '<kbd>Clique direito</kbd>'], ['Dash (gasta pouca mana)', '<kbd>Shift</kbd>'], ['Pular e pulo duplo', '<kbd>Espaço</kbd>'], ['Escalar e correr na parede', 'pule contra ela'], ['Habilidades', '<kbd>Q</kbd><kbd>E</kbd>'], ['Ultimate, com mana cheia', '<kbd>R</kbd>'], ['Carregar mana', '<kbd>C</kbd> segure'], ['Forma bestial, com a sede cheia', '<kbd>F</kbd>'], ['Arremessar objetos (só na fera)', '<kbd>G</kbd>'], ['Pausar', '<kbd>Esc</kbd>']];
const TIPS = [['Parede', 'Pule ou dê dash contra um muro, pilar, rocha ou a barreira. Suba, corra em volta e aperte Espaço para saltar ou Clique para cair em cima do inimigo.'], ['Impulso', 'Espaço no meio do dash lança você longe. Espaço logo acima do inimigo pisa nele e devolve seus pulos.'], ['Bater e sair', 'Ataque correndo para cortar e atravessar. Depois de acertar, o dash sai de graça.'], ['Embalo', 'Ficar em movimento aumenta sua velocidade, sua força e a sede.'], ['Lançar para o ar', 'Acerte um golpe e aperte Espaço. Continue batendo lá em cima.'], ['Aparo', 'Defenda no instante do golpe para atordoar quem atacou.'], ['Dissipar', 'Aperte Shift enquanto apanha. Custa 30 de mana e joga você para trás do inimigo.'], ['Choque de mana', 'Duas habilidades que se encontram travam uma disputa. Quem apertar mais ataque vence.'], ['Sede', 'A barra vermelha enche lutando, apanhando ou carregando com C. Cheia, libera 30 segundos de fera, com garras, roubo de vida e outras habilidades.'], ['Cenário', 'Quebre cristais para ganhar mana. Pilares caem em cima de quem estiver perto.']];
const tk = (...k) => k.map((x) => `<span class="tk">${ICON[x]}</span>`).join('');
const HELPT = () => { const c = game?.f?.[0]?.ch.id || cfg.p[0]; return [['Andar', 'arraste no lado esquerdo'], ['Atacar (segure para emendar)', tk('atk')], ['Pular e pulo duplo', tk('jump')], ['Dash (gasta pouca mana)', tk('dash')], ['Defender', tk('block') + ' segure'], ['Escalar e correr na parede', 'pule contra ela'], ['Habilidades', tk(c + '_q', c + '_e')], ['Ultimate, com mana cheia', tk(c + '_r')], ['Carregar mana', tk('charge') + ' segure'], ['Forma bestial, com a sede cheia', tk('beast')], ['Arremessar objetos (só na fera)', tk('grab')], ['Pausar', tk('pause')]]; };
const TIPST = { Parede: 'Pule ou dê dash contra um muro, pilar, rocha ou a barreira. Suba, corra em volta e toque em pular para saltar ou em atacar para cair em cima do inimigo.', Impulso: 'Deslize o polegar do dash para o pulo e saia voando longe. Pular logo acima do inimigo pisa nele e devolve seus pulos.', 'Lançar para o ar': 'Acerte um golpe e deslize para o pulo. Continue batendo lá em cima.', Dissipar: 'Toque em dash enquanto apanha. Custa 30 de mana e joga você para trás do inimigo.', 'Choque de mana': 'Duas habilidades que se encontram travam uma disputa. Toque em qualquer lugar, o mais rápido que puder.', Sede: 'A barra vermelha enche lutando, apanhando ou carregando mana. Cheia, libera 30 segundos de fera, com garras, roubo de vida e outras habilidades.' };
function helpHTML() { if (tOn) return `<div class="box keys">${HELPT().map(([a, b]) => `<div><span>${a}</span><span>${b}</span></div>`).join('')}</div>`; return `<div class="box keys">${HELP.map(([a, b]) => `<div><span>${a}</span><span>${b}</span></div>`).join('')}</div>`; }
function showHelp(b) { show(`<section class="veil"><div class="panel wide"><h2>Controles e golpes</h2>${helpHTML()}<div class="box">${TIPS.map(([a, b]) => `<p><b>${a}.</b> ${tOn && TIPST[a] || b}</p>`).join('')}</div><div class="row"><button class="btn" data-back>Voltar</button></div></div></section>`, { back: b }); on('[data-back]', b); }
function optHTML() { const T = (k, v, l) => `<button class="btn" data-s="${k}" data-v="${v}" aria-pressed="${S[k] === v}">${l}</button>`; return `<div class="box"><label class="opt"><span>Efeitos sonoros</span><input type="range" min="0" max="100" value="${S.sfx}" data-r="sfx"></label><label class="opt"><span>Música</span><input type="range" min="0" max="100" value="${S.music}" data-r="music"></label><div class="opt"><span>Qualidade gráfica</span><div class="row">${['Leve', 'Normal', 'Alta'].map((l, i) => T('quality', i, l)).join('')}</div></div><div class="opt"><span>Tremor de câmera</span><div class="row">${T('shake', true, 'Ligado')}${T('shake', false, 'Desligado')}</div></div><div class="opt"><span>Clarões na tela</span><div class="row">${T('flash', true, 'Ligados')}${T('flash', false, 'Desligados')}</div></div>${tOn && navigator.vibrate ? `<div class="opt"><span>Vibração</span><div class="row">${T('buzz', true, 'Ligada')}${T('buzz', false, 'Desligada')}</div></div>` : ''}<div class="opt" ${root.requestFullscreen ? '' : 'hidden'}><span>Tela cheia</span><div class="row"><button class="btn" data-full>Alternar</button></div></div></div>`; }
function wireOpt(root, redraw) { root.querySelectorAll('[data-r]').forEach((e) => e.addEventListener('input', () => { S[e.dataset.r] = +e.value; audio.init(); audio.vol(); save(); })); on('[data-s]', (e) => { const v = e.dataset.v; S[e.dataset.s] = v === 'true' ? true : v === 'false' ? false : +v; save(); if (e.dataset.s === 'quality') { R.scale = 1; R.low = false; R.resize(); } if (game) game.fx.density = S.quality ? 1 : .5; const q = `[data-s=${e.dataset.s}][data-v="${v}"]`; redraw(); document.querySelector(q)?.focus(); }, root); on('[data-full]', full, root); }
function full() { try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); p?.catch?.(() => {}); } catch { /* o navegador recusou */ } }
function showOpt(b) { show(`<section class="veil"><div class="panel"><h2>Opções</h2>${optHTML()}<div class="row"><button class="btn" data-back>Voltar</button></div></div></section>`, { back: b, focus: '[data-back]' }); wireOpt(ui, () => showOpt(b)); on('[data-back]', b); }

/* ---------- seleção ---------- */
let pk = null;
function showSelect() {
  mode = 'select'; sel = sel || new SelectStage(); audio.music('select'); const bot = cfg.mode === 'bot'; pk = { cur: cfg.p.map((id) => ROSTER.findIndex((c) => c.id === id)), ok: [false, false], bot };
  const cells = []; for (let i = 0; i < 4; i++) cells.push(`<div class="cwrap" data-c="${i}"><button class="cell" aria-label="${ROSTER[i].name}"><img alt="" src="${imgs[ROSTER[i].id]}"></button><i class="a"></i><i class="b"></i><u class="a">1P</u><u class="b">${bot ? 'COM' : '2P'}</u></div>`); const no = '<div class="cwrap"><div class="cell no">?</div></div>';
  const emb = '<div class="emb"><svg viewBox="-60 -60 120 120" aria-hidden="true"><circle r="50" fill="#14111b"/><circle r="50" fill="none" stroke="#f4ead6" stroke-width="3"/><path d="M-46-34C-20-30-12-18 0-2 12-18 20-30 46-34 26-14 16 8 0 44-16 8-26-14-46-34Z" fill="#f4ead6"/><path d="M-20-12C-10-8-4 0 0 10 4 0 10-8 20-12 12 2 6 14 0 30-6 14-12 2-20-12Z" fill="#ff2b4a"/></svg></div>';
  show(`<section class="select"><header><h2>Escolha seu vampiro</h2><span class="who"></span></header><div class="side l"></div><div class="grid">${cells.join('')}${no}${emb}${no}${no}${no}${no.repeat(4)}</div><div class="side r"></div><footer><span class="tip"></span><span class="row"><button class="btn go" data-ok>Confirmar</button><button class="btn" data-rnd>Aleatório</button><button class="btn" data-back>Voltar</button></span></footer></section>`, { back: () => { if (pk.ok[1] && pk.bot) { pk.ok[1] = false; drawSel(); } else if (pk.ok[0]) { pk.ok[0] = false; pk.ok[1] = false; drawSel(); } else { leaveSel(); showMode(); } }, nav: selNav, focus: '.none' });
  ui.querySelectorAll('[data-c]').forEach((e) => { const i = +e.dataset.c; e.addEventListener('pointerenter', (ev) => { if (ev.pointerType !== 'mouse') return; const s = turn(); if (s >= 0 && pk.cur[s] !== i) { pk.cur[s] = i; audio.play('tick'); drawSel(); } }); e.querySelector('button').addEventListener('click', () => { const s = turn(); if (s < 0) return; if (tOn && pk.cur[s] !== i) { pk.cur[s] = i; audio.play('tick'); return drawSel(); } pk.cur[s] = i; lock(s); }); });
  on('[data-ok]', () => { const s = turn(); if (s >= 0) lock(s); });
  on('[data-rnd]', () => { const s = turn(); if (s >= 0) { pk.cur[s] = Math.random() * 4 | 0; lock(s); } }); on('[data-back]', () => back()); drawSel();
}
const turn = () => (!pk.ok[0] ? 0 : !pk.ok[1] ? 1 : -1);
function leaveSel() { sel.show(0, null); sel.show(1, null); mode = 'title'; }
function lock(s) { if (pk.ok[s]) return; pk.ok[s] = true; audio.init(); audio.play('ok'); audio.play('growl', { pitch: 1 }); sel.lock(s); drawSel(); if (pk.ok[0] && pk.ok[1]) { cfg.p = pk.cur.map((i) => ROSTER[i].id); setTimeout(() => { if (pk.ok[0] && pk.ok[1] && mode === 'select') { leaveSel(); showMaps(); } }, 950); } }
function drawSel() {
  ui.querySelectorAll('[data-c]').forEach((e) => { const i = +e.dataset.c; e.classList.toggle('s0', pk.cur[0] === i); e.classList.toggle('s1', pk.cur[1] === i && (!pk.bot || pk.ok[0])); });
  ['l', 'r'].forEach((s, i) => { const e = ui.querySelector('.side.' + s), vis = i === 0 || !pk.bot || pk.ok[0], c = ROSTER[pk.cur[i]]; sel.show(i, vis ? c : null); if (!vis) { e.innerHTML = ''; return; } e.style.setProperty('--ac', c.accent); e.innerHTML = `<div class="plate">${c.name}</div><div class="type">${c.type}, ${c.weapon.toLowerCase()}</div><div class="sk">${['q', 'e', 'r'].map((k) => `<p><b>${c.skills[k].name}</b><span>${c.skills[k].desc}</span></p>`).join('')}</div>`; });
  const t = turn(); ui.querySelector('.who').textContent = t < 0 ? 'Tudo pronto' : pk.bot ? (t ? 'Escolha o adversário' : 'Player 1 escolhe') : [!pk.ok[0] && 'Player 1', !pk.ok[1] && 'Player 2'].filter(Boolean).join(' e ') + ' escolhendo'; ui.querySelector('.tip').innerHTML = tOn ? 'Toque para ver, toque de novo para escolher' : pk.bot ? '<kbd>A</kbd> <kbd>D</kbd> mudar <kbd>Espaço</kbd> confirmar <kbd>Esc</kbd> voltar' : 'Player 1: <kbd>A</kbd> <kbd>D</kbd> <kbd>Espaço</kbd> Player 2: <kbd>←</kbd> <kbd>→</kbd> <kbd>Enter</kbd>';
}
function selNav(c) { const mv = (s, d) => { if (!pk.ok[s]) { pk.cur[s] = (pk.cur[s] + d + 4) % 4; audio.play('tick'); drawSel(); } }, t = turn(); if (pk.bot) { if (t < 0) return true; if (c === 'KeyA' || c === 'ArrowLeft') mv(t, -1); else if (c === 'KeyD' || c === 'ArrowRight') mv(t, 1); else if (c === 'Space' || c === 'Enter' || c === 'KeyJ') { if (document.activeElement?.matches('[data-rnd],[data-back],[data-ok]')) return false; lock(t); } else return false; return true; } if (c === 'KeyA') mv(0, -1); else if (c === 'KeyD') mv(0, 1); else if (c === 'Space') lock(0); else if (c === 'ArrowLeft') mv(1, -1); else if (c === 'ArrowRight') mv(1, 1); else if (c === 'Enter' || c === 'KeyJ') lock(1); else return false; return true; }
function showMaps() {
  mode = 'title'; show(`<section class="veil"><div class="panel wide"><h2>Onde vai ser a luta?</h2><div class="maps">${ARENAS.map((a, i) => `<button class="map" data-m="${i}" style="--bg:linear-gradient(${a.sky[0]},${a.sky[1]} 45%,${a.sky[2]} 75%,${a.sky[3]});--sun:${a.sun};--disc:${a.disc};--gr:${a.stone2}"><span>${a.name}<small>${a.desc}</small></span></button>`).join('')}</div><div class="row"><button class="btn" data-back>Voltar</button></div></div></section>`, { back: showSelect });
  on('[data-m]', (e) => { cfg.arena = +e.dataset.m; startFight(); }); on('[data-back]', showSelect);
}

/* ---------- luta ---------- */
function startFight() {
  const [a, b] = cfg.p.map(byId); mode = 'load'; audio.music(null); show(`<section class="load"><div class="vs"><figure><img alt="" src="${imgs[a.id]}"><span style="color:${a.accent}">${a.name}</span></figure><span>vs</span><figure><img alt="" src="${imgs[b.id]}"><span style="color:${b.accent}">${b.name}</span></figure></div>${helpHTML()}</section>`);
  setTimeout(() => {
    game?.dispose(); scene = new THREE.Scene(); input.solo = cfg.mode === 'bot'; const s = store.slots[slot]; hud.el.style.opacity = 1;
    game = new Game({ scene, chars: [a, b], arena: ARENAS[cfg.arena], R, mode: cfg.mode, level: cfg.level, rounds: cfg.rounds, split: cfg.split, settings: S, audio, input, ui: new Proxy(hud, { get: (t, k) => (typeof t[k] === 'function' ? (...x) => t[k](...x) : k === 'dmg' ? undefined : t[k]) }), onEnd, firstFight: !s || s.fights === 0 });
    game.warm(); R.warm(scene, game); game.unwarm(); mode = 'fight'; paused = false; input.capture = true; input.clear(); show('', {}); document.activeElement?.blur(); audio.music('fight'); if (tOn) touch.show(game, !s || s.fights < 2); awake(true); if (upright()) pause();
  }, 700);
}
// o HUD precisa existir antes do primeiro round
const _start = Game.prototype.startRound; Game.prototype.startRound = function () { if (this.round === 0 && this.mode !== 'demo') hud.build(this); _start.call(this); };
function onEnd(w, g) {
  const s = store.slots[slot], me = g.f[0]; if (s) { s.fights++; s.last = Date.now(); s.use[me.ch.id] = (s.use[me.ch.id] || 0) + 1; if (cfg.mode === 'bot') { if (w === 0) s.wins++; else s.losses++; } save(); }
  mode = 'end'; input.capture = false; touch?.hide(); awake(false); hud.hide(); audio.music('select'); const c = g.f[w].ch, t = g.f[w].stats; show(`<section class="end" style="--ac:${c.accent}"><h2>${c.name} venceu</h2><div class="box"><dl><div><dt>Maior combo</dt><dd>${t.best}</dd></div><div><dt>Golpes certos</dt><dd>${t.hits}</dd></div><div><dt>Dano causado</dt><dd>${Math.round(t.dmg)}</dd></div></dl></div><div class="row"><button class="btn go" data-a="again">Revanche</button><button class="btn" data-a="sel">Trocar personagens</button><button class="btn" data-a="hub">Menu principal</button></div></section>`);
  on('[data-a]', (e) => ({ again: startFight, sel: () => { endFight(); showSelect(); }, hub: () => { endFight(); showHub(); } })[e.dataset.a]());
}
function endFight() { game?.dispose(); game = null; scene = null; input.capture = false; touch?.hide(); awake(false); hud.hide(); mode = 'title'; }
function pause(sub) {
  if (mode !== 'fight') return; paused = true; input.capture = false; touch?.hide(); audio.vol(); show(`<section class="pause">${sub === 'opt' ? `<div class="panel"><h2>Opções</h2>${optHTML()}<div class="row"><button class="btn" data-p="">Voltar</button></div></div>` : sub === 'help' ? `<div class="panel wide"><h2>Controles</h2>${helpHTML()}<div class="row"><button class="btn" data-p="">Voltar</button></div></div>` : '<h2>Pausado</h2><nav class="menu"><button data-g="go">Continuar</button><button data-p="help">Controles</button><button data-p="opt">Opções</button><button data-g="re">Recomeçar luta</button><button data-g="sel">Trocar personagens</button><button data-g="hub">Sair para o menu</button></nav>'}</section>`, { back: sub ? () => pause() : resume });
  if (sub === 'opt') wireOpt(ui, () => pause('opt')); on('[data-p]', (e) => pause(e.dataset.p)); on('[data-g]', (e) => ({ go: resume, re: startFight, sel: () => { endFight(); showSelect(); }, hub: () => { endFight(); showHub(); } })[e.dataset.g]());
}
function resume() { if (upright()) return; if (tOn) { wide(); touch.show(game, touch.lt > 0); } paused = false; input.capture = true; input.clear(); show('', {}); document.activeElement?.blur(); }

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey) return; if (mode === 'fight' && !paused) { if (e.code === 'Escape') { e.preventDefault(); pause(); } return; } if (nav && nav(e.code)) { e.preventDefault(); return; }
  if (e.code === 'Escape' && back) { e.preventDefault(); audio.play('back'); back(); return; } const d = { ArrowDown: 1, KeyS: 1, ArrowRight: 1, KeyD: 1, ArrowUp: -1, KeyW: -1, ArrowLeft: -1, KeyA: -1 }[e.code]; if (d && document.activeElement?.type !== 'range') { const b = [...ui.querySelectorAll('button:not([disabled])')].filter((x) => x.offsetParent); if (!b.length) return; e.preventDefault(); const i = b.indexOf(document.activeElement); b[(i + d + b.length) % b.length].focus(); }
});
input.onBlur = () => { if (mode === 'fight' && !paused) pause(); };
let padPrev = {}; function padMenu() { const p = input.pad(0); if (!p || (mode === 'fight' && !paused)) { if (p && p.buttons[9]?.pressed && !padPrev[9]) pause(); padPrev = p ? { 9: p.buttons[9]?.pressed } : {}; return; } const y = p.axes[1] || 0, x = p.axes[0] || 0, k = { ArrowUp: p.buttons[12]?.pressed || y < -.6, ArrowDown: p.buttons[13]?.pressed || y > .6, ArrowLeft: p.buttons[14]?.pressed || x < -.6, ArrowRight: p.buttons[15]?.pressed || x > .6, Enter: p.buttons[0]?.pressed, Escape: p.buttons[1]?.pressed }; for (const c in k) { if (k[c] && !padPrev[c]) { if (c === 'Enter' && !(nav && nav('Enter'))) document.activeElement?.click?.(); else if (c !== 'Enter') dispatchEvent(new KeyboardEvent('keydown', { code: c })); } padPrev[c] = k[c]; } }

let last = 0;
function frame(now) {
  requestAnimationFrame(frame); const gap = (now - last) / 1000 || .016, raw = Math.min(.1, gap); last = now; if (R) R.skip = gap > .3; /* janela em segundo plano não conta como lentidão */ if (window.__hold) return; step(raw);
}
function step(raw) {
  padMenu(); const dt = Math.min(raw, .05);
  if (game && (mode === 'fight' || mode === 'end')) { if (!paused && mode === 'fight') { game.update(dt); if (tOn) touch.update(game, dt); } else if (mode === 'end') { game.time += dt; for (const f of game.f) { f.update(dt); } game.fx.update(dt); for (const v of game.views) v.update(dt, game); } if (!game) return; game.arena.dark(game.post.dark); R.frame(scene, game.views.map((v) => v.cam), game.post, game.time, raw, game); }
  else if (mode === 'select') { sel.cam.aspect = innerWidth / innerHeight; sel.cam.updateProjectionMatrix(); sel.update(dt); R.frame(sel.scene, [sel.cam], null, sel.t, raw); }
  else if (mode !== 'load') { title.cam.aspect = innerWidth / innerHeight; title.update(dt, camK); R.frame(title.scene, [title.cam], title.post, title.t, raw); }
}
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { R?.resize(); if (upright() && mode === 'fight' && !paused) pause(); else if (tOn && touch && !touch.el.hidden) touch.measure(); }, PHONE ? 140 : 0); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { audio.c?.suspend?.(); if (mode === 'fight' && !paused) pause(); } else audio.c?.resume?.(); });
// botão voltar do celular: volta uma tela ou pausa, em vez de sair do jogo
if (PHONE) { const arm = () => { try { if (!history.state?.sede) history.pushState({ sede: 1 }, ''); } catch { /* sem histórico */ } }; addEventListener('click', arm); addEventListener('popstate', () => { if (mode === 'fight' && !paused) { pause(); arm(); } else if (back) { audio.play('back'); back(); arm(); } }); }
document.getElementById('c').addEventListener('webglcontextrestored', () => location.reload());
function boot() {
  if (PHONE) setTouch(true);
  try { R = new Renderer(document.getElementById('c'), S); } catch { return fail('Este navegador não abriu o WebGL. Tente no Chrome, Edge ou Firefox com aceleração de hardware ligada.'); }
  loadModels(['vhezkar', 'ilzhae', 'bhorgram', 'syvhael']).then(() => { imgs = portraits(R); hud = new HUD(imgs); hud.touch = tOn; { const t0 = performance.now(); title = new TitleStage(R); window.__tt = performance.now() - t0; } showTitle(); requestAnimationFrame(frame); document.documentElement.dataset.ready = 1; });
  const wake = () => { audio.init(); removeEventListener('pointerdown', wake); removeEventListener('keydown', wake); }; addEventListener('pointerdown', wake); addEventListener('keydown', wake); if (PHONE) for (const n of ['touchend', 'click']) addEventListener(n, () => { if (audio.c && audio.c.state !== 'running') audio.c.resume?.(); });
}
window.__sdm = { get game() { return game; }, get R() { return R; }, cfg, step, startFight, get mode() { return mode; }, get touch() { return touch; } };
boot();
