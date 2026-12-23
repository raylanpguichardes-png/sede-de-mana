// Fluxos: fitas líquidas que saem das mãos, pés, cabeça e tronco e seguem o movimento.
import * as THREE from 'three';
import { V, clamp, lerp, rand, NOISE } from './util.js';

const N = 30, _p = V(), _d = V();
const PTS = [['hL', 0, -.1, 0, .11], ['hR', 0, -.1, 0, .11], ['kL', 0, -.05, 0, .12], ['kR', 0, -.05, 0, .12], ['chest', 0, .1, -.05, .3], ['head', 0, .16, -.06, .17]];
export class Streams {
  constructor(scene, body, fx, k = 1) {
    this.scene = scene; this.body = body; this.dark = !!fx.dark; const S = PTS.length, V2 = S * N * 2, g = this.g = new THREE.BufferGeometry(), A = (n, s) => { const a = new THREE.BufferAttribute(new Float32Array(V2 * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a.array; };
    this.pos = A('position', 3); this.tan = A('aT', 3); this.dat = A('aD', 4); const idx = []; for (let s = 0; s < S; s++) for (let i = 1; i < N; i++) { const a = (s * N + i - 1) * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setIndex(idx);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: 2, blending: fx.dark ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uA: { value: new THREE.Color(fx.dark ? '#0d0620' : fx.edge) }, uB: { value: new THREE.Color(fx.dark ? fx.edge : fx.core) }, uD: { value: fx.dark ? 1 : 0 } },
      vertexShader: `attribute vec3 aT; attribute vec4 aD; varying vec4 vD; void main(){ vD=aD; vec4 v=viewMatrix*vec4(position,1.); vec3 t=mat3(viewMatrix)*aT; vec2 n=normalize(vec2(-t.y,t.x)+1e-5); v.xy+=n*aD.x*aD.z; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `uniform vec3 uA,uB; uniform float uT,uD; varying vec4 vD; ${NOISE}
void main(){ float x=vD.x,u=vD.y,a=vD.w; float w=vnoise(vec3(u*5.-uT*3.2,x*1.4+vD.z*30.,uT*.7)); float y=x+(w-.5)*.9*u; float thr=0.; for(int i=0;i<4;i++){ float f=float(i); float c=sin(u*(5.+f*2.3)-uT*(6.+f*1.7)+f*2.1)*(.25+.45*u); thr+=smoothstep(.17,.0,abs(y-c))*(1.-u*.5); }
 float soft=smoothstep(1.,.0,abs(y)); float al=(soft*soft*.38+thr*.55)*a*pow(1.-u,.7); vec3 c=mix(uA,uB,clamp(thr*.75+.1,0.,1.)); if(uD>.5){ al=(soft*.75+thr*.5)*a*pow(1.-u,.6); c=mix(uA,uB*1.3,clamp(thr*.8,0.,1.)); } else c*=1.15; if(al<.01)discard; gl_FragColor=vec4(c,min(al,1.)); }`,
    })); this.m.frustumCulled = false; this.m.renderOrder = 6; scene.add(this.m);
    this.s = PTS.map(([b, x, y, z, w]) => ({ b, o: V(x, y, z), w: w * k * (b === 'chest' ? body.ch.body.thick : 1), p: Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0 })), last: V(), init: 0, acc: 0 })); this.t = rand(9);
  }
  // k: intensidade 0..2; focus: membros extra-brilhantes no ataque
  update(dt, k, arms = 0) {
    this.t += dt; const step = 1 / 75, H = this.body.ch.body.h; let any = 0; if (dt <= 0) return;
    this.s.forEach((s, si) => {
      _p.copy(s.o).applyMatrix4(this.body.b[s.b].matrixWorld); if (!s.init || s.last.distanceTo(_p) > 5) { for (const q of s.p) { q.x = _p.x; q.y = _p.y; q.z = _p.z; q.a = 0; q.vx = q.vy = q.vz = 0; } s.last.copy(_p); s.init = 1; }
      const sp = _p.distanceTo(s.last) / dt, hand = si < 2, want = clamp((sp - 1.6) / 9) * (k + (hand ? arms : 0)); s.acc += dt; const vx = (_p.x - s.last.x) / dt, vy = (_p.y - s.last.y) / dt, vz = (_p.z - s.last.z) / dt; let n = 0;
      while (s.acc >= step && n < 5) { s.acc -= step; n++; } if (n === 5) s.acc = 0;
      for (let i = n; i > 0; i--) { const q = s.p.pop(), u = (i - 1) / n; q.x = lerp(_p.x, s.last.x, u); q.y = lerp(_p.y, s.last.y, u); q.z = lerp(_p.z, s.last.z, u); q.vx = vx * .1; q.vy = vy * .1 + .25; q.vz = vz * .1; q.a = clamp(want, 0, 1.25); s.p.unshift(q); }
      for (let i = 1; i < N - 1; i++) { const q = s.p[i], a = s.p[i - 1], d = s.p[i + 1], w = i < 3 ? .3 : .55; q.x += ((a.x + d.x) / 2 - q.x) * w; q.y += ((a.y + d.y) / 2 - q.y) * w; q.z += ((a.z + d.z) / 2 - q.z) * w; } const h = s.p[0]; if (n === 0) { h.x = _p.x; h.y = _p.y; h.z = _p.z; } s.last.copy(_p);
      for (let i = 0; i < N; i++) { const q = s.p[i], e = Math.exp(-3.2 * dt); if (i) { const sw = 1.5 * dt * (i / N); q.x += q.vx * dt + Math.sin(this.t * 5 + i * .5 + si) * sw; q.y += q.vy * dt + Math.sin(this.t * 4.1 + i * .42 + si * 2) * sw * .7; q.z += q.vz * dt + Math.cos(this.t * 4.6 + i * .47 + si) * sw; if (q.y < .03) q.y = .03; } q.vx *= e; q.vy *= e; q.vz *= e; q.a *= Math.exp(-1.6 * dt); any = Math.max(any, q.a); }
      for (let i = 1; i < N - 1; i++) { const a = s.p[i - 1], q = s.p[i], b = s.p[i + 1], k = .22; q.x += ((a.x + b.x) * .5 - q.x) * k; q.y += ((a.y + b.y) * .5 - q.y) * k; q.z += ((a.z + b.z) * .5 - q.z) * k; } // alisa quinas
      for (let i = 0; i < N; i++) { const q = s.p[i], a = s.p[Math.max(0, i - 1)], b = s.p[Math.min(N - 1, i + 1)], u = i / (N - 1), tx = a.x - b.x, ty = a.y - b.y, tz = a.z - b.z, w = s.w * H * (.55 + u * 1.15) * (.5 + .5 * Math.min(1, q.a)); for (const e of [0, 1]) { const j = (si * N + i) * 2 + e, j3 = j * 3, j4 = j * 4; this.pos[j3] = q.x; this.pos[j3 + 1] = q.y; this.pos[j3 + 2] = q.z; this.tan[j3] = tx; this.tan[j3 + 1] = ty; this.tan[j3 + 2] = tz; this.dat[j4] = e ? 1 : -1; this.dat[j4 + 1] = u; this.dat[j4 + 2] = w; this.dat[j4 + 3] = q.a; } }
    });
    this.m.visible = any > .02; if (this.m.visible) { for (const n of ['position', 'aT', 'aD']) this.g.attributes[n].needsUpdate = true; this.m.material.uniforms.uT.value = this.t; }
  }
  cut() { for (const s of this.s) s.init = 0; }
  dispose() { this.scene.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
}
