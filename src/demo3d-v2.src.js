/* Demo 3D v2 (piloto): corpo de malha única com esqueleto, sobre a cinemática de exercises.js.
   Build: npm run build:v2 (ver package.json). Esquema ilustrativo: não substitui orientação profissional. */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { EX, MUSCLE_NAMES } from './exercises.js';
import { Rig, V, frameQ } from './v2/rig.js';
import { CENAS } from './v2/cenas.js';
import { mapaFrontal, FAIXA } from './v2/anatomia.js';

const D2R = Math.PI / 180, $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const KEY = CENAS[params.get('ex')] ? params.get('ex') : 'supinc';
const C = EX[KEY], S2 = CENAS[KEY];
/* canais da máscara muscular gravada no corpo (atributo _MUS) */
const CANAL = { pec: 0, delt: 1, tri: 2 };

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
const key = new THREE.DirectionalLight(0xfff0dc, 2.1); key.position.set(2.2, 3.6, 2.4); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.5, bottom: -1.6, near: 1, far: 9 });
key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03; key.shadow.radius = 5; key.target.position.set(-0.2, 0.6, 0); scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0xffc9a4, 1.7); rim.position.set(-2.6, 2.2, -2.8); scene.add(rim);
const rim2 = new THREE.DirectionalLight(0xcfdcf0, 0.8); rim2.position.set(-2.4, 1.6, 3); scene.add(rim2);

/* ================= materiais ================= */
const std = o => new THREE.MeshStandardMaterial(o);
const M = {
  frame: std({ color: 0x4d4842, roughness: 0.42, metalness: 0.45 }), braco: std({ color: 0x6b6f47, roughness: 0.42, metalness: 0.3 }),
  aco: std({ color: 0xb9b4ab, roughness: 0.26, metalness: 0.95 }), estofado: new THREE.MeshPhysicalMaterial({ color: 0x5a1f2a, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color(0x9a5560), sheenRoughness: 0.5 }),
  vivo: std({ color: 0x3a141b, roughness: 0.6 }), anilha: std({ color: 0x2a2827, roughness: 0.6, metalness: 0.25 }), anilhaB: std({ color: 0x45413d, roughness: 0.5, metalness: 0.3 }), borracha: std({ color: 0x1b1a19, roughness: 0.85 })
};
const uE = { value: 0 }, uP = { value: new THREE.Vector4(0, 0, 0, 0) }, uS = { value: new THREE.Vector4(0, 0, 0, 0) }, uA = { value: mapaFrontal() }, uOlho = { value: V() };
C.mus[0].forEach(n => { if (n in CANAL) uP.value.setComponent(CANAL[n], 1); }); (C.mus[1] || []).forEach(n => { if (n in CANAL) uS.value.setComponent(CANAL[n], 1); });
/* pele: contorno muscular na própria superfície, fibras discretas, relevo fino e leve volume na contração */
const F2 = 'vec2(abs(vR.x)/' + FAIXA.x.toFixed(3) + ',(vR.y-(' + FAIXA.y0.toFixed(3) + '))/' + (FAIXA.y1 - FAIXA.y0).toFixed(3) + ')';
function pele(m, tipo) {
  const corpo = tipo === 'body';
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uE, uP, uS, uA, uOlho });
    sh.vertexShader = 'attribute float _ao; varying float vAo; varying vec3 vR;\n' + (tipo ? 'attribute vec4 _mus; varying vec4 vM; uniform float uE; uniform vec4 uP;\n' : '') + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vAo=_ao; vR=position;' + (tipo ? 'vM=_mus;' : '') + (corpo ? ' transformed += objectNormal * dot(_mus,uP) * (uE*0.0065 - 0.001);' : ''));
    sh.fragmentShader = 'varying float vAo; varying vec3 vR; uniform vec3 uOlho;\n' + (tipo ? 'varying vec4 vM; uniform float uE; uniform vec4 uP,uS; uniform sampler2D uA; float gA=0.;\n' : '') + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (corpo ? `
        vec4 mp=texture2D(uA,${F2}); vec2 sd=(mp.rg-.5)*.06; float fr=smoothstep(-.01,.035,vR.z);
        vec4 cb=vec4(smoothstep(-.0005,.0022,sd.x)*smoothstep(.0,.03,vR.z), smoothstep(-.0005,.0022,sd.y), smoothstep(.3,.6,vM.z)*(1.-smoothstep(-.004,.0,sd.y)), 0.);
        float a1=clamp(dot(cb,uP),0.,1.), a2=clamp(dot(cb,uS),0.,1.)*(1.-a1);
        vec2 q=vec2(abs(vR.x),vR.y); float fib=.5+.5*sin(atan(q.y-.552,.275-q.x)*74.); fib=mix(.5,fib,smoothstep(.02,.07,distance(q,vec2(.275,.552))));
        vec3 pri=mix(vec3(.190,.030,.028),vec3(.36,.040,.028),uE)*(.88+.22*fib), sec=mix(vec3(.25,.085,.050),vec3(.32,.085,.045),uE);
        diffuseColor.rgb=mix(diffuseColor.rgb,sec,a2*.78); diffuseColor.rgb=mix(diffuseColor.rgb,pri,a1*.94);
        diffuseColor.rgb*=1.-.5*uP.x*fr*smoothstep(.004,.0,abs(sd.x+.0006));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.022,.019),smoothstep(.25,.75,vM.w)*.92);
        gA=a1;` : tipo === 'shoes' ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.5,.43),step(.5,vM.x));' : tipo === null ? 'float od=distance(vec2(abs(vR.x),vR.y),uOlho.xy); diffuseColor.rgb=mix(vec3(.05,.03,.02),diffuseColor.rgb,smoothstep(.0052,.0062,od));' : '') + '\n diffuseColor.rgb*=mix(vec3(.36,.25,.22),vec3(1.),vAo);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (corpo ? `{ // relevo: mesma conta do bumpMap, com a altura lida do mapa anatômico
        float hh=(texture2D(uA,${F2}).b-.5)*.021*smoothstep(-.02,.05,vR.z);
        vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec3 R1=cross(sy,normal), R2=cross(normal,sx); float dt=dot(sx,R1)*faceDirection;
        vec3 gr=sign(dt)*(dFdx(hh)*R1+dFdy(hh)*R2); normal=normalize(abs(dt)*normal-gr); }` : ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (corpo ? 'totalEmissiveRadiance+=vec3(.42,.05,.015)*gA*uE*.13;' : ''));
  };
  m.customProgramCacheKey = () => 'v2' + tipo; return m;
}
const MAT = {
  body: pele(new THREE.MeshPhysicalMaterial({ color: 0xa07c68, roughness: 0.5, sheen: 0.15, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xd0a48c) }), 'body'),
  eyes: pele(std({ color: 0x9d9388, roughness: 0.3 }), null), sock: pele(std({ color: 0xcfc6b8, roughness: 0.9 })),
  shorts: pele(std({ color: 0x2e3126, roughness: 0.85 })), shoes: pele(std({ color: 0x3a3532, roughness: 0.7 }), 'shoes')
};

