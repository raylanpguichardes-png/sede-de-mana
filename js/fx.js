// Partículas, cortes, ondas, cristais, detritos, fitas de mana.
import * as THREE from 'three';
import { V, rand, clamp, lerp, TAU, NOISE, outCubic, smooth, pick } from './util.js';
export const warmKinds = () => Object.keys(M);

const MAXP = 2600;
class Particles {
  constructor(scene, additive) {
    const q = new THREE.PlaneGeometry(1, 1), g = this.g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const A = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.pos = A('iPos', 3); this.vel = A('iVel', 3); this.col = A('iCol', 4); this.dat = A('iDat', 3); this.live = []; this.n = 0; g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec3 iPos,iVel,iDat; attribute vec4 iCol; varying vec2 vU; varying vec4 vC; varying float vT,vR;
void main(){ vU=uv*2.-1.; vC=iCol; vT=iDat.y; vec4 c=viewMatrix*vec4(iPos,1.); vec2 o=position.xy*iDat.x;
 if((iDat.y>.5&&iDat.y<1.5)||(iDat.y>3.5&&iDat.y<4.5)){ vec2 v=(viewMatrix*vec4(iVel,0.)).xy; float l=length(v)+1e-4; v/=l; o=v*position.x*iDat.x*(1.+l*.32)+vec2(-v.y,v.x)*position.y*iDat.x*.24; }
 else { float s=sin(iDat.z),k=cos(iDat.z); if(iDat.y>4.5)o.y*=.25+.75*abs(sin(iDat.z*2.3+iPos.y*3.)); o=vec2(o.x*k-o.y*s,o.x*s+o.y*k); } vR=iDat.z;
 c.xy+=o; gl_Position=projectionMatrix*c; }`,
      fragmentShader: `varying vec2 vU; varying vec4 vC; varying float vT,vR; ${NOISE} void main(){ float a; float r=length(vU); vec3 col=vC.rgb;
 if(vT<.5)a=pow(max(0.,1.-r),1.6); else if(vT<1.5)a=smoothstep(1.,.0,abs(vU.y))*smoothstep(1.,.1,abs(vU.x)); else if(vT<2.5)a=smoothstep(1.,.86,abs(vU.x)*.9+abs(vU.y)*(1.2+vU.x*.6)); else if(vT<3.5){ float n=fbm(vec3(vU*1.7+vR,vR*3.+vC.a*1.5)); a=smoothstep(.95,.15,r+(n-.5)*1.1)*.8; col*=.72+n*.6; } else if(vT<4.5){ float x=vU.x*.5+.5; float w=.15+.85*x*x; float d=abs(vU.y)/w; a=smoothstep(1.,.55,d)*smoothstep(0.,.12,x)*smoothstep(1.,.9,x); col*=.8+1.3*smoothstep(.5,.0,abs(vU.y-w*.3)/w)*x; } else { a=smoothstep(1.,.85,r*(1.+.25*vU.x)); col*=.75+.35*vU.y; }
 if(a*vC.a<.01)discard; gl_FragColor=vec4(col,a*vC.a); }`,
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 12 : 11; scene.add(this.mesh);
  }
  add(o) { if (this.live.length < MAXP) this.live.push(o); }
  update(dt, floor) {
    const L = this.live; let w = 0;
    for (let i = 0; i < L.length; i++) {
      const p = L[i]; p.t += dt; if (p.t >= p.life) continue; if (p.t < 0) { L[w++] = p; continue; }
      p.vy -= p.g * dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; p.vz *= d;
      if (p.seek) { const k = p.seek, u = clamp(p.t / p.life), m = 14 * u * dt; p.x += (k.x - p.x) * m; p.y += (k.y - p.y) * m; p.z += (k.z - p.z) * m; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.vr * dt; if (p.wind && this.movers) for (const f of this.movers) { const dx = p.x - f.pos.x, dy = p.y - f.pos.y - 1, dz = p.z - f.pos.z, d = dx * dx + dy * dy + dz * dz; if (d < 6) { const k = (1 - d / 6) * dt * 5; p.vx += (f.vel.x * .5 + dx * 2) * k; p.vy += (1.4 + dy) * k; p.vz += (f.vel.z * .5 + dz * 2) * k; } } if (p.rest && p.y < .03) { p.y = .03; p.vx *= .9; p.vz *= .9; p.vy = 0; p.vr = 0; }
      if (p.bounce && p.y < .04) { p.y = .04; p.vy *= -.4; p.vx *= .7; p.vz *= .7; }
      L[w++] = p;
    }
    L.length = w; let n = 0; const P = this.pos.array, V2 = this.vel.array, C = this.col.array, D = this.dat.array;
    for (const p of L) { if (p.t < 0) continue; const u = p.t / p.life, a = p.a * (u < .12 ? u / .12 : 1 - (u - .12) / .88), s = p.s * lerp(1, p.grow, u); const i = n * 3, j = n * 4; P[i] = p.x; P[i + 1] = p.y; P[i + 2] = p.z; V2[i] = p.vx; V2[i + 1] = p.vy; V2[i + 2] = p.vz; C[j] = p.c.r; C[j + 1] = p.c.g; C[j + 2] = p.c.b; C[j + 3] = a; D[i] = s; D[i + 1] = p.k; D[i + 2] = p.r; n++; }
    this.g.instanceCount = n; for (const a of [this.pos, this.vel, this.col, this.dat]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  }
}
const KIND = { soft: 0, streak: 1, shard: 2, smoke: 3, drop: 4, petal: 5 };
const POOL = {}, WARM = new THREE.Color('#fff'); // materiais reaproveitados: evita recompilar shader no meio da luta

const arcGeo = (() => { // meia-lua plana em XZ, u ao longo do arco, v da borda interna à externa
  const N = 40, pos = [], uv = [], idx = []; for (let i = 0; i <= N; i++) { const u = i / N, a = (u - .5) * Math.PI * 1.35, th = Math.sin(u * Math.PI) ** .7; for (const v of [0, 1]) { const r = v ? 1 : 1 - .42 * th - .01; pos.push(Math.sin(a) * r, 0, Math.cos(a) * r); uv.push(u, v); } if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
})();
const VS = `varying vec2 vU; varying vec3 vP; void main(){ vU=uv; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const mk = (fs, u, o = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: o.side ?? THREE.DoubleSide, uniforms: { uT: { value: 0 }, uK: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, ...u }, vertexShader: o.vs || VS, fragmentShader: `uniform float uT,uK; uniform vec3 uA,uB; varying vec2 vU; varying vec3 vP; ${NOISE} ${fs}`, blending: o.blend ?? THREE.NormalBlending });
const M = {
  arc: () => mk(`void main(){ float h=uK*1.7; float s=smoothstep(h,h-.12,vU.x)*smoothstep(h-1.05,h-.35,vU.x); float n=vnoise(vec3(vU.x*9.-uT*8.,vU.y*3.,uT)); float fr=vnoise(vec3(vU.x*5.-uT*5.,vU.y*15.,2.)); float a=s*smoothstep(0.,.22,vU.y+n*.35-.12)*mix(smoothstep(.32,.62,fr),1.,smoothstep(.55,.95,vU.y)); vec3 c=mix(uB*1.6,uA*2.6,smoothstep(.55,.95,vU.y)); c=mix(c,uA*3.2,smoothstep(.9,1.,vU.y)); a*=smoothstep(1.,.62,uK); if(a<.02)discard; gl_FragColor=vec4(c,a*(.35+.65*vU.y)); }`),
  arcD: () => mk(`void main(){ float h=uK*1.7; float s=smoothstep(h,h-.12,vU.x)*smoothstep(h-1.05,h-.35,vU.x); float n=vnoise(vec3(vU.x*9.-uT*8.,vU.y*3.,uT)); float fr=vnoise(vec3(vU.x*5.-uT*5.,vU.y*15.,2.)); float a=s*smoothstep(0.,.2,vU.y+n*.35-.12)*mix(smoothstep(.25,.5,fr),1.,smoothstep(.55,.95,vU.y)); vec3 c=mix(uA,uB*2.4,smoothstep(.86,.97,vU.y)+smoothstep(.12,.02,vU.y)*.6); a*=smoothstep(1.,.62,uK); if(a<.02)discard; gl_FragColor=vec4(c,a*.95); }`),
  ring: () => mk(`void main(){ float n=vnoise(vec3(vP.xy*4.,uT)); float a=smoothstep(0.,.5,vU.y)*smoothstep(1.,.86,vU.y)*(1.-uK)*(.6+n*.7); gl_FragColor=vec4(mix(uB,uA,smoothstep(.6,.95,vU.y))*2.,a); }`),
  dome: () => mk(`void main(){ float n=fbm(vP*3.+uT*1.5); float e=smoothstep(uK*1.05-.05,uK*1.05+.18,n+.18); vec3 c=mix(uB*1.5,uA*1.45,smoothstep(.45,.75,n)); gl_FragColor=vec4(c,e*(1.-uK*.6)*.9); }`, {}, { side: THREE.FrontSide }),
  beam: () => mk(`uniform float uO; varying float vF; void main(){ float x=1.-vF; float n=vnoise(vec3(vU.x*7.,vU.y*vP.y*.02-uT*9.+vU.y*14.,uT*2.)); float e=1.-uK; float a=smoothstep(1.02,.35,x+n*.3); vec3 c=mix(uB*1.6,uA*1.5,smoothstep(.7,.2,x+n*.35)); gl_FragColor=vec4(c,a*smoothstep(0.,.3,e)*uO); }`, { uO: { value: .92 } }, { side: THREE.FrontSide, vs: `varying vec2 vU; varying vec3 vP; varying float vF; void main(){ vU=uv; vP=position; vec4 v=modelViewMatrix*vec4(position,1.); vec3 n=normalize(transpose(inverse(mat3(modelViewMatrix)))*normal); vF=abs(dot(n,normalize(v.xyz))); gl_Position=projectionMatrix*v; }` }),
  crack: () => mk(`void main(){ vec2 p=vP.xy; float r=length(p); float a=atan(p.y,p.x); float w=0.; for(int i=0;i<9;i++){ float A=float(i)*.698+h31(vec3(float(i),3.,1.))*.5; float d=abs(sin((a-A)*.5+ (vnoise(vec3(r*5.,float(i)*7.,0.))-.5)*.35))*r*2.; w=max(w,smoothstep(.055*(1.-r),.0,d)*step(r,.55+.45*h31(vec3(float(i),9.,2.)))); } float hot=smoothstep(1.,.0,uK*2.2); vec3 c=mix(vec3(.02,.015,.02),uB*2.4,hot); float s=smoothstep(.42,.0,r)*.55; float al=max(w,s)*smoothstep(1.,.75,uK); if(al<.01)discard; gl_FragColor=vec4(mix(vec3(.03,.02,.03),c,w),al); }`),
  tornado: () => mk(`void main(){ float sw=vnoise(vec3(vU.x*6.283*2.,vU.y*5.-uT*2.,0.)+vec3(uT*0.)); float a=fract(vU.x*3.+vU.y*1.8-uT*2.6); float b=smoothstep(.0,.08,a)*smoothstep(.62,.1,a); float al=b*(.5+sw*.6)*smoothstep(0.,.12,vU.y)*smoothstep(1.,.7,vU.y); vec3 c=mix(uA,uB*2.2,smoothstep(.16,.03,a)); gl_FragColor=vec4(c,al*smoothstep(0.,.15,uK)*smoothstep(1.,.85,uK)); }`),
  sigil: () => mk(`void main(){ vec2 p=vP.xy; float r=length(p),a=atan(p.y,p.x); float l=smoothstep(.02,.0,abs(r-.95))+smoothstep(.012,.0,abs(r-.8))+smoothstep(.012,.0,abs(r-.4)); float t=abs(fract((a+uT*.5)/6.283*8.)-.5)*2.; l+=smoothstep(.05,.0,abs(r-.42-t*.36)); float t2=abs(fract((a-uT*.9)/6.283*24.)-.5); l+=step(t2,.16)*step(.83,r)*step(r,.91)*.8; gl_FragColor=vec4(mix(uB,uA,.4)*2.2,clamp(l,0.,1.)*smoothstep(0.,.12,uK)*smoothstep(1.,.8,uK)); }`),
};
const discG = new THREE.PlaneGeometry(2, 2), ringG = (() => { const g = new THREE.RingGeometry(.55, 1, 56, 1), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0, (Math.hypot(p.getX(i), p.getY(i)) - .55) / .45); return g; })();
const sphG = new THREE.IcosahedronGeometry(1, 4), planeG = new THREE.PlaneGeometry(1, 1), coneG = new THREE.CylinderGeometry(1, .28, 1, 28, 8, true), boltG = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true);
export const iceG = (() => { const g = new THREE.ConeGeometry(.5, 1, 5, 1).toNonIndexed(); g.translate(0, .5, 0); g.computeVertexNormals(); return g; })();
const rockG = (() => { const g = new THREE.IcosahedronGeometry(1, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .25 * Math.sin(p.getX(i) * 9 + p.getY(i) * 5); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .8, p.getZ(i) * k); } g.computeVertexNormals(); return g; })();

