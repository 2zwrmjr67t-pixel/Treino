/* Demo 3D v2: corpo de malha única com esqueleto, sobre a cinemática de exercises.js.
   Build: npm run build:v2 (ver package.json). Esquema ilustrativo: não substitui orientação profissional. */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { EX, MUSCLE_NAMES } from './exercises.js';
import { Rig, V, frameQ, ik } from './v2/rig.js';
import { CENAS } from './v2/cenas.js';
import { mapas, FAIXA } from './v2/anatomia.js';
import { criaKit } from './v2/kit.js';

const D2R = Math.PI / 180, $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const KEY = EX[params.get('ex')] ? params.get('ex') : 'supinc';
const C = EX[KEY], S2 = CENAS[KEY] || {};
const COSTAS = ['trap', 'trapm', 'scap', 'lat', 'erector', 'glute', 'gmed', 'ham', 'calf', 'tri'];
const DE_TRAS = S2.tras != null ? S2.tras : COSTAS.includes(C.mus[0][0]); // alvo nas costas: a vista 3/4 e a luz principal vão para trás

/* ================= cena ================= */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 40);
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, maxPolarAngle: 89 * D2R });

/* estúdio: caixas de luz refletidas no corpo e no metal */
{
  const env = new THREE.Scene(); env.background = new THREE.Color(0x15110f);
  const lb = (x, y, z, w, h, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  lb(0, 6, 0, 7, 7, 0xfff3e2, 2.2); lb(6, 2.5, 4, 3, 5, 0xffead2, 3.2); lb(-6, 2, 3, 2, 6, 0xd9e2ee, 2); lb(-4, 2.5, -6, 5, 3, 0xffd9bf, 2.4); lb(0, -5, 0, 12, 12, 0x3a2c25, 1);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.03).texture; scene.environmentIntensity = 0.5; pm.dispose();
}
const key = new THREE.DirectionalLight(0xfff0dc, 2.1); const LZ = S2.vistas && S2.vistas.tq && S2.vistas.tq[2] < 0 ? -1 : 1; // a luz principal acompanha o lado da vista 3/4
key.position.set(DE_TRAS ? -2.2 : 2.2, 3.6, 2.4 * LZ); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.5, bottom: -1.6, near: 1, far: 9 });
key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03; key.shadow.radius = 5; key.target.position.set(-0.2, 0.6, 0); scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0xffc9a4, 1.7); rim.position.set(DE_TRAS ? 2.6 : -2.6, 2.2, -2.8 * LZ); scene.add(rim);
const rim2 = new THREE.DirectionalLight(0xcfdcf0, 0.8); rim2.position.set(DE_TRAS ? 2.4 : -2.4, 1.6, 3 * LZ); scene.add(rim2);

