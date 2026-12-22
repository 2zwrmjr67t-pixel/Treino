/* Kit de equipamentos do demo3d v2: mesma interface usada em ../exercises.js (box, beam, stack, lever…), com peças de acabamento de academia. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { V, frameQ } from './rig.js';
const UP = V(0, 1, 0), D2R = Math.PI / 180, VV = a => Array.isArray(a) ? V(...a) : a.clone();
const COSTA = 0.086, PEITO = 0.156, TRASEIRO = 0.112; // distância do eixo do corpo até a pele, medida no modelo

/* ctx: { scene, M, R, KF, LEV, SIDES, corpo, frame(k), S2 } */
export function criaKit(ctx) {
  const { scene, M, R, SIDES, S2 } = ctx, maq = new THREE.Group(), dyn = [], bracos = [], torres = [], pads = []; scene.add(maq);
  const sh = m => { m.castShadow = m.receiveShadow = true; return m; };
  const MM = { ...M, pad: M.estofado, steel: M.aco, plate: M.anilha, lever: M.braco, matf: M.tapete, rope: M.corda, cable: M.cabo };
  const dir = (a, b) => V().subVectors(b, a).normalize();
  const entre = (m, a, b) => { const d = V().subVectors(b, a), L = d.length() || 1e-6; m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, d.divideScalar(L)); m.scale.set(1, L, 1); };
  const haste = (r, mat, seg = 14) => { const m = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, seg), mat)); maq.add(m); return m; };
  /* pontas de coluna que tocavam o estofado antigo seguem o estofado novo */
  const encaixa = p => { pads.forEach(q => { if (Math.abs(p.x - q.x) < q.w && Math.abs(p.z - q.z) < q.d && p.y > q.y0 - 0.07 && p.y < q.y0 + 0.09) p.y = q.y1 + 0.004; }); return p; };
  const k = {
    M: MM, V, R, D2R, maq, bracos, dyn: fn => dyn.push(fn),
    get KF() { return ctx.KF; }, get LEV() { return ctx.LEV; },
    atualiza() { dyn.forEach(f => f()); torres.forEach(t => { const L = t.cabos.reduce((a, c) => Math.max(a, c()), 0); t.g.position.y = Math.min(0.7, Math.max(0, L)); }); },
    frame: i => ctx.frame(i),
    /* ---------- peças básicas ---------- */
    tubo(a, b, w, h, mat = M.frame, g = maq) { const d = V().subVectors(b, a), L = d.length(), m = sh(new THREE.Mesh(new RoundedBoxGeometry(w, L + w * 0.6, h, 3, Math.min(w, h) * 0.18), mat)); m.position.copy(a).add(b).multiplyScalar(0.5); d.divideScalar(L || 1); m.quaternion.copy(Math.abs(d.z) > 0.9 ? new THREE.Quaternion().setFromUnitVectors(UP, d) : frameQ(d, Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0))); g.add(m); return m; },
    disco(p, ax, r, len, mat, g = maq) { const m = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 32), mat)); m.position.copy(p); m.quaternion.setFromUnitVectors(UP, ax.clone().normalize()); g.add(m); return m; },
    no(p, x, y, z) { const m = sh(new THREE.Mesh(new RoundedBoxGeometry(x, y, z, 2, 0.01), M.borracha)); m.position.copy(p); maq.add(m); },
    curva(ps, r, mat, g = maq) { const m = sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ps, false, 'centripetal'), 48, r, 18), mat)); g.add(m); return m; },
    anilha(p, ax, r, e, g = maq) { // perfil torneado: aro, rebaixo e cubo
      const h = e / 2, pr = [[0.026, -h], [r * 0.3, -h], [r * 0.34, -h * 0.55], [r * 0.8, -h * 0.55], [r * 0.85, -h], [r * 0.97, -h], [r, -h * 0.7], [r, h * 0.7], [r * 0.97, h], [r * 0.85, h], [r * 0.8, h * 0.55], [r * 0.34, h * 0.55], [r * 0.3, h], [0.026, h]].map(q => new THREE.Vector2(...q));
      const m = sh(new THREE.Mesh(new THREE.LatheGeometry(pr, 48), M.anilha)); m.position.copy(p); m.quaternion.setFromUnitVectors(UP, ax); g.add(m);
      const a = new THREE.Mesh(new THREE.TorusGeometry(r * 0.905, 0.0035, 8, 48), M.aco); a.rotation.x = Math.PI / 2; a.position.y = h; m.add(a); const b = a.clone(); b.position.y = -h; m.add(b); return m; },
    almofada(c, Y, N, L, W, E) { const q = frameQ(Y, N), g = new THREE.Group(); g.position.copy(c); g.quaternion.copy(q);
      g.add(sh(new THREE.Mesh(new RoundedBoxGeometry(E, L, W, 8, E * 0.46), M.estofado))); const b = sh(new THREE.Mesh(new RoundedBoxGeometry(0.018, L - 0.03, W - 0.03, 3, 0.008), M.borracha)); b.position.x = -E / 2 - 0.004; g.add(b);
      const v = (w, l) => { const s = new THREE.Shape(), r = Math.min(0.03, w / 3, l / 3), x = w / 2, y = l / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s.getPoints(8).map(p => V(E / 2 - 0.0005, p.y, p.x)); };
      if (L > 0.2 && W > 0.2) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v(W - 0.075, L - 0.075), true, 'centripetal'), 160, 0.0022, 6, true), M.vivo)); maq.add(g); return g; },
    braco(i) { const g = new THREE.Group(), p = ctx.LEV[i].pv; g.position.copy(p); maq.add(g); const inner = new THREE.Group(); inner.position.copy(p).negate(); g.add(inner); bracos[i] = g; return inner; },
    pega0: i => { const a = ctx.KF[0].axis[i]; return typeof a === 'function' ? R.eixo[i].clone() : a; },
    /* ---------- interface de exercises.js ---------- */
    box(c, s, mat = M.frame) {
      c = VV(c); if (mat === M.tapete) c.y = 0.001 - s[1] / 2;
      if (mat !== M.estofado) { const m = sh(new THREE.Mesh(new RoundedBoxGeometry(s[0], s[1], s[2], 3, Math.min(0.012, s[0] / 2.1, s[1] / 2.1, s[2] / 2.1)), mat)); m.position.copy(c); maq.add(m); return m; }
      const F = ctx.frame(0), up = V(0, 1, 0).applyQuaternion(F.qt), fw = V(1, 0, 0).applyQuaternion(F.qt), e = 0.075; let topo = c.y + s[1] / 2;
      if (c.y < F.o.y && Math.abs(c.x - F.o.x) < s[0] / 2 + 0.2 && s[0] > 0.2) { const t = F.o.y - (up.y > 0.4 ? TRASEIRO : fw.y > 0 ? COSTA - 0.004 : PEITO - 0.012); if (Math.abs(t - topo) < 0.09) topo = t; }
      if (S2.topo != null && s[0] > 0.2) topo = S2.topo;
      if (c.y > F.o.y && s[0] < 0.2 && up.y > 0.4) topo = Math.max(topo, F.o.y + 0.074 + e); // apoio sobre as coxas
      const y0 = c.y - s[1] / 2; pads.push({ x: c.x, z: c.z, w: s[0] / 2, d: s[2] / 2, y0, y1: topo - e - 0.01 });
      return k.almofada(V(c.x, topo - e / 2, c.z), V(1, 0, 0), UP, s[0], s[2], e);
    },
    boxF(F, w, lp, s, mat = M.estofado) {
      const q = w === 't' ? F.qt : F.qp, X = V(1, 0, 0).applyQuaternion(q), Y = V(0, 1, 0).applyQuaternion(q), tr = lp[0] < 0, x = tr ? -COSTA - s[0] / 2 + 0.004 : PEITO + s[0] / 2 - 0.006;
      const p = V(x, lp[1], lp[2]).applyQuaternion(q).add(F.o), n = tr ? X : X.clone().negate(), a = p.clone().addScaledVector(n, -s[0] / 2 - 0.03);
      k.almofada(p, Y, n, s[1], s[2], s[0]); k.tubo(a.clone().addScaledVector(Y, -s[1] * 0.4), a.clone().addScaledVector(Y, s[1] * 0.4), 0.045, 0.06); return p;
    },
    ptF(F, w, lp) { let x = lp[0]; if (w === 't' && Math.abs(x) >= 0.19 && Math.abs(x) < 0.25) x = x < 0 ? -0.195 : 0.255; return V(x, lp[1], lp[2]).applyQuaternion(w === 't' ? F.qt : F.qp).add(F.o); },
    beam(a, b, r = 0.025, mat = M.frame) { a = encaixa(VV(a)); b = encaixa(VV(b)); if (mat === M.aco) { const m = haste(r, mat, 20); entre(m, a, b); return m; } const w = Math.max(0.036, r * 2 + 0.006); return k.tubo(a, b, w, w, mat); },
    rails(x0, x1, z = 0.26, y = 0.03) { k.tubo(V(x0, 0.045, 0), V(x1, 0.045, 0), 0.07, 0.07); [x0, x1].forEach(x => { k.tubo(V(x, 0.042, -z), V(x, 0.042, z), 0.07, 0.065); [-1, 1].forEach(s => k.no(V(x, 0.02, s * z), 0.09, 0.04, 0.08)); }); },
    assento({ x0, x1, top, w, back, backLen }) {
      x1 = Math.min(x1, Math.max(0.2, Math.min(R.kn[0].x, R.kn[1].x) - 0.115)); // borda do assento antes da dobra do joelho
      const xm = (x0 + x1) / 2; k.box([xm, top - 0.04, 0], [x1 - x0, 0.08, w], M.estofado); const y = pads[pads.length - 1].y1;
      k.tubo(V(x0 + 0.05, y - 0.02, 0), V(x1 - 0.05, y - 0.02, 0), 0.05, 0.07); k.tubo(V(xm, 0.05, 0), V(xm, y - 0.03, 0), 0.075, 0.075); k.rails(x0 - 0.16, x1 - 0.06);
      if (back && S2.encosto !== false) { const F = ctx.frame(0); k.boxF(F, 't', [-0.155, backLen / 2 + 0.03, 0], [0.075, backLen - 0.04, 0.32]); const a = k.ptF(F, 't', [-0.2, 0.34, 0]); k.tubo(a, V(x0 - 0.1, 0.06, 0), 0.055, 0.06); k.tubo(k.ptF(F, 't', [-0.2, 0.12, 0]), V(x0 + 0.08, y - 0.02, 0), 0.045, 0.05); }
    },
    /* punhos laterais do assento: ficam onde a mão está */
    pegadores() { [0, 1].forEach(i => { const p = R.grip[i].clone(), a = R.eixo[i].clone(), s = SIDES[i]; k.disco(p.clone().addScaledVector(a, -0.005), a, 0.0195, 0.13, M.borracha); const f = p.clone().addScaledVector(a, 0.075), t = p.clone().addScaledVector(a, -0.085); k.disco(f, a, 0.023, 0.012, M.aco);
      k.curva([p.clone().addScaledVector(a, -0.05), t.clone().addScaledVector(a, -0.02), t.clone().add(V(-0.03, -0.05, 0)), V(t.x - 0.02, pads.length ? pads[0].y1 - 0.02 : 0.3, 0.2 * s), V(t.x, pads.length ? pads[0].y1 - 0.02 : 0.3, 0.02 * s)], 0.0165, M.frame); }); },
    /* empunhadura fixa no lugar exato da mão, ligada à estrutura no ponto dado */
    empunha(onde) { [0, 1].forEach(i => { const s = SIDES[i], b = VV(onde(s)), p = R.grip[i].clone(), a = R.eixo[i].clone(), e = [1, -1].map(q => p.clone().addScaledVector(a, 0.075 * q)).sort((u, v) => u.distanceTo(b) - v.distanceTo(b)); k.disco(p, a, 0.0195, 0.15, M.borracha); k.disco(e[1], a, 0.023, 0.012, M.aco); const c = e[0].clone().add(e[0].clone().sub(p).multiplyScalar(0.35)); k.curva([p, e[0], c, b], 0.0155, M.frame); }); },
    pulley(p, ax) { p = VV(p); const z = ax ? VV(ax) : V(0, 0, 1), g = new THREE.Group(); g.position.copy(p); g.quaternion.setFromUnitVectors(UP, z); maq.add(g);
      const pr = [[0.008, -0.011], [0.046, -0.011], [0.036, 0], [0.046, 0.011], [0.008, 0.011]].map(q => new THREE.Vector2(...q)); g.add(sh(new THREE.Mesh(new THREE.LatheGeometry(pr, 36), M.anilhaB)));
      [-1, 1].forEach(s => { const c = sh(new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.006, 0.05, 2, 0.003), M.frame)); c.position.set(0, 0.018 * s, 0); g.add(c); }); const e = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.05, 16), M.aco)); g.add(e); return g; },
    /* torre de placas: a parte selecionada sobe com o cabo */
    stack(x, z, h = 2.1, w = 0.32) {
      const wi = Math.max(0.26, w); [-1, 1].forEach(s => { k.tubo(V(x, 0.04, z + s * wi / 2), V(x, h, z + s * wi / 2), 0.06, 0.045); k.disco(V(x, h / 2, z + s * 0.055), UP, 0.009, h - 0.06, M.aco); });
      k.tubo(V(x, h, z - wi / 2), V(x, h, z + wi / 2), 0.06, 0.06); k.tubo(V(x, 0.05, z - wi / 2 - 0.03), V(x, 0.05, z + wi / 2 + 0.03), 0.09, 0.08); k.tubo(V(x - 0.2, 0.04, z), V(x + 0.2, 0.04, z), 0.08, 0.07);
      const g = new THREE.Group(); maq.add(g); const n = 14, e = 0.032, pw = wi - 0.075;
      for (let i = 0; i < n; i++) { const m = sh(new THREE.Mesh(new RoundedBoxGeometry(0.11, e - 0.004, pw, 2, 0.004), i % 2 ? M.anilha : M.anilhaB)); m.position.set(x, 0.115 + i * e, z); (i >= n - 6 ? g : maq).add(m); }
      const cab = sh(new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.04, pw, 2, 0.006), M.braco)); cab.position.set(x, 0.115 + n * e + 0.006, z); g.add(cab);
      torres.push({ x, z, g, cabos: [] });
    },
    matFloor(x0, x1, w = 0.62) { const m = sh(new THREE.Mesh(new RoundedBoxGeometry(x1 - x0, 0.016, w, 3, 0.007), M.tapete)); m.position.set((x0 + x1) / 2, -0.007, 0); maq.add(m); [-1, 1].forEach(s => { const l = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 - 0.08, 0.0012, 0.004), M.estofado); l.position.set((x0 + x1) / 2, 0.0012, s * (w / 2 - 0.04)); maq.add(l); }); },
    cable(a, B) { const m = haste(0.0042, M.cabo, 8), b = typeof B === 'function' ? B : () => VV(B); dyn.push(() => entre(m, a(), b())); const p = b(), L0 = a().distanceTo(p); let t = null; torres.forEach(q => { const d = Math.hypot(q.x - p.x, q.z - p.z); if (!t || d < t.d) t = { q, d }; }); if (t) t.q.cabos.push(() => a().distanceTo(b()) - L0); return m; },
    link(a, b, r = 0.022, mat = M.frame) {
      if (mat === M.corda) { // corda: desce do mosquetão, atravessa a mão e termina no nó
        const i = Math.abs(b().z - R.grip[0].z) < 1e-6 ? 0 : 1, m = sh(new THREE.Mesh(new THREE.BufferGeometry(), mat)); maq.add(m); const n1 = sh(new THREE.Mesh(new THREE.SphereGeometry(0.027, 20, 14), M.borracha)); maq.add(n1);
        dyn.push(() => { const A = R.eixo[i], G = R.grip[i], f = G.clone().addScaledVector(A, -0.075), c = G.clone().addScaledVector(A, 0.06), j = a(); m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([j, j.clone().lerp(c, 0.55).add(V(0, -0.01, 0)), c, G.clone(), f], false, 'centripetal'), 24, 0.0145, 10); n1.position.copy(f); }); return m; }
      const m = haste(r, mat, 18); dyn.push(() => entre(m, a(), b())); return m; },
    padAt(P, ax, len = 0.3, r = 0.05, mat = M.estofado) {
      let m; if (mat === M.anilha) { m = k.anilha(V(), UP, r, len); } else if (mat === M.estofado) { m = new THREE.Group(); const c = Math.min(0.016, len / 4), pr = [[0, -len / 2], [r - c, -len / 2], [r - c * 0.3, -len / 2 + c * 0.3], [r, -len / 2 + c], [r, len / 2 - c], [r - c * 0.3, len / 2 - c * 0.3], [r - c, len / 2], [0, len / 2]].map(q => new THREE.Vector2(...q)); m.add(sh(new THREE.Mesh(new THREE.LatheGeometry(pr, 32), mat))); [-1, 1].forEach(s => { const e = sh(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.008, 20), M.aco)); e.position.y = s * (len / 2 + 0.003); m.add(e); }); maq.add(m); } else { m = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 28), mat)); maq.add(m); }
      dyn.push(() => { m.position.copy(P()); m.quaternion.setFromUnitVectors(UP, ax().normalize()); }); return m; },
    plateAt(P, Qf, s, mat = M.frame, rad = 0.012) { const m = sh(new THREE.Mesh(new RoundedBoxGeometry(s[0], s[1], s[2], 3, Math.min(rad, s[1] / 2.1)), mat)); maq.add(m); dyn.push(() => { m.position.copy(P()); m.quaternion.copy(Qf()); }); return m; },
    dumbbell(i, _, t = 1) {
      const g = new THREE.Group(); maq.add(g); const c = (r, l, mat, y) => { const m = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 32), mat)); m.position.y = y; g.add(m); };
      c(0.0165, 0.2, M.aco, 0); const r = 0.058 * t + 0.004, L = 0.07 * t + 0.01, pr = [[0, -L / 2], [r * 0.8, -L / 2], [r, -L / 2 + 0.012], [r, L / 2 - 0.012], [r * 0.8, L / 2], [0, L / 2]].map(q => new THREE.Vector2(...q));
      [-1, 1].forEach(s => { const m = sh(new THREE.Mesh(new THREE.LatheGeometry(pr, 40), M.anilhaB)); m.position.y = s * (0.064 + L / 2); g.add(m); c(r * 0.5, 0.004, M.aco, s * (0.064 + L + 0.001)); c(0.026, 0.008, M.aco, s * 0.061); });
      dyn.push(() => { g.position.copy(R.grip[i]); g.quaternion.setFromUnitVectors(UP, R.eixo[i]); }); return g; },
    bar(len = 1.2, pl = 0, ez = false) {
      if (!pl) len = Math.max(len, R.grip[0].distanceTo(R.grip[1]) + 0.13); // a barra sempre passa das mãos
      const g = new THREE.Group(); maq.add(g); const c = (r, l, mat, y) => { const m = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 28), mat)); m.position.y = y; g.add(m); };
      if (ez) { const w = [[-0.36, 0], [-0.27, 0], [-0.235, 0], [-0.14, 0.028], [-0.07, 0], [0.07, 0], [0.14, 0.028], [0.235, 0], [0.27, 0], [0.36, 0]].map(([y, x]) => V(x - 0.012, y, 0)); g.add(sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(w, false, 'centripetal'), 80, 0.0155, 16), M.aco))); [-1, 1].forEach(s => c(0.0155, len / 2 - 0.36, M.aco, s * (len / 2 + 0.36) / 2)); } else c(0.0155, len, M.aco, 0);
      if (pl) [-1, 1].forEach(s => { k.anilha(V(0, s * (len / 2 - 0.1), 0), V(0, s, 0), pl, 0.032, g); if (pl > 0.13) k.anilha(V(0, s * (len / 2 - 0.064), 0), V(0, s, 0), pl, 0.032, g); c(0.024, 0.02, M.aco, s * (len / 2 - 0.035)); c(0.023, 0.012, M.aco, s * (len / 2 - 0.13)); });
      dyn.push(() => { g.position.copy(k.gripMid()); g.quaternion.copy(frameQ(V().subVectors(R.grip[0], R.grip[1]).normalize(), R.fore[0])); }); return g; },
    /* puxador em D com cinta */
    handle(i, _, len = 0.14) { const g = new THREE.Group(); maq.add(g); const m = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.0195, 0.0195, len, 24), M.borracha)); g.add(m); [-1, 1].forEach(s => { const e = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.01, 24), M.aco)); e.position.y = s * len / 2; g.add(e); }); dyn.push(() => { g.position.copy(R.grip[i]); g.quaternion.setFromUnitVectors(UP, R.eixo[i]); }); return g; },
    /* cabo com puxador individual: a cinta em V liga as pontas da pegada ao mosquetão */
    puxador(i, B) { k.handle(i, null, 0.13); const b = VV(B), J = () => R.grip[i].clone().addScaledVector(dir(R.grip[i], b), 0.13); [-1, 1].forEach(s => k.link(() => R.grip[i].clone().addScaledVector(R.eixo[i], 0.062 * s), J, 0.004, M.borracha)); k.cable(J, B); },
    /* braço articulado com dobradiça real: o: { mont: x da torre, horn: direção do pino de carga } */
    lever(i, o = {}) {
      const L = ctx.LEV[i], s = SIDES[i], g = k.braco(i), p = L.pv, ax = L.ax.clone().multiplyScalar(L.ax.z < 0 ? -1 : 1), h = L.h0, hAx = k.pega0(i), c = S2.braco || {}, sg = c.lado || 1;
      k.disco(p.clone().addScaledVector(ax, 0.04 * s), ax, 0.03, 0.2, M.aco); k.disco(p, ax, 0.056, 0.09, M.braco, g);
      const fora = h.clone().addScaledVector(hAx, -0.13 * sg), d = V().subVectors(fora, p), up = V().crossVectors(ax, d).normalize().multiplyScalar(c.arco == null ? 1 : c.arco);
      k.curva([p, p.clone().addScaledVector(d, 0.3).addScaledVector(up, 0.07), p.clone().addScaledVector(d, 0.65).addScaledVector(up, 0.085), p.clone().addScaledVector(d, 0.94).addScaledVector(up, 0.03), fora], 0.027, M.braco, g);
      k.disco(fora, hAx, 0.035, 0.07, M.braco, g); k.disco(h.clone().addScaledVector(hAx, -0.01 * sg), hAx, 0.0165, 0.24, M.aco, g); k.disco(h, hAx, 0.0195, 0.15, M.borracha, g); k.disco(h.clone().addScaledVector(hAx, 0.11 * sg), hAx, 0.024, 0.012, M.aco, g);
      const q = p.clone().add(V(...(c.horn || [-0.2, 0.1, 0]))), z = V(0, 0, s); k.tubo(p, q, 0.045, 0.045, M.braco, g); k.disco(q.clone().addScaledVector(z, 0.08), z, 0.023, 0.22, M.aco, g);
      const r = c.r || 0.2; k.anilha(q.clone().addScaledVector(z, 0.055), z, r, 0.04, g); k.anilha(q.clone().addScaledVector(z, 0.098), z, r, 0.04, g); k.disco(q.clone().addScaledVector(z, 0.13), z, 0.034, 0.016, M.aco, g);
    },
    gripMid: () => R.grip[0].clone().add(R.grip[1]).multiplyScalar(0.5),
    /* triângulo de pegada neutra: duas empunhaduras paralelas e chapas até o mosquetão */
    triangulo(B) { const b = VV(B), J = () => { const m = k.gripMid(); return m.addScaledVector(dir(m, b), 0.13); }; [0, 1].forEach(i => { k.handle(i, null, 0.13); [-1, 1].forEach(s => k.link(() => R.grip[i].clone().addScaledVector(R.eixo[i], 0.06 * s), J, 0.007, M.aco)); }); k.cable(J, B); },
    axis: { hammer: i => R.eixo[i], lat: () => V(0, 0, 1), fwdT: i => R.eixo[i], latT: () => V(0, 0, 1), upT: i => R.eixo[i], x: () => V(1, 0, 0), y: () => V(0, 1, 0) }
  };
  return k;
}
