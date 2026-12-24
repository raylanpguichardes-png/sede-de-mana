// Materiais dos corpos de mana: fluxo interno, contorno e aura.
import * as THREE from 'three';
import { V, NOISE } from './util.js';

// aFl = (distância do núcleo, corte x, corte z). O fluxo nasce no peito e corre até as pontas.
const FLOWV = /* glsl */`
uniform float uFt,uEn,uDrag,uTime; uniform vec3 uVel;
vec3 flowWorld(vec3 w,vec3 n,float s,float amt){
 float t=uFt; float a=sin(s*11.-t*5.+w.y*4.)*.5+sin(s*19.-t*8.3+w.x*7.)*.3+sin(w.z*13.+t*4.)*.2;
 w+=n*a*(.0040+.006*uEn)*amt*smoothstep(-.1,.35,s);
 float L=length(uVel); if(L>.05){ float back=smoothstep(.35,-.9,dot(n,uVel/L)); float k=.6+.35*sin(w.y*9.+s*7.-t*7.)+.3*sin(w.y*23.-t*13.); w-=uVel*uDrag*amt*back*max(0.,k); }
 return w; }
`;
const VERT = (body, pre = '') => `${pre}
#include <common>
#include <skinning_pars_vertex>
attribute vec3 aFl,aMk; uniform float uBeast; ${FLOWV}
varying vec3 vN,vW,vB,vF,vK;
void main(){
#include <skinbase_vertex>
vec3 objectNormal=normal;
#include <skinnormal_vertex>
vec3 transformed=position; vB=transformed; vF=aFl; vK=aMk;
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.); vec3 N=normalize(mat3(modelMatrix)*objectNormal); vN=N;
${body} }`;
const flowU = () => ({ uFt: { value: 0 }, uEn: { value: 0 }, uDrag: { value: .012 }, uVel: { value: V() }, uTime: { value: 0 }, uBeast: { value: 0 } });
const C = (h) => ({ value: new THREE.Color(h) });