/* ================= materiais ================= */
const std = o => new THREE.MeshStandardMaterial(o);
const M = {
  frame: std({ color: 0x35312d, roughness: 0.62, metalness: 0.3, envMapIntensity: 0.8 }), braco: std({ color: 0x6b6f47, roughness: 0.42, metalness: 0.3 }),
  aco: std({ color: 0xb9b4ab, roughness: 0.26, metalness: 0.95 }), estofado: new THREE.MeshPhysicalMaterial({ color: 0x5a1f2a, roughness: 0.55, sheen: 0.12, sheenColor: new THREE.Color(0x9a5560), sheenRoughness: 0.5 }),
  vivo: std({ color: 0x3a141b, roughness: 0.6 }), anilha: std({ color: 0x2a2827, roughness: 0.6, metalness: 0.25 }), anilhaB: std({ color: 0x45413d, roughness: 0.5, metalness: 0.3 }), borracha: std({ color: 0x1b1a19, roughness: 0.85 }), corda: std({ color: 0x8d8371, roughness: 0.95 }), cabo: std({ color: 0x2c2a28, roughness: 0.5, metalness: 0.4 }), tapete: std({ color: 0x4a4d38, roughness: 0.95 })
};
const uE = { value: new THREE.Vector2() }, uL = { value: new THREE.Vector2(S2.lado === 'l' ? 0 : 1, S2.lado === 'r' ? 0 : 1) }, MP = mapas(C.mus[0], C.mus[1] || []), uA = { value: MP.f }, uB = { value: MP.c }, uOlho = { value: V() };
/* pele: contorno muscular na própria superfície, fibras discretas, relevo fino e leve volume na contração */
const F2 = 'vec2(abs(vR.x)/' + FAIXA.x.toFixed(3) + ',(vR.y-(' + FAIXA.y0.toFixed(3) + '))/' + (FAIXA.y1 - FAIXA.y0).toFixed(3) + ')';
const LE = `vec4 mf=texture2D(uA,${F2}), mc=texture2D(uB,${F2}); float fr=smoothstep(-.12,.12,vN); vec2 ld=vec2(smoothstep(.004,-.004,vR.x),smoothstep(-.004,.004,vR.x));`; // mapa da frente e das costas, unidos pela normal de repouso
function pele(m, tipo) {
  const corpo = tipo === 'body', tecido = tipo === 'shorts', mus = corpo || tecido;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uE, uL, uA, uB, uOlho });
    sh.vertexShader = 'attribute float _ao; varying float vAo; varying vec3 vR; varying float vN; uniform vec2 uE,uL; uniform sampler2D uA,uB;\n' + (corpo || tipo === 'shoes' ? 'attribute vec4 _mus; varying vec4 vM;\n' : '') + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vAo=_ao; vR=position; vN=normal.z;' + (corpo || tipo === 'shoes' ? 'vM=_mus;' : '') + (mus ? LE + ' transformed += objectNormal * smoothstep(.0,.028,mix(mc.r,mf.r,fr)) * dot(uL,ld) * (dot(uE,ld)*0.0065 - 0.001);' : ''));
    sh.fragmentShader = 'varying float vAo; varying vec3 vR; varying float vN; uniform vec3 uOlho; uniform vec2 uE,uL; uniform sampler2D uA,uB; float gA=0.,ef=0.;\n' + (corpo || tipo === 'shoes' ? 'varying vec4 vM;\n' : '') + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (mus ? LE + `
        ef=dot(uE,ld); float vis=dot(uL,ld), a1=vis*mix(smoothstep(-.0005,.0022,mc.r),smoothstep(-.0005,.0022,mf.r),fr), a2=vis*mix(smoothstep(-.0005,.0022,mc.g),smoothstep(-.0005,.0022,mf.g),fr)*(1.-a1);
        float sd=mix(mc.r,mf.r,step(.5,fr))-(1.-vis)*.03, fib=.5+.5*sin((fr>.5?mf.a:mc.a)*1370.); fib=mix(.5,fib,smoothstep(.0,.012,sd));
        vec3 pri=mix(vec3(.190,.030,.028),vec3(.36,.040,.028),ef)*(.88+.22*fib), sec=mix(vec3(.25,.085,.050),vec3(.32,.085,.045),ef);` : '') + (corpo ? `
        diffuseColor.rgb=mix(diffuseColor.rgb,sec,a2*.78); diffuseColor.rgb=mix(diffuseColor.rgb,pri,a1*.94);
        diffuseColor.rgb*=1.-.5*smoothstep(.004,.0,abs(sd+.0006))*abs(fr*2.-1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.022,.019),smoothstep(.25,.75,vM.w)*.92);
        gA=a1;` : tecido ? 'diffuseColor.rgb=mix(diffuseColor.rgb,sec*.75,a2*.55); diffuseColor.rgb=mix(diffuseColor.rgb,pri*.95,a1*.9); gA=a1*.8;' : tipo === 'shoes' ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.5,.43),step(.5,vM.x));' : tipo === null ? 'float od=distance(vec2(abs(vR.x),vR.y),uOlho.xy); diffuseColor.rgb=mix(vec3(.05,.03,.02),diffuseColor.rgb,smoothstep(.0052,.0062,od));' : '') + '\n diffuseColor.rgb*=mix(vec3(.36,.25,.22),vec3(1.),vAo);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (corpo ? `{ // relevo: mesma conta do bumpMap, com a altura lida do mapa anatômico
        float hh=(texture2D(uB,${F2}).b*smoothstep(.08,.5,-vN)+texture2D(uA,${F2}).b*smoothstep(.08,.5,vN))*.021;
        vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec3 R1=cross(sy,normal), R2=cross(normal,sx); float dt=dot(sx,R1)*faceDirection;
        vec3 gr=sign(dt)*(dFdx(hh)*R1+dFdy(hh)*R2); gr*=min(1.,.6*abs(dt)/max(length(gr),1e-9)); // teto de inclinação onde a pele comprime
        float ras=smoothstep(.06,.4,dot(normal,normalize(vViewPosition)))*(1.-smoothstep(.004,.02,length(dFdx(vR))+length(dFdy(vR)))); // some na silhueta, onde a derivada de tela não vale
        normal=normalize(abs(dt)*normal-gr*ras); }` : ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (mus ? 'totalEmissiveRadiance+=vec3(.42,.05,.015)*gA*ef*.13;' : ''));
  };
  m.customProgramCacheKey = () => 'v2' + tipo; return m;
}
const MAT = {
  body: pele(new THREE.MeshPhysicalMaterial({ color: 0xa07c68, roughness: 0.5, sheen: 0.15, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xd0a48c) }), 'body'),
  eyes: pele(std({ color: 0x9d9388, roughness: 0.3 }), null), sock: pele(std({ color: 0xcfc6b8, roughness: 0.9 })),
  shorts: pele(std({ color: 0x2e3126, roughness: 0.85 }), 'shorts'), shoes: pele(std({ color: 0x3a3532, roughness: 0.7 }), 'shoes')
};

