/* Corpo do demo3d v2: malha única com esqueleto (GLB) movida por cinemática inversa.
   No arquivo os ossos têm rotação de repouso nula: a rotação "de mundo" de cada osso é a rotação aplicada à pose de repouso. */
import * as THREE from 'three';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const D2R = Math.PI / 180;
const mb = new THREE.Matrix4();
/* rotação que leva o par (a,n) de repouso ao par (A,N): a = direção do osso, n = eixo da dobradiça */
const basis = (a, n) => { const y = a.clone().normalize(), z = n.clone().addScaledVector(y, -n.dot(y)).normalize(); return Q().setFromRotationMatrix(mb.makeBasis(V().crossVectors(y, z), y, z)); };
const mapQ = (a, n, A, N) => basis(A, N).multiply(basis(a, n).invert());
/* repouso (olha para +z, esquerda = +x) → referencial dos exercícios (frente = +x, direita = +z) */
const REST = Q().setFromAxisAngle(V(0, 1, 0), Math.PI / 2);
export const frameQ = (up, fwd) => { const Y = up.clone().normalize(), X = fwd.clone().addScaledVector(Y, -fwd.dot(Y)).normalize(); return Q().setFromRotationMatrix(mb.makeBasis(X, Y, V().crossVectors(X, Y))); };

export function ik(S, T, a, b, pole) {
  const dir = V().subVectors(T, S); let L = dir.length(); dir.divideScalar(L || 1);
  L = Math.min(Math.max(L, Math.abs(a - b) + 1e-3), (a + b) * 0.9985);
  const c = (a * a + L * L - b * b) / (2 * a * L), s = Math.sqrt(Math.max(0, 1 - c * c));
  const p = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  return { M: S.clone().addScaledVector(dir, a * c).addScaledVector(p, a * s), E: S.clone().addScaledVector(dir, L) };
}