export function manaMaterial(look, extra = {}) {
  const magma = look.style === 'magma', M = extra.model;
  return new THREE.ShaderMaterial({
    defines: { ...(magma ? { MAGMA: 1 } : {}), ...(extra.rigid ? { RIGID: 1 } : {}), ...(M ? { MODEL: 1 } : {}) },
    uniforms: { ...flowU(), ...(M ? { uMap: { value: M.map }, uNor: { value: M.nor }, uLv: { value: new THREE.Vector2(...(M.lv || [0, 1])) }, uLv2: { value: new THREE.Vector2(...(M.al || [1, .3])) } } : {}), uBase: C(look.base), uDeep: C(look.deep), uRim: C(look.rim), uVein: C(look.vein), uHot: C(look.hot || look.rim), uClaw: C(look.claw || '#ffffff'), uGlow: { value: look.glow || 1 }, uDark: { value: look.dark ? 1 : 0 }, uHit: { value: 0 }, uIce: { value: 0 }, uBurn: { value: 0 }, uAlpha: { value: 1 }, uDissolve: { value: 0 }, uMelt: { value: 0 }, uSun: { value: V(.5, .8, .35).normalize() } },
    vertexShader: VERT('w.xyz=flowWorld(w.xyz,N,aFl.x,1.-aMk.x*.8); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;\n#ifdef MODEL\n vU=uv;\n#endif\n', '#ifdef MODEL\nvarying vec2 vU;\n#endif'),
    fragmentShader: `#ifdef MODEL
uniform sampler2D uMap,uNor; uniform vec2 uLv,uLv2; varying vec2 vU;
#endif
uniform vec3 uBase,uDeep,uRim,uVein,uHot,uSun,uClaw; uniform float uGlow,uTime,uFt,uEn,uHit,uIce,uBurn,uAlpha,uDissolve,uBeast,uDark,uMelt; varying vec3 vN,vW,vB,vF,vK;
${NOISE}
float ridg(vec3 p){ float n=1.-abs(vnoise(p)*2.-1.); return n*n; }
// feixe de fibras em hélice ao redor do membro: x = perfil 0..1 dentro da fibra, y = borda, z = id
vec3 fib(float th,float s,float n,float tw,float wob){ float f=th*n+s*tw+wob; float p=fract(f); return vec3(p,min(p,1.-p),floor(f)); }
#ifdef MAGMA
vec2 h2(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
vec3 plates(vec2 x,float per){ vec2 n=floor(x),f=fract(x); vec2 mg,mr; float md=8.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(float(i),float(j)); vec2 c=n+g; c.x=mod(c.x,per); vec2 o=h2(c)*.8+.1; vec2 r=g+o-f; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=c; } } float me=8.; for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){ vec2 g=vec2(float(i),float(j)); vec2 c=n+g; c.x=mod(c.x,per); vec2 o=h2(c)*.8+.1; vec2 r=g+o-f; if(dot(mr-r,mr-r)>.00001)me=min(me,dot(.5*(mr+r),normalize(r-mr))); } return vec3(me,h2(mg)); }
#endif
void main(){
 vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(!gl_FrontFacing)N=-N; vec3 N0=N; float t=uFt,s=vF.x; float pulse,line=0.,p1=.5,hot=0.; vec3 c;
 float dn=vnoise(vB*22.+uTime*.2); if(dn<uDissolve*1.05)discard;
#ifdef MODEL
 float melt=uMelt*smoothstep(.45,1.2,s)*(1.-vK.x); if(melt>.01&&vnoise(vec3(vB.xy*8.,vB.z*8.-t*2.))<melt*.72)discard;
 vec3 tx=texture2D(uMap,vU).rgb,nm=texture2D(uNor,vU).xyz*2.-1.; { vec3 q0=dFdx(vW),q1=dFdy(vW); vec2 a=dFdx(vU),b=dFdy(vU); vec3 q1p=cross(q1,N),q0p=cross(N,q0),T=q1p*a.x+q0p*b.x,B=q1p*a.y+q0p*b.y; float dt=max(dot(T,T),dot(B,B)); float sc=dt==0.?0.:inversesqrt(dt); N=normalize(T*(nm.x*sc)+B*(nm.y*sc)+N*nm.z); }
 float nv=clamp(dot(N,V),0.,1.),d=dot(N,uSun),mask=smoothstep(.5,.95,vK.x);

#ifdef MAGMA
 float heat=clamp((tx.g-tx.b*1.15)*5.5,0.,1.),vein=smoothstep(.22,.75,tx.r)*(1.-smoothstep(.035,.14,tx.b));
#else
 float lum=dot(sqrt(tx),vec3(.3,.59,.11)),heat=0.,vein=smoothstep(uLv.x,uLv.y,lum)*(1.-.7*mask);
#endif
 float run=pow(.5+.5*sin(s*7.-t*3.2+vnoise(vB*5.)*2.5),3.),fl=.55+.75*vnoise(vB*7.+vec3(0.,-t*1.3,0.));
 float lit=.23+.72*smoothstep(-.3,.9,d)+.10*N.y;
#ifndef MAGMA
 lit+=(.10+.10*min(uEn,1.6))*(1.-uDark*.7);
#endif
 
#ifdef MAGMA
 vec3 al=tx*(1.-.55*smoothstep(.25,.9,tx.r)*(1.-heat));
#else
 vec3 al=tx*uLv2.x*(1.-uLv2.y*vein);
#endif
  c=al*lit; c*=mix(.55,1.,smoothstep(.05,.55,nv));
 vec3 R=reflect(-V,N); c+=mix(uRim,vec3(1.),.35)*pow(max(dot(R,uSun),0.),26.)*.20*(1.-.4*mask); c+=vec3(.5,.56,.7)*pow(max(R.y,0.),4.)*.035;
 line=vein; hot=heat; pulse=run; c+=mix(uVein,uHot,.07)*vein*(.36+.46*run*(.35+uEn)+.34*min(uEn,1.8)*(1.-.45*uDark))*fl*uGlow; c+=mix(uVein,uHot,.6)*heat*(.8+.62*uEn+.45*run)*fl*uGlow;
 float fr=pow(1.-clamp(dot(N0,V),0.,1.),2.6); c+=uRim*(smoothstep(.3,.7,fr)*(.16+.09*uEn)+smoothstep(.66,.95,fr)*.46)*(.85+.45*uEn)*uGlow; if(melt>.01)c+=uRim*melt*.7;
#elif defined(RIGID)
 vec3 q=vB*vec3(9.,9.,9.); float nv=clamp(dot(N,V),0.,1.); float fc=h31(floor(N*6.+.5)+3.); float body=fbm(q+vec3(0.,0.,-t*.9)); float s1=pow(ridg(q*.8+vec3(0.,-t*.5,-t*1.1)+body),4.);
 float d=dot(N,uSun)*.5+.5; float T=smoothstep(.3,.8,d)*.75+fc*.3; c=mix(uDeep,uBase,T);
#ifdef MAGMA
 c=mix(uDeep*1.6,uBase*2.1,T*.75+fc*.35); hot=smoothstep(.60,.86,body+fc*.20+.10*sin(t*1.7))*(.35+.65*nv); c+=mix(uVein,uHot,hot*.8)*hot*(.85+.35*uEn)*uGlow; c+=uRim*pow(1.-nv,2.)*.75; pulse=0.;
#else
 c+=mix(uVein,uHot,s1)*s1*(.35+.5*uEn)*uGlow*(1.-uDark*.55); c+=uRim*pow(1.-nv,2.5)*.8; pulse=0.;
#endif
#else
 float th=atan(vF.z,vF.y)/6.28318+.5; float wob=(vnoise(vec3(vF.yz*16.,s*3.))-.5)*1.1; float melt=uMelt*smoothstep(.45,1.2,s)*(1.-vK.x); vec3 qq=vec3(vF.yz*11.,s*4.2-t*1.7); if(melt>.01&&vnoise(vec3(qq.xy*.8,qq.z*2.))<melt*.72)discard;
 float mask=smoothstep(.45,.9,vK.x);
 vec3 dpx=dFdx(vW),dpy=dFdy(vW); float px=length(dpx)+length(dpy); float aa=clamp(px*16.,.02,.30);
 pulse=pow(.5+.5*sin(s*5.2-t*2.3),8.);
#ifdef MAGMA
 vec2 wp=vec2(vnoise(vB*6.5+3.),vnoise(vB*6.5+17.))-.5; vec3 pl=plates(vec2(th*4.+wp.x*1.15,s*5.2+wp.y*1.5),4.); float ed=pl.x; float w0=.022+.085*pow(vnoise(vec3(vB*4.2+vec3(0.,-t*.22,0.))),1.6); line=smoothstep(w0+aa*.35,w0*.25,ed); float heat=smoothstep(.44,.74,fbm(vB*3.6+vec3(0.,-t*.35,0.))+pulse*.14+uEn*.07); hot=line*heat;
 float bev=smoothstep(0.,.32,ed); vec3 gB=normalize(cross(N,vec3(0.,1.,.01))); N=normalize(N+gB*(pl.y-.5)*.55+vec3(0.,1.,0.)*(pl.z-.5)*.45);
 float nv=clamp(dot(N,V),0.,1.); float d=dot(N,uSun)*.5+.5; float T=smoothstep(.28,.42,d)*.45+smoothstep(.6,.78,d)*.55; c=mix(uDeep,uBase,T*(.55+.6*bev)+(pl.y-.5)*.12);
 c=mix(c,uVein*(.45+.5*heat),line*.8); { vec3 fb=fib(th,s,7.,3.6,wob); c+=uRim*smoothstep(.9,.985,fb.x)*.10*bev; c*=.82+.3*fb.x; } c+=mix(uVein,uHot,smoothstep(.15,.8,hot))*hot*(1.35+.8*uEn+.4*uBeast)*uGlow; c+=uVein*smoothstep(.22,.0,ed)*.14*(1.+heat);
#else
 vec3 f1=fib(th,s,8.,-5.2,wob*1.25),f2=fib(th,s,5.,6.4,wob+.37); float over=step(.46,vnoise(vec3(vB*vec3(5.5,3.2,5.5)+7.))+.10*sin(f1.x*6.28)); vec3 f=over>.5?f1:f2; p1=f.x;
 float hump=sin(p1*3.14159); vec3 gr=dFdx(vF.y)*dpx+dFdy(vF.y)*dpy; vec3 tan1=normalize(cross(N,normalize(vec3(.001,1.,.02)))); N=normalize(N+tan1*(p1-.5)*.85);
 float nv=clamp(dot(N,V),0.,1.); float d=dot(N,uSun)*.5+.5; float T=smoothstep(.25,.75,d)*.62+.38*p1*hump; float inner=fbm(vec3(vF.yz*9.,s*4.-t*1.2)+wob); c=mix(uDeep,uBase,clamp(T*(.55+.7*inner)+.08,0.,1.)); c*=mix(.62,1.,smoothstep(0.,.22,p1));
 float lw=.07+aa*.55; line=smoothstep(1.-lw*1.9,1.-lw*.4,p1)*(1.-smoothstep(1.-lw*.12,1.,p1)*.4); line*=.55+.45*vnoise(vec3(vB*6.+f.z*3.));
 float run=pow(.5+.5*sin(s*7.-t*3.4+f.z*2.1),5.); c+=mix(uRim,uHot,run)*line*(.42+.75*run*(.5+uEn)+.35*uEn+.3*uBeast)*uGlow*(1.-.25*uDark);
 float s1=pow(ridg(vec3(vF.yz*10.,s*3.-t*1.5)+vec3(wob*2.)),5.); c+=uVein*s1*(.3+.45*uEn)*uGlow*(1.-uDark*.72); c+=uVein*pulse*.13*(1.-uDark*.7)*uGlow;
#endif
 // cabeça: máscara lisa e polida, escura no centro
 { float nh=clamp(dot(N0,V),0.,1.); vec3 hc=mix(uBase*1.05,uDeep*.55,smoothstep(.18,.92,nh)); vec3 R=reflect(-V,N0); hc+=uRim*smoothstep(.86,.985,dot(R,uSun))*.45+uRim*pow(1.-nh,3.2)*.5; hc+=uVein*(.05+.05*sin(t*2.))*(1.-uDark); c=mix(c,hc,mask); N=normalize(mix(N,N0,mask)); }
 c=mix(c,mix(uDeep*1.1,uBase*1.25,smoothstep(.2,.9,dot(N0,uSun)*.5+.5))+uRim*pow(1.-clamp(dot(N0,V),0.,1.),2.)*.5,vK.z*.8);
 c=mix(c,uClaw*(.35+.85*smoothstep(.2,.9,dot(N0,uSun)*.5+.5)),smoothstep(.4,.6,vK.y));
 nv=clamp(dot(N0,V),0.,1.); float fr=pow(1.-nv,2.3); c+=uRim*(smoothstep(.24,.5,fr)*.42+smoothstep(.6,.95,fr)*.55)*(.75+.3*uEn+uBeast*.25)*uGlow; if(melt>.01)c+=uRim*melt*.7;
#endif
 float dd=dot(N0,uSun)*.5+.5; c=mix(c,vec3(.45,.86,.95)*(.4+.75*smoothstep(.3,.8,dd))+line*.4,uIce*.85); c+=vec3(1.4,.55,.08)*uBurn*smoothstep(.42,.6,fbm(vB*7.+vec3(0.,-t,0.)))*1.2; c=mix(c,uRim*1.1+.25,uHit*(.16+.62*pow(1.-clamp(abs(dot(N0,normalize(cameraPosition-vW))),0.,1.),1.3))); if(uDissolve>0.)c+=uRim*2.5*smoothstep(uDissolve*1.05+.12,uDissolve*1.05,dn);
 gl_FragColor=vec4(c,uAlpha);
#include <colorspace_fragment>
}`,
    transparent: !!extra.transparent, side: extra.side ?? THREE.FrontSide,
  });
}
export function outlineMaterial(color, w) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { ...flowU(), uC: C(color), uW: { value: w }, uDissolve: { value: 0 }, uMelt: { value: 0 } },
    vertexShader: VERT('w.xyz=flowWorld(w.xyz,N,aFl.x,1.); vW=w.xyz; vec4 v=viewMatrix*w; v.xyz+=normalize(mat3(viewMatrix)*N)*uW*clamp(-v.z*.16,.5,2.6); gl_Position=projectionMatrix*v;', 'uniform float uW;'),
    fragmentShader: `uniform vec3 uC; uniform float uDissolve,uMelt; varying vec3 vB,vF,vN,vW,vK; ${NOISE} void main(){ if(vnoise(vB*22.)<uDissolve*1.1||uMelt*smoothstep(.25,1.1,vF.x)>.3)discard; gl_FragColor=vec4(uC,1.);
#include <colorspace_fragment>
}`,
  });
}
// casca de energia que lambe a silhueta e escorre para trás no movimento
export function auraMaterial(fx, look) {
  const dark = fx.dark; return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: { ...flowU(), uA: C(dark ? '#0b0a10' : fx.edge), uB: C(dark ? fx.edge : look.rim), uD: { value: dark ? 1 : 0 }, uPow: { value: 1 } },
    vertexShader: VERT(`float n=vnoise(w.xyz*vec3(5.5,3.2,5.5)+vec3(0.,-uFt*2.1,0.)); float th=(.016+.062*n*n*1.6)*(.65+.85*uEn+.5*uBeast)*uPow; float ap=(.55+.6*smoothstep(.1,.9,aFl.x))*(1.-.62*aMk.x)*(1.-aMk.y)*(1.-.5*aMk.z)*mix(1.,.55,uBeast);
 vec3 w0=w.xyz; w.xyz=flowWorld(w.xyz,N,aFl.x,4.2); vS=length(w.xyz-w0); w.xyz+=N*th*ap; w.y+=n*n*(.05+.05*uEn)*max(0.,N.y+.55)*uPow; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;`, 'uniform float uPow; varying float vS;\n' + NOISE),
    fragmentShader: `uniform vec3 uA,uB; uniform float uFt,uEn,uD,uPow,uBeast; varying float vS; varying vec3 vN,vW,vB,vF,vK; ${NOISE}
void main(){ float nv=abs(dot(normalize(vN),normalize(cameraPosition-vW))); vec3 q=vW*vec3(6.5,3.4,6.5)+vec3(0.,-uFt*2.4,0.); float n=fbm(q+vnoise(q*.6)*1.4); float e=pow(1.-nv,1.35)*smoothstep(.0,.3,nv);
 float a=e*smoothstep(.34,.66,n+e*.22)*(.56+.26*uEn+.2*uBeast)*uPow; vec3 c=mix(uA,uB,smoothstep(.55,.78,n)); if(uD>.5){ c=mix(uA,uB*1.2,smoothstep(.5,.66,n)*smoothstep(.2,.7,1.-nv)); a=min(1.,a*1.7); } a*=1./(1.+vS*3.4); if(a<.01)discard; gl_FragColor=vec4(c,a);
#include <colorspace_fragment>
}`,
  });
}