/* ================= poses (mesma lógica do motor atual) ================= */
const SIDES = [1, -1], Qz = a => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a), mir = (a, s) => [a[0], a[1], a[2] * s];
const DEF = { root: [0, 0.985, 0], up: [0, 1, 0], fwd: [1, 0, 0], tf: 0, neck: 0, shE: 0, shR: 0, arm: { t: [0.03, -0.08, 0.21] }, leg: { p: [0.02, -0.93, 0.1] }, ep: [-1, -0.2, 0.2], kp: [1, 0.2, 0] };
let SOLA = 0.09; // altura do tornozelo com o pé apoiado (medida no modelo)
const SUBIR = S2.subir == null ? 0.041 : S2.subir; // o modelo tem tronco mais curto que o do manequim antigo: sobe ao longo do tronco e mantém mãos e máquina no lugar
const PG = S2.pega || 'pron';
/* eixo da pegada, apontando para o polegar */
const EIXO = (i, s) => { const p = Array.isArray(PG) && Array.isArray(PG[0]) ? PG[i] : PG; return p === 'neutra' ? f => { const v = V(0, 0, 1).cross(f); return v.lengthSq() < 0.03 ? V(1, 0, 0) : v.normalize(); } : p === 'sup' ? V(0, 0, s) : p === 'pron' ? V(0, 0, -s) : V(...mir(p, s)).normalize(); };
const junta = k => { const i = C.keys.indexOf(k); return Object.assign({}, DEF, C.base || {}, S2.base || {}, i < 0 ? 0 : C.keys[i], (S2.keys || [])[i]); };
function quadroDe(P) { const up = V(...P.up).normalize(), fwd = V(...P.fwd).normalize(), o = V(...P.root).addScaledVector(up, SUBIR), qp = frameQ(up, fwd); return { o, qp, qt: qp.clone().multiply(Qz(-P.tf * D2R)) }; }
function resolve(k) {
  const P = junta(k), up = V(...P.up).normalize(), fwd = V(...P.fwd).normalize(), o = V(...P.root);
  const qp = frameQ(up, fwd), qt = qp.clone().multiply(Qz(-P.tf * D2R));
  const pt = (sp, s) => Array.isArray(sp) ? V(...mir(sp, s)) : sp.w ? V(...mir(sp.w, s)) : V(...mir(sp.t || sp.p, s)).applyQuaternion(sp.t ? qt : qp).add(o);
  const dr = (sp, s) => (Array.isArray(sp) ? V(...mir(sp, s)) : sp.w ? V(...mir(sp.w, s)) : V(...mir(sp.t || sp.p, s)).applyQuaternion(sp.t ? qt : qp)).normalize();
  const lado = (f, s, fn) => { const e = P[f + (s > 0 ? 'R' : 'L')]; return e ? fn(e, 1) : P[f] ? fn(P[f], s) : null; }, um = (f, s) => { const e = P[f + (s > 0 ? 'R' : 'L')]; return e != null ? e : P[f]; };
  const ep = SIDES.map(s => lado('ep', s, dr)), kp = SIDES.map(s => lado('kp', s, dr)), solto = [0, 0];
  const foot = SIDES.map((s, i) => {
    if (S2.foot) return V(S2.foot[0], S2.foot[1] == null ? SOLA : S2.foot[1], S2.foot[2] * s);
    const f = lado('leg', s, pt), a = um('ank', s); // tornozelo antigo rente ao chão, sem ângulo pedido: pé plantado
    if (f.y < 0.1 && a == null) return f.setY(SOLA);
    solto[i] = 1; return um('fixo', s) ? f : f.addScaledVector(up, SUBIR);
  });
  const palma = P.palma || P.palmaR || P.palmaL ? SIDES.map((s, i) => { const q = um('palma', s); return q ? { d: q.d ? dr(q.d, P['palma' + (s > 0 ? 'R' : 'L')] ? 1 : s) : null, n: dr(q.n, P['palma' + (s > 0 ? 'R' : 'L')] ? 1 : s) } : null; }) : null;
  const hand = SIDES.map((s, i) => {
    const gs = um('grip', s); if (gs) return pt(gs, P['grip' + (s > 0 ? 'R' : 'L')] ? 1 : s).addScaledVector(up, Array.isArray(gs) ? 0 : SUBIR); // centro da pegada, sem adaptação
    const w = lado('arm', s, pt); if (S2.mao) return w; // cena com ajuste próprio
    const sh = V(-0.035 * P.shR, 0.47 + 0.075 * P.shE, 0.2 * s).applyQuaternion(qt).add(o), a = ik(sh, w, 0.29, 0.26, ep[i]), f = V().subVectors(a.E, a.M).normalize();
    if (palma && palma[i]) { if (!palma[i].d) palma[i].d = f; return um('livre', s) ? a.E.addScaledVector(f, 0.01) : w; }
    return a.E.addScaledVector(f, 0.084); // centro da pegada, contando o comprimento da mão
  });
  return { root: o.clone().addScaledVector(up, SUBIR), up, fwd, tf: P.tf, neck: P.neck, shE: P.shE, shR: P.shR, hand, ep, kp, foot, solto, palma,
    ank: SIDES.map(s => um('ank', s) || 0), ponta: SIDES.map(s => um('ponta', s) || 0),
    toe: S2.toe ? SIDES.map(s => V(...mir(S2.toe, s))) : SIDES.map(s => lado('toe', s, dr) || V(1, 0, 0.12 * s).normalize()), axis: SIDES.map((s, i) => EIXO(i, s)) };
}
let KF, LEV; const LV = S2.lever || C.lever;
function prepara() {
  KF = C.keys.map(resolve);
  if (S2.mao) KF.forEach((K, i) => K.hand.forEach((h, j) => { h.addScaledVector(K.fwd, S2.mao[i][0]); h.addScaledVector(K.up, S2.mao[i][2]); h.z += SIDES[j] * S2.mao[i][1]; }));
  LEV = LV ? SIDES.map((s, i) => { // dobradiça real: o eixo é perpendicular ao plano pivô–início–topo
    const pv = V(...mir(LV.pv, s)), h0 = KF[0].hand[i], h1 = KF[KF.length - 1].hand[i], ax = V().subVectors(h0, pv).cross(V().subVectors(h1, pv)).normalize(); // mesmo sentido (+z) nos dois lados
    return { pv, h0, ax, ang: p => { const a = V().subVectors(h0, pv).normalize(), b = V().subVectors(p, pv).normalize(); return Math.atan2(V().crossVectors(a, b).dot(ax), a.dot(b)); } };
  }) : null;
}
function lerpPose(A, B, f) {
  const L = (a, b) => a.clone().lerp(b, f), n = (a, b) => a + (b - a) * f, Z = k => A[k].map((h, i) => L(h, B[k][i]));
  return { root: L(A.root, B.root), up: L(A.up, B.up), fwd: L(A.fwd, B.fwd), tf: n(A.tf, B.tf), neck: n(A.neck, B.neck), shE: n(A.shE, B.shE), shR: n(A.shR, B.shR), hand: Z('hand'), ep: Z('ep'), kp: Z('kp'), foot: Z('foot'), toe: Z('toe'), axis: A.axis.map((a, i) => typeof a === 'function' ? a : L(a, B.axis[i]).normalize()),
    ank: A.ank.map((a, i) => n(a, B.ank[i])), solto: A.solto.map((a, i) => n(a, B.solto[i])), ponta: A.ponta.map((a, i) => n(a, B.ponta[i])),
    palma: A.palma ? A.palma.map((p, i) => p && B.palma[i] ? { d: L(p.d, B.palma[i].d).normalize(), n: L(p.n, B.palma[i].n).normalize() } : null) : null };
}
const pathPose = (p, f) => { if (p.length === 1) return lerpPose(KF[p[0]], KF[p[0]], 0); const x = f * (p.length - 1), i = Math.min(p.length - 2, Math.floor(x)); return lerpPose(KF[p[i]], KF[p[i + 1]], x - i); };

