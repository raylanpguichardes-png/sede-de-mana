// Chão que reage: ondas e mana líquida simuladas na GPU, mais poças com reflexo.
import * as THREE from 'three';
import { V, clamp } from './util.js';
const K = 8, SIZE = 60, VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const HEAD = `uniform sampler2D t,t2; uniform vec2 px; uniform float dt,uT; uniform int n; uniform vec4 uP[${K}],uQ[${K}]; uniform float uS[${K}]; varying vec2 v;
float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; float h=clamp(dot(p-a,d)/(dot(d,d)+1e-5),0.,1.); return length(p-a-d*h); }`;
export class ManaFloor {
  constructor(res = 512) {
    this.q = []; const RT = () => new THREE.WebGLRenderTarget(res, res, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }); this.w = [RT(), RT()]; this.d = [RT(), RT()]; this.acc = 0; this.fresh = true;
    const U = () => ({ t: { value: null }, t2: { value: null }, px: { value: new THREE.Vector2(1 / res, 1 / res) }, dt: { value: 1 / 60 }, uT: { value: 0 }, n: { value: 0 }, uP: { value: Array.from({ length: K }, () => new THREE.Vector4()) }, uQ: { value: Array.from({ length: K }, () => new THREE.Vector4()) }, uS: { value: new Float32Array(K) } }), M = (fs) => new THREE.ShaderMaterial({ uniforms: U(), vertexShader: VS, fragmentShader: HEAD + fs, depthTest: false, depthWrite: false });
    this.mw = M(`void main(){ vec2 s=texture2D(t,v).xy; float a=(texture2D(t,v+vec2(px.x,0.)).x+texture2D(t,v-vec2(px.x,0.)).x+texture2D(t,v+vec2(0.,px.y)).x+texture2D(t,v-vec2(0.,px.y)).x)*.25; s.y+=(a-s.x)*1.55; s.y*=.982; s.x+=s.y; s.x*=.9965; vec2 p=(v-.5)*${SIZE}.; for(int i=0;i<${K};i++){ if(i>=n)break; float r=uS[i]; float d=seg(p,uP[i].xy,uP[i].zw); s.x+=uQ[i].w*exp(-d*d/(r*r)); } gl_FragColor=vec4(clamp(s,-2.,2.),0.,1.); }`);
    this.md = M(`float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);} float no(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ vec2 p=(v-.5)*${SIZE}.; float e=.35; vec2 q=p*.55+uT*.12; vec2 cu=vec2(no(q+vec2(0.,e))-no(q-vec2(0.,e)),-(no(q+vec2(e,0.))-no(q-vec2(e,0.))))/e*1.15; vec2 gr=vec2(texture2D(t2,v+vec2(px.x,0.)).x-texture2D(t2,v-vec2(px.x,0.)).x,texture2D(t2,v+vec2(0.,px.y)).x-texture2D(t2,v-vec2(0.,px.y)).x);
 vec2 o=v-(cu*.55-gr*7.)*dt/${SIZE}.; vec3 c=texture2D(t,o).rgb*.86+(texture2D(t,o+vec2(px.x,0.)).rgb+texture2D(t,o-vec2(px.x,0.)).rgb+texture2D(t,o+vec2(0.,px.y)).rgb+texture2D(t,o-vec2(0.,px.y)).rgb)*.035; c*=exp(-dt*.95); c=max(c-.0006,0.);
 for(int i=0;i<${K};i++){ if(i>=n)break; float r=uS[i]*1.15; float d=seg(p,uP[i].xy,uP[i].zw); c+=uQ[i].rgb*exp(-d*d/(r*r)); } gl_FragColor=vec4(min(c,vec3(3.)),1.); }`);
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mw); this.mesh.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.mesh); this.cam = new THREE.Camera(); this.u = { tWave: { value: null }, tDye: { value: null }, tRefl: { value: null }, tWet: { value: null }, tDet: { value: null }, tDeN: { value: null }, uRM: { value: new THREE.Matrix4() }, uRefl: { value: 0 }, uFT: { value: 0 } };
  }
  // empurra a água e pinta com mana. a,b: trecho percorrido; f: força; c: cor
  splat(a, b, r, f, c, k = 1) { if (this.q.length < 40) this.q.push([a.x, a.z, b.x, b.z, r, f, c.r * k, c.g * k, c.b * k]); }
  run(r, dt, time) {
    if (this.fresh) { this.fresh = false; r.setClearColor('#000', 1); for (const x of [...this.w, ...this.d]) { r.setRenderTarget(x); r.clear(); } } this.acc = Math.min(this.acc + dt, 2.2 / 60); const steps = Math.floor(this.acc * 60 + 1e-4); this.u.uFT.value = time;
    for (let s = 0; s < steps; s++) { this.acc -= 1 / 60; const q = this.q.splice(0, K); for (const [m, rt, o] of [[this.mw, this.w, null], [this.md, this.d, 1]]) { const u = m.uniforms; u.t.value = rt[0].texture; u.t2.value = this.w[0].texture; u.uT.value = time; u.n.value = q.length; q.forEach((x, i) => { u.uP.value[i].set(x[0], x[1], x[2], x[3]); u.uS.value[i] = x[4]; u.uQ.value[i].set(x[6], x[7], x[8], x[5]); }); this.mesh.material = m; r.setRenderTarget(rt[1]); r.render(this.sc, this.cam); rt.reverse(); } }
    this.u.tWave.value = this.w[0].texture; this.u.tDye.value = this.d[0].texture;
  }
  patch(m) {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tWave,tDye,tRefl,tWet,tDet,tDeN; uniform mat4 uRM; uniform float uRefl,uFT; varying vec3 vWp;')
        .replace('#include <map_fragment>', `#include <map_fragment>
 vec2 suv=vWp.xz/${SIZE}.+.5; vec4 wm=texture2D(tWet,vMapUv); float wet=wm.r, groove=wm.g; vec2 sp=vec2(1./512.,0.);
 vec2 gr=vec2(texture2D(tWave,suv+sp.xy).x-texture2D(tWave,suv-sp.xy).x,texture2D(tWave,suv+sp.yx).x-texture2D(tWave,suv-sp.yx).x);
 vec2 rip=gr+wet*.012*vec2(sin(vWp.x*3.1+uFT*1.3+sin(vWp.z*2.3)),cos(vWp.z*3.7-uFT*1.1+sin(vWp.x*1.9))); vec3 dt1=texture2D(tDet,vWp.xz*.62).rgb,dt2=texture2D(tDet,vWp.zx*.17+.3).rgb; diffuseColor.rgb*=mix(vec3(1.),dt1*1.75,.75)*(.62+dt2*.62); diffuseColor.rgb*=mix(vec3(1.),vec3(.34,.40,.44),wet);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,uRefl>.5?.07:.26,wet);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n vec3 upV=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); vec3 dn=texture2D(tDeN,vWp.xz*.62).xyz*2.-1.; normal=normalize(normal+(viewMatrix*vec4(dn.x,0.,-dn.y,0.)).xyz*.55); normal=normalize(mix(normal,upV,wet*.93)); normal=normalize(normal-(viewMatrix*vec4(rip.x,0.,rip.y,0.)).xyz*mix(.9,4.2,wet));')
        .replace('#include <opaque_fragment>', `vec3 Vv=normalize(vViewPosition); float fr=pow(1.-clamp(dot(normal,Vv),0.,1.),3.);
 if(uRefl>.5){ vec4 rc=uRM*vec4(vWp,1.); vec2 ruv=rc.xy/rc.w; vec2 off=rip*.55; vec3 R=vec3(0.); float bl=mix(.0045,.0012,wet); R+=texture2D(tRefl,ruv+off+vec2(bl,0.)).rgb+texture2D(tRefl,ruv+off-vec2(bl,0.)).rgb+texture2D(tRefl,ruv+off+vec2(0.,bl*2.)).rgb+texture2D(tRefl,ruv+off-vec2(0.,bl*2.)).rgb; outgoingLight=mix(outgoingLight,R*.25,clamp(wet*(.30+.62*fr)+(1.-wet)*(.03+.26*fr)*(1.-groove),0.,.92)); }
 vec3 dy=texture2D(tDye,suv).rgb; float dl=max(dy.r,max(dy.g,dy.b)); outgoingLight+=dy*(groove*1.7+wet*.8+.20+.35*smoothstep(.25,.9,dl)); outgoingLight+=dy*smoothstep(.02,.10,length(gr))*.8;
#include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'manafloor'; return m;
  }
  dispose() { for (const x of [...this.w, ...this.d]) x.dispose(); this.mw.dispose(); this.md.dispose(); }
}