export class Rig {
  constructor(gltf, scale) {
    this.root = gltf.scene; this.scale = scale; this.root.scale.setScalar(scale);
    this.b = {}; this.rest = {}; this.wq = {};
    this.root.updateMatrixWorld(true);
    this.root.traverse(o => { if (o.isBone) { this.b[o.name] = o; this.rest[o.name] = o.getWorldPosition(V()); } if (o.isSkinnedMesh) o.frustumCulled = false; });
    const r = this.rest, dir = (a, b) => V().subVectors(r[b], r[a]).normalize(), len = (a, b) => r[a].distanceTo(r[b]);
    // lado 0 = direito (z+ no referencial dos exercícios), 1 = esquerdo
    this.sides = ['r', 'l'].map((s, i) => {
      const n = k => k + '_' + s, S = { s, sg: i ? -1 : 1, n };
      S.ua = len(n('upperarm'), n('lowerarm')); S.fa = len(n('lowerarm'), n('hand')); S.th = len(n('thigh'), n('calf')); S.sh = len(n('calf'), n('foot'));
      S.dua = dir(n('upperarm'), n('lowerarm')); S.dfa = dir(n('lowerarm'), n('hand')); S.nel = V().crossVectors(S.dua, S.dfa).normalize();
      S.dth = dir(n('thigh'), n('calf')); S.dsh = dir(n('calf'), n('foot'));
      S.h = dir(n('hand'), n('middle_01')); S.k = dir(n('pinky_01'), n('index_01')); S.k.addScaledVector(S.h, -S.k.dot(S.h)).normalize();
      S.dor = V().crossVectors(S.k, S.h); S.c = S.dor.y > 0 ? 1 : -1; S.dor.multiplyScalar(S.c);
      S.curl = V().crossVectors(S.h, S.dor.clone().negate()).normalize();
      return S;
    });
  }
  set(name, q) { // rotação de mundo; pais devem ser definidos antes
    const o = this.b[name], pq = this.wq[o.parent.name] || Q(); this.wq[name] = q.clone(); o.quaternion.copy(pq.clone().invert().multiply(q)); return q;
  }
  pos(name) { return this.b[name].getWorldPosition(V()); }
  /* P: pose resolvida; o: ajustes do exercício (pegada, pés) */
  apply(P, o = {}) {
    const { b, rest } = this, k = this.scale;
    const qp = frameQ(P.up, P.fwd).multiply(REST), tilt = Q().setFromAxisAngle(V(0, 0, 1), -P.tf * D2R);
    const qt = frameQ(P.up, P.fwd).multiply(tilt).multiply(REST);
    // "root" dos exercícios fica 4 cm acima da linha dos quadris
    const hip = V().addVectors(rest.thigh_l, rest.thigh_r).multiplyScalar(0.5);
    const off = V().subVectors(rest.pelvis, hip).add(V(0, -0.04, 0)).applyQuaternion(qp);
    this.wq = {}; this.set('Root', Q());
    b.pelvis.position.copy(P.root).add(off).divideScalar(k).sub(b.Root.position);
    this.set('pelvis', qp);
    this.set('spine_01', qp.clone().slerp(qt, 0.34)); this.set('spine_02', qp.clone().slerp(qt, 0.7)); this.set('spine_03', qt);
    const lat = V(1, 0, 0), nk = a => qt.clone().multiply(Q().setFromAxisAngle(lat, (P.neck + a) * D2R));
    this.set('neck_01', nk(o.pescoco || 0)); this.set('head', nk(o.cabeca || 0));
    this.grip = []; this.axis = this.axis || [V(), V()]; this.fore = this.fore || [V(), V()]; this.polo = this.polo || [V(), V()];
    this.sides.forEach((S, i) => {
      const n = S.n, m = i ? 1 : -1; // m: sinal de x no repouso
      let el = (P.shE || 0) * 14 + (o.clavEl || 0); const rt = (P.shR || 0) * 12 + (o.clavRt || 0);
      if (o.clavAuto) { // braço acima da linha do ombro: a escápula acompanha
        const s0 = V(o.clavAuto[0], o.clavAuto[1], -m * o.clavAuto[2]).applyQuaternion(frameQ(P.up, P.fwd).multiply(tilt)).add(P.root), d = V().subVectors(P.hand[i], s0).normalize(), c = d.dot(V(0, 1, 0).applyQuaternion(frameQ(P.up, P.fwd).multiply(tilt)));
        el += Math.max(0, c + 0.1) * 24;
      }
      this.set(n('clavicle'), qt.clone().multiply(Q().setFromEuler(new THREE.Euler(0, m * rt * D2R, m * el * D2R))));
      this.root.updateMatrixWorld(true);
      const sh = this.pos(n('upperarm')), G = P.hand[i], pal = P.palma && P.palma[i]; let A = typeof P.axis[i] === 'function' ? V(0, 0, i ? 1 : -1) : P.axis[i]; // A: eixo da pegada apontando para o lado do polegar
      // mão: eixo da pegada cruza a palma; punho levemente estendido, alinhado ao antebraço
      let wr = G.clone(), hq, a;
      if (pal) { // mão aberta: G é o punho; d = direção dos dedos, n = dorso da mão
        const n0 = pal.n.clone().addScaledVector(pal.d, -pal.n.dot(pal.d)).normalize(), k0 = V().crossVectors(pal.d, n0).multiplyScalar(-1);
        hq = mapQ(S.h, S.dor, pal.d, n0); A = k0;
      } else for (let it = 0; it < 6; it++) {
        a = ik(sh, wr, S.ua, S.fa, P.ep[i]);
        if (typeof P.axis[i] === 'function') A = P.axis[i](V().subVectors(a.E, a.M).normalize());
        const f = V().subVectors(a.E, a.M).normalize(), h = f.clone().addScaledVector(A, -f.dot(A)).normalize();
        const dor = V().crossVectors(A, h).multiplyScalar(S.c), e = (o.wrist == null ? 18 : o.wrist) * D2R;
        h.multiplyScalar(Math.cos(e)).addScaledVector(dor, Math.sin(e)).normalize();
        hq = mapQ(S.h, S.k, h, A);
        const d2 = V().crossVectors(A, h).multiplyScalar(S.c);
        wr = G.clone().addScaledVector(h, -(o.gripH || 0.088)).addScaledVector(d2, (o.gripD || 0.036));
      }
      a = ik(sh, wr, S.ua, S.fa, P.ep[i]);
      this.axis[i].copy(A); this.fore[i].subVectors(a.E, a.M).normalize();
      const du = V().subVectors(a.M, sh).normalize(), df = V().subVectors(a.E, a.M).normalize(), nn = V().crossVectors(du, df).normalize();
      this.set(n('upperarm'), mapQ(S.dua, S.nel, du, nn));
      const fq = this.set(n('lowerarm'), mapQ(S.dfa, S.nel, df, nn));
      // torção do antebraço (pronação) distribuída pelo osso auxiliar
      const rel = fq.clone().invert().multiply(hq), pr = V(rel.x, rel.y, rel.z).dot(S.dfa); let tw = 2 * Math.atan2(pr, rel.w);
      if (tw > Math.PI) tw -= 2 * Math.PI; if (tw < -Math.PI) tw += 2 * Math.PI;
      this.set(n('lowerarm_tw'), fq.clone().multiply(Q().setFromAxisAngle(S.dfa, tw * 0.92)));
      this.twist = this.twist || []; this.twist[i] = tw / D2R;
      this.set(n('hand'), hq);
      if (pal) this.aberta(S, hq); else this.fist(S, hq, o, G);
      // perna
      const fp = P.foot[i]; this.root.updateMatrixWorld(true);
      const l = ik(this.pos(n('thigh')), fp, S.th, S.sh, P.kp[i]);
      const dt = V().subVectors(l.M, this.pos(n('thigh'))).normalize(), ds = V().subVectors(l.E, l.M).normalize(), kn = V().crossVectors(dt, ds).normalize();
      this.set(n('thigh'), mapQ(S.dth, V(1, 0, 0), dt, kn)); this.set(n('calf'), mapQ(S.dsh, V(1, 0, 0), ds, kn));
      const yaw = P.toe ? P.toe[i] : V(1, 0, 0); let pe = frameQ(V(0, 1, 0), yaw);
      const po = V().crossVectors(kn, ds); this.polo[i].copy(po).multiplyScalar(po.dot(P.kp[i]) < 0 ? -1 : 1); // frente da canela
      if (P.solto && P.solto[i] > 0) pe = pe.slerp(frameQ(ds.clone().negate(), this.polo[i]).multiply(Q().setFromAxisAngle(V(0, 0, 1), -P.ank[i] * D2R)), P.solto[i]);
      this.set(n('foot'), pe.multiply(REST));
      this.set(n('ball'), P.ponta && P.ponta[i] ? frameQ(V(0, 1, 0), yaw).multiply(REST).slerp(this.wq[n('foot')], 1 - P.ponta[i]) : this.wq[n('foot')]);
    });
    this.root.updateMatrixWorld(true);
  }
  /* mão aberta e relaxada */
  aberta(S, hq) {
    ['index', 'middle', 'ring', 'pinky'].forEach(f => [1, 2, 3].forEach(q => this.set(S.n(f + '_0' + q), hq)));
    const pol = hq.clone().multiply(Q().setFromAxisAngle(S.h, -S.c * 38 * D2R)); [1, 2, 3].forEach(q => this.set(S.n('thumb_0' + q), pol));
  }
  /* fecha a mão em torno de um cilindro (centro G, eixo S.k): cada falange dobra até encostar, sem atravessar */
  fist(S, hq, o, G) {
    this.root.updateMatrixWorld(true);
    const k = this.scale, u = S.h.clone().applyQuaternion(hq), v = S.dor.clone().negate().applyQuaternion(hq), R = (o.raio || 0.0195);
    const em2 = p => { const d = V().subVectors(p, G); return [d.dot(u), d.dot(v)]; };
    const dist = (p, t, L) => { const ex = Math.cos(t), ey = Math.sin(t), q = Math.min(L, Math.max(0, -(p[0] * ex + p[1] * ey))); return Math.hypot(p[0] + ex * q, p[1] + ey * q); };
    ['index', 'middle', 'ring', 'pinky'].forEach((f, fi) => {
      const j = [1, 2, 3].map(q => S.n(f + '_0' + q)), r0 = j.map(n => this.rest[n]), d0 = V().subVectors(r0[1], r0[0]).normalize();
      const flat = d0.clone().addScaledVector(S.k, -d0.dot(S.k) * 0.85).normalize(), al = Q().setFromUnitVectors(d0, flat);
      const rf = [0.0095, 0.0098, 0.0092, 0.0082][fi], len = [r0[0].distanceTo(r0[1]), r0[1].distanceTo(r0[2]), r0[1].distanceTo(r0[2]) * 0.85];
      const a0 = Math.atan2(flat.dot(S.dor) * -1, flat.dot(S.h)); // ângulo de repouso no plano (h, palma)
      let p = em2(this.pos(j[0])), t = a0; const lim = [95, 105, 75];
      j.forEach((nm, q) => {
        let b = t; const ini = t; for (let a = 0; a <= lim[q]; a += 1.5) { const x = ini + a * D2R; if (dist(p, x, len[q]) < R + rf * (q ? 1 : 1.1) && a > 0) break; b = x; }
        t = b; p = [p[0] + Math.cos(t) * len[q], p[1] + Math.sin(t) * len[q]];
        this.set(nm, hq.clone().multiply(Q().setFromAxisAngle(S.curl, t - a0)).multiply(al));
      });
    });
    // polegar: passa por baixo da pegada e fecha pela frente
    const w = S.k.clone().applyQuaternion(hq), rt = R + 0.0105, alvo = (a, b, c) => G.clone().addScaledVector(u, a * rt).addScaledVector(v, b * rt).addScaledVector(w, c);
    const T = [alvo(-1.25, 0.25, 0.043), alvo(-0.55, 1.05, 0.036), alvo(0.45, 1.1, 0.02)];
    ['thumb_01', 'thumb_02', 'thumb_03'].forEach((nm, q) => {
      this.root.updateMatrixWorld(true); const n = S.n(nm), c = S.n('thumb_0' + (q + 2)), a = this.rest[n], d = (q < 2 ? V().subVectors(this.rest[c], a) : V().subVectors(a, this.rest[S.n('thumb_02')])).normalize();
      const cur = d.clone().applyQuaternion(hq), D = T[q].sub(this.pos(n)).normalize(); this.set(n, Q().setFromUnitVectors(cur, D).multiply(hq));
    });
  }
}