/* ================= equipamento ================= */
const UP = V(0, 1, 0), duplo = () => [V(), V()];
/* articulações na convenção do motor antigo: é o que os equipamentos de exercises.js consultam */
const R = { sh: duplo(), el: duplo(), wr: duplo(), grip: duplo(), fore: duplo(), eixo: duplo(), hip: duplo(), kn: duplo(), an: duplo(), toe: duplo(), shinX: duplo(), shinY: duplo(), fq: [new THREE.Quaternion(), new THREE.Quaternion()], F: null, sf: 0.074, st: 0.094, so: 0.054, sy: 0.085, jo: 0.102 };
const kit = criaKit({ scene, M, R, SIDES, S2, get KF() { return KF; }, get LEV() { return LEV; }, frame: i => quadroDe(junta(C.keys[i])) });
/* sombra e piso: só escurecem o fundo, sem borda visível */
{
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'), gr = x.createRadialGradient(128, 128, 10, 128, 128, 128);
  gr.addColorStop(0, 'rgba(150,118,96,.34)'); gr.addColorStop(0.55, 'rgba(120,92,76,.16)'); gr.addColorStop(1, 'rgba(90,70,60,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  const f = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, toneMapped: false })); f.rotation.x = -Math.PI / 2; f.position.set(-0.15, -0.002, 0); scene.add(f);
  const s = new THREE.Mesh(new THREE.CircleGeometry(3, 64), new THREE.ShadowMaterial({ opacity: 0.5 })); s.rotation.x = -Math.PI / 2; s.receiveShadow = true; scene.add(s);
}

/* ================= linha do tempo ================= */
const PH = C.ph, T = PH.reduce((a, p) => a + p.d, 0), ease = x => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
function stateAt(t) { let a = 0; for (let i = 0; i < PH.length; i++) { const p = PH[i]; if (t < a + p.d || i === PH.length - 1) { const f = Math.min(1, Math.max(0, (t - a) / p.d)), ef = ease(f), e = p.k === 'u' ? ef : p.k === 'd' ? 1 - ef : p.k === 'h' ? 1 : 0; return { i, f, e, pose: pathPose(p.p, p.k === 'u' || p.k === 'd' ? ef : 1) }; } a += p.d; } }
const phaseStart = i => PH.slice(0, i).reduce((a, p) => a + p.d, 0);

const RINV = new THREE.Quaternion().setFromAxisAngle(UP, -Math.PI / 2), CORPO = S2.monta ? S2.corpo : Object.assign({ clavAuto: [0.02, 0.43, 0.219] }, S2.corpo);
const LADO = Array.isArray(S2.lado) ? S2.lado : null; // alternados: [quadro do lado direito, quadro do lado esquerdo]
let rig, coluna;
function posa(st) {
  const P = st.pose;
  if (LEV) LEV.forEach((L, i) => { const a = L.ang(P.hand[i]); const q = new THREE.Quaternion().setFromAxisAngle(L.ax, a); if (kit.bracos[i]) kit.bracos[i].quaternion.copy(q); P.hand[i] = V().subVectors(L.h0, L.pv).applyQuaternion(q).add(L.pv); if (typeof P.axis[i] !== 'function') P.axis[i] = KF[0].axis[i].clone().applyQuaternion(q); });
  rig.apply(P, CORPO);
  const qp = frameQ(P.up, P.fwd); R.F = { o: P.root.clone(), qp, qt: qp.clone().multiply(Qz(-P.tf * D2R)) };
  SIDES.forEach((s, i) => { const n = k => rig.pos(k + (i ? '_l' : '_r'));
    R.sh[i].copy(n('upperarm')); R.el[i].copy(n('lowerarm')); R.wr[i].copy(n('hand')); R.grip[i].copy(P.hand[i]); R.fore[i].copy(rig.fore[i]); R.eixo[i].copy(rig.axis[i]);
    R.hip[i].copy(n('thigh')); R.kn[i].copy(n('calf')); R.an[i].copy(n('foot')); R.shinY[i].subVectors(R.kn[i], R.an[i]).normalize(); R.shinX[i].copy(rig.polo[i]);
    R.fq[i].copy(rig.wq['foot_' + (i ? 'l' : 'r')]).multiply(RINV); R.toe[i].copy(V(0.17, -0.06, 0).applyQuaternion(R.fq[i]).add(R.an[i])); });
  kit.atualiza();
  const e2 = LADO && st.i != null ? (PH[st.i].p.includes(LADO[0]) ? [st.e, 0] : PH[st.i].p.includes(LADO[1]) ? [0, st.e] : [0, 0]) : [st.e, st.e]; uE.value.set(...e2);
  if (coluna.visible) { const pts = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'].map(n => rig.pos(n)); coluna.geometry.dispose(); coluna.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.006, 8); }
}

/* ================= câmera ================= */
const VIS = Object.assign({ tq: DE_TRAS ? [-0.74, 0.42, 0.8] : [0.74, 0.42, 0.8], lat: [0.03, 0.1, 1], pos: [-1, 0.34, 0.12], fr: [1, 0.24, 0.1] }, S2.vistas);
const ALVO = V(-0.2, 0.72, 0), VIEWS = {}; Object.entries(VIS).forEach(([k, v]) => { VIEWS[k] = V(...v).normalize(); });
let vista = S2.vista || C.view || 'tq', anim = null; const PTS = [];
const viewPos = k => VIEWS[k].clone().multiplyScalar(distDe(VIEWS[k], (S2.quadro || {})[k])).add(ALVO);
function area() { const w = innerWidth, h = innerHeight, t = document.querySelector('.top').getBoundingClientRect().bottom - 22, b = $('painel').getBoundingClientRect().top - 4; return { w, h, t, b, free: Math.max(200, b - t) }; }
/* menor distância em que o conjunto cabe na área livre daquela vista */
function distDe(d, extra = []) {
  const { w, h, free } = area(), f = d.clone().negate(), r = V().crossVectors(f, UP).normalize(), u = V().crossVectors(r, f), tv = Math.tan(camera.fov * D2R / 2), ty = tv * free / h * 0.97, tx = tv * w / h * 0.96; let D = 1;
  PTS.concat(extra.map(q => V(...q))).forEach(p => { const q = V().subVectors(p, ALVO), z = -q.dot(d); D = Math.max(D, Math.abs(q.dot(r)) / tx - z, Math.abs(q.dot(u)) / ty - z); }); return D;
}
function goView(k, ja) { vista = k; const to = viewPos(k); if (ja) { camera.position.copy(to); anim = null; } else anim = { a: camera.position.clone().sub(ALVO), b: to.sub(ALVO), t: 0 }; document.querySelectorAll('[data-v]').forEach(b => { b.classList.toggle('on', b.dataset.v === k); b.setAttribute('aria-pressed', b.dataset.v === k); }); }
let livre = false;
function resize() {
  const { w, h, t, free } = area(); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, PR)); renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.setViewOffset(w, h, 0, -(t + free / 2 - h / 2), w, h); camera.updateProjectionMatrix(); controls.minDistance = 1.1; controls.maxDistance = 9;
  if (!livre && PTS.length) goView(vista, true);
}
let PR = 2;