export class FX {
  constructor(scene) { this.scene = scene; this.add = new Particles(scene, true); this.nor = new Particles(scene, false); this.items = []; this.debris = []; this.time = 0; this.density = 1; this.waves = []; this.floor = null; }
  floorHit(at, r, f, c, k) { if (this.floor && at.y < .6) this.floor(at, at, r, f, c instanceof THREE.Color ? c : WARM.set(c), k); }
  // onda de choque que distorce a imagem
  wave(at, r = 5, str = 1, life = .5) { this.waves.push({ p: at.clone(), r, str, t: 0, life }); if (this.waves.length > 4) this.waves.shift(); }
  // respingo de mana líquida
  splash(at, f, n = 14, pw = 7, dir, up = 3) { const c = f.dark ? f.edge : f.edge; this.p({ at, n, nor: f.dark, k: 'drop', c, hdr: f.dark ? .9 : 1.5, sp: pw, up, dir, spread: .75, g: 17, s: .17, life: .85, drag: .6, grow: .45, bounce: 1, r: .12 }); if (f.dark) this.p({ at, n: n * .6 | 0, nor: 1, k: 'drop', c: f.core, sp: pw * .9, up, dir, spread: .8, g: 17, s: .24, life: .8, drag: .6, grow: .4, bounce: 1, r: .12 }); else this.p({ at, n: n * .4 | 0, k: 'drop', c: f.core, hdr: 1.6, sp: pw * 1.1, up, dir, spread: .6, g: 17, s: .11, life: .7, drag: .6, grow: .4, bounce: 1, r: .1 }); }
  p(o) {
    const n = Math.max(1, Math.round((o.n || 1) * this.density)), c = o.c instanceof THREE.Color ? o.c : new THREE.Color(o.c || '#fff'), cc = c.clone().multiplyScalar(o.hdr ?? 1);
    for (let i = 0; i < n; i++) {
      const sp = rand(o.sp0 ?? (o.sp || 0) * .3, o.sp || 0), a = rand(TAU), e = Math.asin(rand(-1, 1)) * (o.flat ?? 1); let vx = Math.cos(a) * Math.cos(e) * sp, vy = Math.sin(e) * sp, vz = Math.sin(a) * Math.cos(e) * sp;
      if (o.dir) { vx = vx * (o.spread ?? .4) + o.dir.x * sp; vy = vy * (o.spread ?? .4) + o.dir.y * sp; vz = vz * (o.spread ?? .4) + o.dir.z * sp; }
      const r = o.r || 0, ra = rand(TAU), rr = Math.sqrt(Math.random()) * r;
      (o.nor ? this.nor : this.add).add({ x: o.at.x + (o.shell ? Math.cos(ra) * r : Math.cos(ra) * rr), y: o.at.y + rand(-1, 1) * (o.ry ?? r), z: o.at.z + (o.shell ? Math.sin(ra) * r : Math.sin(ra) * rr), vx, vy: vy + (o.up || 0), vz, g: o.g || 0, drag: o.drag ?? 2, t: -(o.delay ? rand(o.delay) : 0), life: (o.life || .5) * rand(.7, 1.25), s: (o.s || .2) * rand(.6, 1.3), grow: o.grow ?? .2, a: o.a ?? 1, c: cc, k: KIND[o.k || 'soft'], r: rand(TAU), vr: rand(-4, 4) * (o.vr ?? 1), seek: o.seek, bounce: o.bounce, wind: o.wind, rest: o.rest });
    }
  }
  item(mesh, life, upd, end) { mesh.renderOrder = mesh.renderOrder || 6; this.scene.add(mesh); const it = { mesh, life, t: 0, upd, end }; this.items.push(it); upd?.(0, 0, it); return it; }
  mesh(kind, geo, f, life, upd) { const m = (POOL[kind] = POOL[kind] || []).pop() || M[kind](); if (m.uniforms.uO) m.uniforms.uO.value = .92; m.uniforms.uA.value.set(f.core); m.uniforms.uB.value.set(f.edge); const o = new THREE.Mesh(geo, m); o.frustumCulled = false; return this.item(o, life, (k, dt, it) => { m.uniforms.uK.value = k; m.uniforms.uT.value = this.time; upd?.(o, k, dt, it); }, () => { POOL[kind].push(m); }); }
  // corte em meia-lua. yaw: direção; tilt: inclinação; dir: sentido
  slash(at, yaw, f, o = {}) {
    const r = o.r || 1.7; return this.mesh(f.dark ? 'arcD' : 'arc', arcGeo, f, o.life || .24, (m, k) => { m.position.copy(at); m.rotation.set(0, 0, 0); m.rotation.order = 'YXZ'; m.rotation.y = yaw + (o.yo || 0) + (o.dir || 1) * k * .5; m.rotation.x = o.pitch || 0; m.rotation.z = o.tilt || 0; const s = r * (.9 + .22 * k); m.scale.set(s * (o.dir === -1 ? 1 : -1), s, s); });
  }
  ring(at, f, o = {}) { if (!o.rx) this.floorHit(at, (o.r || 3) * .22, -.09 * Math.min(3, o.r || 3), f.edge, .10 * Math.min(4, o.r || 3)); return this.mesh('ring', ringG, f, o.life || .45, (m, k) => { m.position.copy(at); m.rotation.set(-Math.PI / 2 + (o.rx || 0), o.ry || 0, 0); m.scale.setScalar(lerp(o.r0 || .2, o.r || 3, outCubic(k))); }); }
  ringFacing(at, dir, f, o = {}) { const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir); return this.mesh('ring', ringG, f, o.life || .35, (m, k) => { m.position.copy(at); m.quaternion.copy(q); m.scale.setScalar(lerp(.1, o.r || 1.4, outCubic(k))); }); }
  dome(at, f, r, life = .5) { this.wave(at, r * 1.9, 1, .55); this.floorHit(at.clone().setY(Math.min(at.y, .5)), r * .4, -.6, f.edge, .6); return this.mesh('dome', sphG, f, life, (m, k) => { m.position.copy(at); m.rotation.y = k * 2; m.scale.setScalar(r * (.35 + .65 * outCubic(k))); }); }
  crack(at, f, r, life = 5) { this.floorHit(at, r * .3, -.35, f.edge, .8); return this.mesh('crack', discG, f, life, (m, k, dt, it) => { m.position.set(at.x, at.y + .035, at.z); m.rotation.set(-Math.PI / 2, 0, at.x * 9); m.scale.setScalar(r * Math.min(1, .3 + it.t * 14)); }); }
  sigil(at, f, r, life = 1, spin) { return this.mesh('sigil', discG, f, life, (m, k, dt, it) => { m.position.set(at.x, at.y + .05, at.z); m.rotation.set(-Math.PI / 2, 0, 0); m.scale.setScalar(r * Math.min(1, .4 + it.t * 5)); }); }
  pillar(at, f, r, h, life = .8) { return this.mesh('beam', boltG, f, life, (m, k) => { m.position.set(at.x, at.y + h / 2, at.z); const w = k < .15 ? k / .15 : 1 - smooth((k - .15) / .85) * .9; m.scale.set(r * w, h, r * w); m.material.uniforms.uK.value = k * .8; m.material.uniforms.uO.value = .55; }); }
  tornado(f, life, follow) { return this.mesh('tornado', coneG, f, life, (m, k) => { follow(m, k); }); }
  beamLine(f, r, life, ends) { // cilindro entre dois pontos
    const q = new THREE.Quaternion(), up = V(0, 1, 0), d = V(); return this.mesh('beam', boltG, f, life, (m, k, dt, it) => { const [a, b, w] = ends(k, it); d.copy(b).sub(a); const l = d.length() || .01; m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(up, d.divideScalar(l)); m.scale.set(r * w, l, r * w); m.material.uniforms.uK.value = 0; });
  }
  line(a, b, f, w, life) { // risco de corte
    const o = this.mesh(f.dark ? 'arcD' : 'arc', planeG, f, life, (m, k) => { const s = 1 - k; m.scale.set(a.distanceTo(b), w * s, 1); }); const m = o.mesh; o.end(); const LP = POOL.line = POOL.line || []; m.material = LP.pop() || new THREE.MeshBasicMaterial({ side: 2, transparent: true, depthTest: false }); m.material.color.copy(new THREE.Color(f.edge).lerp(new THREE.Color('#fff'), .4).multiplyScalar(2.2)); const lm = m.material; o.end = () => { LP.push(lm); };
    m.position.copy(a).lerp(b, .5); o.upd = (k) => { m.scale.set(a.distanceTo(b), w * (1 - k) * (k < .1 ? k * 10 : 1) + .001, 1); }; const x = b.clone().sub(a).normalize(); o.x = x; m.onBeforeRender = (r, s, cam) => { const z = cam.position.clone().sub(m.position); z.addScaledVector(x, -z.dot(x)).normalize(); m.matrixWorld.makeBasis(x.clone().multiplyScalar(m.scale.x), z.clone().cross(x).multiplyScalar(m.scale.y), z).setPosition(m.position); m.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, m.matrixWorld); }; return o;
  }
  spike(at, mat, o = {}) { // estaca que brota e se desfaz
    const m = new THREE.Mesh(iceG, mat), h = o.h || 1.6, w = o.w || .7, rx = rand(-.3, .3) + (o.lx || 0), rz = rand(-.3, .3) + (o.lz || 0), ry = rand(TAU); m.castShadow = true; m.renderOrder = 1;
    return this.item(m, o.life || 1.4, (k) => { const u = k < .08 ? outCubic(k / .08) : k > .8 ? 1 - smooth((k - .8) / .2) : 1; m.position.set(at.x, at.y - .1, at.z); m.rotation.set(rx, ry, rz); m.scale.set(w * u + .001, h * u + .001, w * u + .001); });
  }
  chunk(at, mat, o) { if (this.debris.length > 170) { const d = this.debris.shift(); this.scene.remove(d.m); } const m = new THREE.Mesh(rockG, mat); m.castShadow = true; const s = o.s; m.scale.set(s * rand(.7, 1.3), s * rand(.7, 1.3), s * rand(.7, 1.3)); m.position.copy(at); m.rotation.set(rand(6), rand(6), 0); this.scene.add(m); this.debris.push({ m, v: o.v.clone(), w: V(rand(-9, 9), rand(-9, 9), rand(-9, 9)), t: 0, life: rand(2.2, 4), s }); }
  hit(at, dir, f, heavy, vf) {
    const c = f.dark ? f.edge : f.core; this.p({ at, n: heavy ? 26 : 12, k: 'streak', c, hdr: 2.6, sp: heavy ? 19 : 12, dir, spread: .8, s: heavy ? .3 : .2, life: .32, drag: 4 }); this.p({ at, n: heavy ? 12 : 5, c: f.edge, hdr: 1.6, sp: 5, s: .35, life: .3 });
    this.splash(at, vf || f, heavy ? 18 : 8, heavy ? 9 : 6, dir, 2.5); if (heavy) this.wave(at, 2.6, .8, .35); if (f.dark) this.p({ at, n: 8, nor: 1, k: 'shard', c: f.core, sp: 8, s: .22, life: .45 }); this.ringFacing(at, dir, f, { r: heavy ? 2 : 1.05, life: heavy ? .34 : .22 });
  }
  update(dt) {
    this.time += dt; this.add.movers = this.nor.movers = this.movers; this.add.update(dt); this.nor.update(dt); for (const w of this.waves) w.t += dt; this.waves = this.waves.filter((w) => w.t < w.life);
    for (let i = this.items.length - 1; i >= 0; i--) { const it = this.items[i]; it.t += dt; if (it.t >= it.life || it.dead) { this.scene.remove(it.mesh); it.end?.(); this.items.splice(i, 1); continue; } it.upd?.(it.t / it.life, dt, it); }
    for (let i = this.debris.length - 1; i >= 0; i--) { const d = this.debris[i], m = d.m; d.t += dt; if (d.t > d.life) { this.scene.remove(m); this.debris.splice(i, 1); continue; } d.v.y -= 22 * dt; m.position.addScaledVector(d.v, dt); m.rotation.x += d.w.x * dt; m.rotation.y += d.w.y * dt; const fl = d.s * .5; if (m.position.y < fl) { m.position.y = fl; d.v.y = Math.abs(d.v.y) > 2 ? -d.v.y * .35 : 0; d.v.x *= .7; d.v.z *= .7; d.w.multiplyScalar(.6); } if (d.life - d.t < .6) m.scale.multiplyScalar(Math.exp(-6 * dt)); }
  }
  clear() { for (const i of this.items) { this.scene.remove(i.mesh); i.end?.(); } for (const d of this.debris) this.scene.remove(d.m); this.items = []; this.debris = []; this.waves = []; this.add.live = []; this.nor.live = []; }
}