/* ================= poses (mesma lógica do motor atual) ================= */
const SIDES = [1, -1], Qz = a => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a), mir = (a, s) => [a[0], a[1], a[2] * s];
const DEF = { root: [0, 0.985, 0], up: [0, 1, 0], fwd: [1, 0, 0], tf: 0, neck: 0, shE: 0, shR: 0, arm: { t: [0.03, -0.08, 0.21] }, leg: { p: [0.02, -0.93, 0.1] }, ep: [-1, -0.2, 0.2], kp: [1, 0.2, 0] };
let SOLA = 0.09; // altura do tornozelo com o pé apoiado (medida no modelo)
function resolve(k) {
  const P = Object.assign({}, DEF, C.base || {}, k, (S2.keys || [])[C.keys.indexOf(k)]), up = V(...P.up).normalize(), fwd = V(...P.fwd).normalize(), o = V(...P.root);
  const qp = frameQ(up, fwd), qt = qp.clone().multiply(Qz(-P.tf * D2R));
  const pt = (sp, s) => Array.isArray(sp) ? V(...mir(sp, s)) : sp.w ? V(...mir(sp.w, s)) : V(...mir(sp.t || sp.p, s)).applyQuaternion(sp.t ? qt : qp).add(o);
  const dr = (sp, s) => (Array.isArray(sp) ? V(...mir(sp, s)) : sp.w ? V(...mir(sp.w, s)) : V(...mir(sp.t || sp.p, s)).applyQuaternion(sp.t ? qt : qp)).normalize();
  const lado = (f, s, fn) => { const e = P[f + (s > 0 ? 'R' : 'L')]; return e ? fn(e, 1) : fn(P[f], s); };
  return { root: o.clone().addScaledVector(up, S2.subir || 0), up, fwd, tf: P.tf, neck: P.neck, shE: P.shE, shR: P.shR,
    hand: SIDES.map(s => lado('arm', s, pt)), ep: SIDES.map(s => lado('ep', s, dr)), kp: SIDES.map(s => lado('kp', s, dr)),
    foot: SIDES.map(s => S2.foot ? V(S2.foot[0], S2.foot[1] == null ? SOLA : S2.foot[1], S2.foot[2] * s) : lado('leg', s, pt)),
    toe: S2.toe ? SIDES.map(s => V(...mir(S2.toe, s))) : null, axis: SIDES.map(s => V(0, 0, -s)) };
}
let KF, LEV;
function prepara() {
  KF = C.keys.map(resolve);
  if (S2.mao) KF.forEach((K, i) => K.hand.forEach((h, j) => { h.addScaledVector(K.fwd, S2.mao[i][0]); h.addScaledVector(K.up, S2.mao[i][2]); h.z += SIDES[j] * S2.mao[i][1]; }));
  LEV = C.lever ? SIDES.map((s, i) => { // dobradiça real: o eixo é perpendicular ao plano pivô–início–topo
    const pv = V(...mir(C.lever.pv, s)), h0 = KF[0].hand[i], h1 = KF[KF.length - 1].hand[i], ax = V().subVectors(h0, pv).cross(V().subVectors(h1, pv)).normalize(); // mesmo sentido (+z) nos dois lados
    return { pv, h0, ax, ang: p => { const a = V().subVectors(h0, pv).normalize(), b = V().subVectors(p, pv).normalize(); return Math.atan2(V().crossVectors(a, b).dot(ax), a.dot(b)); } };
  }) : null;
}
function lerpPose(A, B, f) {
  const L = (a, b) => a.clone().lerp(b, f), n = (a, b) => a + (b - a) * f, Z = k => A[k].map((h, i) => L(h, B[k][i]));
  return { root: L(A.root, B.root), up: L(A.up, B.up), fwd: L(A.fwd, B.fwd), tf: n(A.tf, B.tf), neck: n(A.neck, B.neck), shE: n(A.shE, B.shE), shR: n(A.shR, B.shR), hand: Z('hand'), ep: Z('ep'), kp: Z('kp'), foot: Z('foot'), toe: A.toe, axis: Z('axis') };
}
const pathPose = (p, f) => { if (p.length === 1) return lerpPose(KF[p[0]], KF[p[0]], 0); const x = f * (p.length - 1), i = Math.min(p.length - 2, Math.floor(x)); return lerpPose(KF[p[i]], KF[p[i + 1]], x - i); };