/* ================= interface ================= */
document.title = C.title.replace(/<[^>]+>/g, ' ') + ' · execução 3D';
$('eyebrow').textContent = C.day; $('title').innerHTML = C.title; $('sub').textContent = C.sub;
const nm = a => a.map(n => MUSCLE_NAMES[n]).join(', ');
$('legend').innerHTML = '<span><i class="p"></i>' + (C.tag || nm(C.mus[0])) + '</span>' + ((C.mus[1] || []).length ? '<span><i class="s"></i>' + nm(C.mus[1]) + '</span>' : '') + (C.alt ? '<nav>' + C.alt.map(([k, n]) => '<a href="?ex=' + k + '"' + (k === KEY ? ' class="on"' : '') + '>' + n + '</a>').join('') + '</nav>' : '');
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, clock = 0, speed = 1;
PH.forEach((p, i) => { const b = document.createElement('button'); b.className = 'ph'; b.style.flexGrow = p.d; b.innerHTML = '<span>' + (PH.length > 4 ? p.n.split(' · ')[0] : p.n) + '</span><i><b></b></i>'; b.onclick = () => { clock = phaseStart(i) + 0.001; }; $('fases').appendChild(b); });
const phB = [...$('fases').children];
$('cues').innerHTML = C.cues.map(c => '<li>' + c[0] + '</li>').join('');
const setPlay = () => { $('play').textContent = playing ? '❚❚' : '▶'; $('play').setAttribute('aria-label', playing ? 'Pausar' : 'Reproduzir'); };
$('play').onclick = () => { playing = !playing; setPlay(); }; setPlay();
$('slow').onclick = e => { speed = speed === 1 ? 0.5 : 1; $('slow').textContent = speed === 1 ? '1×' : '0,5×'; $('slow').classList.toggle('on', speed !== 1); };
$('mais').onclick = () => { const a = $('painel').classList.toggle('aberto'); $('mais').setAttribute('aria-expanded', a); $('mais').textContent = a ? 'Menos ▾' : 'Detalhes ▴'; resize(); };
$('esconde').onclick = () => { const a = document.body.classList.toggle('limpo'); $('esconde').textContent = a ? '▴' : '▾'; $('esconde').setAttribute('aria-label', a ? 'Mostrar painel' : 'Recolher painel'); resize(); };
$('spine').onclick = () => { coluna.visible = !coluna.visible; $('spine').classList.toggle('on', coluna.visible); $('spine').setAttribute('aria-pressed', coluna.visible); };
document.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => { livre = false; goView(b.dataset.v); }; });
controls.addEventListener('start', () => { livre = true; anim = null; });
if (window.top === window) { $('back').style.display = 'flex'; $('back').onclick = () => { location.href = './index.html'; }; }