/* fitas de mana presas ao corpo */
const RIB = {
  vhezkar: [{ b: 'neck', o: [.03, -.02, -.06], n: 11, l: .115, w: .075 }, { b: 'neck', o: [-.03, -.02, -.06], n: 9, l: .11, w: .06 }],
  ilzhae: [{ b: 'head', o: [.035, .14, -.09], n: 9, l: .095, w: .06 }, { b: 'head', o: [-.035, .14, -.09], n: 9, l: .095, w: .06 }, { b: 'head', o: [0, .17, -.09], n: 7, l: .09, w: .05 }],
  bhorgram: [{ b: 'hips', o: [0, .03, .13], n: 6, l: .1, w: .13 }, { b: 'hips', o: [0, .03, -.13], n: 7, l: .1, w: .15 }],
  syvhael: [{ b: 'hips', o: [.1, .04, -.05], n: 9, l: .1, w: .1 }, { b: 'hips', o: [-.1, .04, -.05], n: 9, l: .1, w: .1 }, { b: 'hips', o: [0, .04, -.1], n: 10, l: .1, w: .1 }],
};
export class Ribbons {
  constructor(scene, body) {
    this.body = body; this.scene = scene; this.r = RIB[body.ch.id].map((d) => {
      const n = d.n, g = new THREE.BufferGeometry(), idx = [], uv = []; for (let i = 0; i < n; i++) { uv.push(0, i / (n - 1), 1, i / (n - 1)); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const L = body.ch.look, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: 2, transparent: true, uniforms: { uA: { value: new THREE.Color(L.base) }, uB: { value: new THREE.Color(L.rim) }, uT: { value: 0 }, uAl: { value: 1 } }, vertexShader: VS, fragmentShader: `uniform vec3 uA,uB; uniform float uT,uAl; varying vec2 vU; varying vec3 vP; ${NOISE} void main(){ float n=vnoise(vec3(vU.x*3.,vU.y*7.-uT*1.6,uT*.3)); float e=abs(vU.x*2.-1.); float a=smoothstep(1.02,.7,vU.y+n*.35)*uAl; if(a<.05)discard; vec3 c=mix(uA,uB*1.1,smoothstep(.72,.86,e)+smoothstep(.5,1.,vU.y)*.35+smoothstep(.62,.7,n)*.3); gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n }` }));
      m.frustumCulled = false; m.renderOrder = 3; scene.add(m); return { d, m, g, p: Array.from({ length: n }, () => V()), q: Array.from({ length: n }, () => V()), init: false };
    });
    this.t = Math.random() * 9;
  }
  update(dt, floor = 0) {
    this.t += dt; const H = this.body.ch.body.h, a = V(), side = V(), t = V(), fw = V(); dt = Math.min(dt, .033);
    fw.set(0, 0, -1).applyQuaternion(this.body.root.quaternion);
    for (const r of this.r) {
      const b = this.body.b[r.d.b]; a.set(...r.d.o).applyMatrix4(b.matrixWorld); const L = r.d.l * H;
      if (!r.init || r.p[0].distanceTo(a) > 3) { r.p.forEach((p, i) => { p.copy(a).addScaledVector(fw, i * L * .7); p.y -= i * L * .6; r.q[i].copy(p); }); r.init = true; }
      const w = this.t + r.d.o[0] * 30; r.p[0].copy(a);
      for (let i = 1; i < r.p.length; i++) { const p = r.p[i], q = r.q[i], vx = (p.x - q.x) * .93, vy = (p.y - q.y) * .93, vz = (p.z - q.z) * .93; q.copy(p); const k = dt * dt * 60 * (r.d.b === 'hips' ? .25 : .5); p.x += vx + (fw.x * .5 + Math.sin(w * 3 + i * .8) * .35) * k; p.y += vy - (r.d.b === 'head' ? .05 : .16) * dt * dt * 60 + Math.sin(w * 2.3 + i) * .1 * k; p.z += vz + (fw.z * .5 + Math.cos(w * 2.7 + i * .7) * .35) * k; if (p.y < floor + .04) p.y = floor + .04; }
      for (let it = 0; it < 3; it++) for (let i = 1; i < r.p.length; i++) { t.copy(r.p[i]).sub(r.p[i - 1]); const d = t.length() || 1e-4, e = (d - L) / d; if (i === 1) r.p[1].addScaledVector(t, -e); else { r.p[i].addScaledVector(t, -e * .6); r.p[i - 1].addScaledVector(t, e * .4); } }
      r.p[0].copy(a); const A = r.g.attributes.position.array, n = r.p.length; side.set(1, 0, 0).applyQuaternion(this.body.root.quaternion);
      for (let i = 0; i < n; i++) { const u = i / (n - 1), w2 = r.d.w * H * .5 * (1 + .5 * Math.sin(u * 3)) * (1 - u * .75), p = r.p[i], tw = Math.sin(w * 1.7 + i * .5) * .5, x = side.x * w2, y = tw * w2, z = side.z * w2; A[i * 6] = p.x - x; A[i * 6 + 1] = p.y - y; A[i * 6 + 2] = p.z - z; A[i * 6 + 3] = p.x + x; A[i * 6 + 4] = p.y + y; A[i * 6 + 5] = p.z + z; }
      r.g.attributes.position.needsUpdate = true; r.m.material.uniforms.uT.value = this.t;
    }
  }
  alpha(v) { for (const r of this.r) { r.m.material.uniforms.uAl.value = v; r.m.visible = v > .02; } }
  dispose() { for (const r of this.r) { this.scene.remove(r.m); r.g.dispose(); r.m.material.dispose(); } }
}