/* ================= equipamento ================= */
const maq = new THREE.Group(); scene.add(maq);
const sh = m => { m.castShadow = m.receiveShadow = true; return m; }, UP = V(0, 1, 0), bracos = [];
const kit = {
  M, get LEV() { return LEV; },
  tubo(a, b, w, h, mat = M.frame, g = maq) { const d = V().subVectors(b, a), L = d.length(), m = sh(new THREE.Mesh(new RoundedBoxGeometry(w, L + w * 0.6, h, 3, Math.min(w, h) * 0.18), mat)); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, d.divideScalar(L)); g.add(m); return m; },
  disco(p, ax, r, len, mat, g = maq) { const m = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 32), mat)); m.position.copy(p); m.quaternion.setFromUnitVectors(UP, ax.clone().normalize()); g.add(m); return m; },
  no(p, x, y, z) { const m = sh(new THREE.Mesh(new RoundedBoxGeometry(x, y, z, 2, 0.01), M.borracha)); m.position.copy(p); maq.add(m); },
  curva(ps, r, mat, g = maq) { g.add(sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ps, false, 'centripetal'), 48, r, 18), mat))); },
  anilha(p, ax, r, e, g = maq) { // perfil torneado: aro, rebaixo e cubo
    const h = e / 2, pr = [[0.026, -h], [r * 0.3, -h], [r * 0.34, -h * 0.55], [r * 0.8, -h * 0.55], [r * 0.85, -h], [r * 0.97, -h], [r, -h * 0.7], [r, h * 0.7], [r * 0.97, h], [r * 0.85, h], [r * 0.8, h * 0.55], [r * 0.34, h * 0.55], [r * 0.3, h], [0.026, h]].map(q => new THREE.Vector2(...q));
    const m = sh(new THREE.Mesh(new THREE.LatheGeometry(pr, 56), M.anilha)); m.position.copy(p); m.quaternion.setFromUnitVectors(UP, ax); g.add(m);
    const a = new THREE.Mesh(new THREE.TorusGeometry(r * 0.905, 0.0035, 8, 56), M.aco); a.rotation.x = Math.PI / 2; a.position.y = h; m.add(a); const b = a.clone(); b.position.y = -h; m.add(b); },
  almofada(c, Y, N, L, W, E) { const q = frameQ(Y, N), g = new THREE.Group(); g.position.copy(c); g.quaternion.copy(q);
    g.add(sh(new THREE.Mesh(new RoundedBoxGeometry(E, L, W, 8, E * 0.46), M.estofado))); const b = sh(new THREE.Mesh(new RoundedBoxGeometry(0.018, L - 0.03, W - 0.03, 3, 0.008), M.borracha)); b.position.x = -E / 2 - 0.004; g.add(b);
    const v = (w, l) => { const s = new THREE.Shape(), r = 0.03, x = w / 2, y = l / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s.getPoints(8).map(p => V(E / 2 - 0.0005, p.y, p.x)); };
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v(W - 0.075, L - 0.075), true, 'centripetal'), 160, 0.0022, 6, true), M.vivo)); maq.add(g); },
  braco(i) { const g = new THREE.Group(), p = LEV[i].pv; g.position.copy(p); maq.add(g); const inner = new THREE.Group(); inner.position.copy(p).negate(); g.add(inner); bracos[i] = g; return inner; },
  pega0: i => KF[0].axis[i]
};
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