let lastI = -1, prev = performance.now(), lentos = 0, n = 0, acc = 0;
function quadro(now) {
  const dt = Math.min(0.05, (now - prev) / 1000); acc += now - prev; prev = now; n++;
  if (n === 45) { if (acc / n > 26 && PR > 1.25) { PR = Math.max(1.25, PR - 0.375); resize(); } n = 0; acc = 0; } // aparelho lento: reduz só a resolução
  if (playing) clock = (clock + dt * speed) % T;
  const st = stateAt(clock); posa(st);
  if (anim) { anim.t = Math.min(1, anim.t + dt / 0.7); const e = ease(anim.t), l = anim.a.length() + (anim.b.length() - anim.a.length()) * e; camera.position.copy(anim.a).lerp(anim.b, e).setLength(l).add(ALVO); if (anim.t >= 1) anim = null; }
  controls.update(); renderer.render(scene, camera);
  phB.forEach((b, i) => { b.classList.toggle('on', i === st.i); b.querySelector('b').style.width = (i < st.i ? 100 : i === st.i ? st.f * 100 : 0) + '%'; });
  if (st.i !== lastI) { lastI = st.i; $('cap').textContent = PH[st.i].t; }
  $('meter').style.width = (st.e * 100).toFixed(0) + '%';
}