/* rastro da arma */
export class Trail {
  constructor(scene, f, K = 11, sub = 5) {
    const N = (K - 1) * sub + 1; this.K = K; this.sub = sub; this.N = N; this.pts = []; this.f = f; this.on = 0; this.scene = scene; const uv = [], idx = []; for (let i = 0; i < N; i++) { uv.push(0, i / (N - 1), 1, i / (N - 1)); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: 2, transparent: true, depthWrite: false, uniforms: { uA: { value: new THREE.Color(f.core) }, uB: { value: new THREE.Color(f.edge) }, uO: { value: 0 }, uD: { value: f.dark ? 1 : 0 } }, vertexShader: VS, fragmentShader: `uniform vec3 uA,uB; uniform float uO,uD; varying vec2 vU; varying vec3 vP; void main(){ float a=(1.-vU.y)*(.2+.8*vU.x)*uO; vec3 c=mix(mix(uB*1.5,uA*2.4,vU.x),mix(uA,uB*2.,smoothstep(.8,1.,vU.x)),uD); gl_FragColor=vec4(c,a*.55);}` })); this.m.frustumCulled = false; this.m.renderOrder = 7; scene.add(this.m);
  }
  update(obj, tip, base, on, dt) {
    this.on = lerp(this.on, on ? 1 : 0, 1 - Math.exp(-(on ? 40 : 14) * dt)); this.m.visible = this.on > .03; const a = base.clone().applyMatrix4(obj.matrixWorld), b = tip.clone().applyMatrix4(obj.matrixWorld);
    if (!this.pts.length || this.pts[0][1].distanceTo(b) > 4) this.pts = Array.from({ length: this.K }, () => [a, b]); else { this.pts.unshift([a, b]); this.pts.length = this.K; }
    if (!this.m.visible) return; const A = this.g.attributes.position.array; const P = this.pts, K = this.K, S = this.sub, cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); // spline: arco redondo mesmo em giro rápido
    for (let i = 0; i < this.N; i++) { const k = Math.min(K - 2, i / S | 0), t = i / S - k, g = (j) => P[Math.max(0, Math.min(K - 1, j))]; for (const e of [0, 1]) { const p0 = g(k - 1)[e], p1 = g(k)[e], p2 = g(k + 1)[e], p3 = g(k + 2)[e], o = i * 6 + e * 3; A[o] = cr(p0.x, p1.x, p2.x, p3.x, t); A[o + 1] = cr(p0.y, p1.y, p2.y, p3.y, t); A[o + 2] = cr(p0.z, p1.z, p2.z, p3.z, t); } } this.g.attributes.position.needsUpdate = true; this.m.material.uniforms.uO.value = this.on;
  }
  dispose() { this.scene.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
}