let rig, coluna;
function posa(st) {
  const P = st.pose;
  if (LEV) LEV.forEach((L, i) => { const a = L.ang(P.hand[i]); bracos[i].quaternion.setFromAxisAngle(L.ax, a); const q = bracos[i].quaternion; P.hand[i] = V().subVectors(L.h0, L.pv).applyQuaternion(q).add(L.pv); P.axis[i] = kit.pega0(i).clone().applyQuaternion(q); });
  rig.apply(P, S2.corpo);
  uE.value = st.e;
  if (coluna.visible) { const pts = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'].map(n => rig.pos(n)); coluna.geometry.dispose(); coluna.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.006, 8); }
}

/* ================= câmera ================= */
const ALVO = V(-0.2, 0.72, 0), VIEWS = {}; Object.entries(S2.vistas).forEach(([k, v]) => { VIEWS[k] = V(...v).normalize(); });
let vista = S2.vista, anim = null; const PTS = [];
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
document.title = C.title + ' · execução 3D';
$('eyebrow').textContent = C.day; $('title').textContent = C.title; $('sub').textContent = C.sub;
const nm = a => a.map(n => MUSCLE_NAMES[n]).join(', ');
$('legend').innerHTML = '<span><i class="p"></i>' + nm(C.mus[0]) + '</span><span><i class="s"></i>' + nm(C.mus[1] || []) + '</span>';
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, clock = 0, speed = 1;
PH.forEach((p, i) => { const b = document.createElement('button'); b.className = 'ph'; b.style.flexGrow = Math.max(1.3, p.d); b.innerHTML = '<span>' + p.n + '</span><i><b></b></i>'; b.onclick = () => { clock = phaseStart(i) + 0.001; }; $('fases').appendChild(b); });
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
  prepara(); S2.monta(kit);
  // caixa do conjunto nas poses extremas → enquadramento
  const pts = []; [0, KF.length - 1].forEach(k => { posa({ pose: lerpPose(KF[k], KF[k], 0), e: 0 }); Object.keys(rig.b).forEach(b => { if (b !== 'Root') pts.push(rig.pos(b)); }); ['l', 'r'].forEach(l => pts.push(rig.pos('ball_' + l).add(V(0.11, 0, 0)))); pts.push(rig.pos('head').add(V(-0.17, 0.12, 0))); });
  const bb = new THREE.Box3().setFromPoints(pts); bb.getCenter(ALVO); PTS.push(...pts); controls.target.copy(ALVO);
  resize(); addEventListener('resize', resize); renderer.setAnimationLoop(quadro);
  document.body.classList.add('pronto'); window.__t = performance.now();
}).catch(e => { console.error(e); $('aviso').textContent = 'Não foi possível carregar a animação. Verifique a conexão e abra de novo.'; });
window.__demo = { setClock: c => { clock = c; }, pause: () => { playing = false; setPlay(); }, goView: k => goView(k, true), T, PH, phaseStart, get rig() { return rig; }, THREE, camera, controls, scene, MAT, info: () => renderer.info.render };