/* ================= carga ================= */
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
loader.loadAsync($('glb').href).then(g => {
  g.scene.traverse(o => { if (o.isMesh) { o.material = MAT[o.name] || MAT[o.material.name]; o.castShadow = o.receiveShadow = true; } });
  scene.add(g.scene); rig = new Rig(g, 1.03);
  g.scene.traverse(o => { if (o.isMesh && o.material === MAT.eyes) { const p = o.geometry.attributes.position; let n = 0; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) { uOlho.value.x += p.getX(i); uOlho.value.y += p.getY(i); n++; } uOlho.value.divideScalar(n); } });
  { let y = 9; g.scene.traverse(o => { if (o.isMesh && o.material === MAT.shoes) { o.geometry.computeBoundingBox(); y = o.geometry.boundingBox.min.y; } }); SOLA = rig.rest.foot_l.y - y * 1.03; }
  coluna = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0x9aa56a, depthTest: false, transparent: true, opacity: 0.85 })); coluna.renderOrder = 9; coluna.visible = false; scene.add(coluna);
  prepara(); posa({ pose: lerpPose(KF[0], KF[0], 0), e: 0 }); if (S2.monta) S2.monta(kit); else (S2.eq || C.eq)(kit);
  // caixa do conjunto nas poses extremas → enquadramento
  const pts = []; KF.forEach((_, k) => S2.monta && k && k < KF.length - 1 ? 0 : (k => { posa({ pose: lerpPose(KF[k], KF[k], 0), e: 0 }); Object.keys(rig.b).forEach(b => { if (b !== 'Root') pts.push(rig.pos(b)); }); ['l', 'r'].forEach(l => pts.push(rig.pos('ball_' + l).add(V(0.11, 0, 0)))); pts.push(rig.pos('head').add(S2.monta ? V(-0.17, 0.12, 0) : V(0, 0.2, 0).applyQuaternion(R.F.qt))); if (!S2.monta) ['spine_03', 'head', 'pelvis'].forEach(b => pts.push(rig.pos(b).add(V(-0.17, b === 'head' ? 0.08 : 0, 0).applyQuaternion(R.F.qt)))); // costas e encosto
    if (!S2.monta) [0, 1].forEach(i => pts.push(R.grip[i].clone(), R.toe[i].clone())); })(k));
  if (S2.caixa) pts.push(...S2.caixa.map(q => V(...q)));
  const bb = new THREE.Box3().setFromPoints(pts); bb.getCenter(ALVO); PTS.push(...pts); controls.target.copy(ALVO); if (!S2.monta) { key.target.position.copy(ALVO); key.position.add(V(ALVO.x + 0.2, ALVO.y - 0.6, ALVO.z)); }
  resize(); addEventListener('resize', resize); renderer.setAnimationLoop(quadro);
  document.body.classList.add('pronto'); window.__t = performance.now();
}).catch(e => { console.error(e); $('aviso').textContent = 'Não foi possível carregar a animação. Verifique a conexão e abra de novo.'; });
window.__demo = { setClock: c => { clock = c; }, pause: () => { playing = false; setPlay(); }, goView: k => goView(k, true), T, PH, phaseStart, get rig() { return rig; }, R, kit, uE, THREE, camera, controls, scene, MAT, info: () => renderer.info.render };
