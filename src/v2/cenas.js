/* Equipamentos e ajustes do demo3d v2. A cinemática (keyframes, fases, textos) continua em ../exercises.js. */
import * as THREE from 'three';
import { V } from './rig.js';

export const CENAS = {
  supinc: {
    subir: 0.045,                         // leva o corpo ao encosto (tronco do modelo é mais curto que o do manequim antigo)
    mao: [[0.14, 0.07, -0.06], [0.14, 0, -0.04]],                   // os keyframes miram o punho; aqui a pegada fica no centro da mão
    keys: [{ ep: { t: [-0.6, -0.62, 0.6] } }, { ep: { t: [-0.3, -1, 0.8] } }], // cotovelos a ~45–60° do tronco, como no texto
    foot: [0.80, null, 0.2], toe: [1, 0, 0.2],
    corpo: { pescoco: -22, cabeca: -6, clavEl: -3, clavRt: -10, wrist: 16, gripD: 0.041 },
    vistas: { tq: [0.72, 0.46, 0.8], lat: [0.03, 0.1, 1], pos: [-0.62, 0.9, 0.0], fr: [1, 0.42, 0.04] },
    quadro: { fr: [[-0.79, 1.5, 0.62], [-0.79, 1.5, -0.62]], pos: [[-0.6, 1.3, 0.62], [-0.6, 1.3, -0.62], [-0.79, 1.56, 0]] }, // pontos extras que precisam caber em cada vista
    vista: 'tq',
    monta(k) {
      const { M, tubo, disco, almofada, no } = k, U = V(-0.866, 0.5, 0), F = V(0.5, 0.866, 0), R = V(0.25, 0.555, 0);
      const pt = (u, f, z = 0) => R.clone().addScaledVector(U, u).addScaledVector(F, f).setZ(z);
      // encosto e assento
      almofada(pt(0.475, -0.1175), U, F, 0.95, 0.29, 0.075);
      almofada(V(0.315, 0.425, 0), V(1, 0.1, 0), V(-0.1, 1, 0), 0.36, 0.34, 0.075);
      tubo(pt(0.12, -0.185), pt(0.86, -0.185), 0.05, 0.07, M.frame);
      tubo(V(0.2, 0.366, 0), V(0.44, 0.39, 0), 0.05, 0.06, M.frame);
      // base e coluna do banco
      tubo(V(-1.12, 0.045, 0), V(0.5, 0.045, 0), 0.08, 0.07);
      [0.46, -1.08].forEach((x, i) => tubo(V(x, 0.04, i ? -0.56 : -0.27), V(x, 0.04, i ? 0.56 : 0.27), 0.08, 0.07));
      [0.46, -1.08].forEach((x, i) => [-1, 1].forEach(s => no(V(x, 0.02, s * (i ? 0.56 : 0.27)), 0.1, 0.04, 0.085)));
      tubo(V(0.33, 0.05, 0), V(0.33, 0.38, 0), 0.075, 0.075);
      tubo(V(-0.22, 0.05, 0), pt(0.42, -0.2), 0.06, 0.06);
      tubo(V(-0.5, 0.05, 0), pt(0.72, -0.2), 0.045, 0.045, M.aco);
      // torre: montantes inclinados, travessas e mancais
      const piv = k.LEV.map(l => l.pv);
      [0, 1].forEach(i => { const s = i ? -1 : 1, z = 0.4 * s;
        tubo(V(-1.08, 0.05, z), V(-0.79, 1.56, z), 0.08, 0.075);
        tubo(V(-0.55, 0.05, 0.05 * s), V(-0.93, 0.78, z), 0.05, 0.05);
      });
      tubo(V(-0.79, 1.53, -0.44), V(-0.79, 1.53, 0.44), 0.08, 0.08); tubo(V(-0.99, 0.55, -0.4), V(-0.99, 0.55, 0.4), 0.05, 0.06);
      // suporte de anilhas reserva
      [0, 1].forEach(i => { const s = i ? -1 : 1; disco(V(-1.0, 0.45, 0.49 * s), V(0, 0, 1), 0.017, 0.16, M.aco); k.anilha(V(-1.0, 0.45, 0.475 * s), V(0, 0, s), 0.17, 0.035); });
      // braços: giram de verdade em torno do pivô
      [0, 1].forEach(i => {
        const L = k.LEV[i], s = i ? -1 : 1, g = k.braco(i), p = piv[i], ax = L.ax, h = L.h0, hAx = k.pega0(i); // eixo da pegada, para dentro
        disco(p.clone().addScaledVector(ax, -0.03 * s), ax, 0.034, 0.24, M.aco); // eixo fixo
        disco(p, ax, 0.062, 0.1, M.braco, g); disco(p.clone().addScaledVector(ax, 0.055 * s), ax, 0.04, 0.014, M.aco, g);
        const fora = h.clone().addScaledVector(hAx, -0.135), d = V().subVectors(fora, p), up = V().crossVectors(ax, d).normalize(); if (up.y < 0) up.negate();
        const c1 = p.clone().addScaledVector(d, 0.6).addScaledVector(up, 0.11), c2 = p.clone().addScaledVector(d, 0.93).addScaledVector(up, 0.03);
        k.curva([p, p.clone().addScaledVector(d, 0.3).addScaledVector(up, 0.085), c1, c2, fora], 0.03, M.braco, g);
        disco(fora, hAx, 0.038, 0.075, M.braco, g);
        disco(h.clone().addScaledVector(hAx, -0.01), hAx, 0.0165, 0.25, M.aco, g);
        disco(h.clone().addScaledVector(hAx, 0.004), hAx, 0.0195, 0.15, M.borracha, g);
        disco(h.clone().addScaledVector(hAx, 0.115), hAx, 0.024, 0.012, M.aco, g);
        // pino de carga à frente do pivô: subir a pegada levanta as anilhas
        const q = p.clone().addScaledVector(d, 0.2).addScaledVector(up, -0.17), o = V(0, 0, s);
        tubo(p, q, 0.05, 0.05, M.braco, g); disco(q.clone().addScaledVector(o, 0.08), o, 0.024, 0.26, M.aco, g);
        k.anilha(q.clone().addScaledVector(o, 0.055), o, 0.225, 0.042, g); k.anilha(q.clone().addScaledVector(o, 0.1), o, 0.225, 0.042, g);
        disco(q.clone().addScaledVector(o, 0.132), o, 0.036, 0.018, M.aco, g);
      });
    }
  },
  /* ---------- demais exercícios: só o que difere do padrão ----------
     pega: 'pron' | 'sup' | 'neutra' | [x,y,z] (eixo da pegada, para o polegar; z espelhado) · palma: mão aberta { d: dedos, n: dorso } */
  ext: { pega: [1, 0, 0] },
  extu: { pega: [1, 0, 0], lado: [1, 2] },
  ht: { pega: [0, 0, -1], tras: false, vistas: { tq: [0.45, 0.42, 1] }, base: { grip: { p: [0.196, 0.0, 0.29] }, ep: [-0.3, 0.3, 1] }, caixa: [[-0.95, 0, 0]],
    eq(k) {
      const { V, M, R, tubo } = k;
      k.almofada(V(-0.75, 0.4175, 0), V(1, 0, 0), V(0, 1, 0), 0.6, 0.5, 0.075); [-0.92, -0.52].forEach(x => tubo(V(x, 0.05, 0), V(x, 0.36, 0), 0.065, 0.065)); k.rails(-1.0, 0.78, 0.33);
      const rolo = () => V(0.196, 0, 0).applyQuaternion(R.F.qp).add(R.F.o); k.padAt(rolo, () => V(0, 0, 1), 0.44, 0.055); k.link(() => rolo().setZ(-0.36), () => rolo().setZ(0.36), 0.0165, M.steel);
      [-1, 1].forEach(s => { k.link(() => rolo().setZ(0.36 * s), () => V(0.72, 0.2, 0.36 * s), 0.022, M.lever); tubo(V(0.72, 0.05, 0.33 * s), V(0.72, 0.2, 0.33 * s), 0.055, 0.05); k.disco(V(0.72, 0.2, 0.36 * s), V(0, 0, 1), 0.035, 0.06, M.steel);
        k.link(() => V(0.72, 0.2, 0.36 * s), () => { const a = rolo().setZ(0.36 * s); return a.lerp(V(0.72, 0.2, 0.36 * s), 0.35); }, 0.028, M.lever); k.padAt(() => { const a = rolo().setZ(0.36 * s); return a.lerp(V(0.72, 0.2, 0.36 * s), 0.35).add(V(0, 0, 0.06 * s)); }, () => V(0, 0, 1), 0.045, 0.15, M.plate); });
    } },
  kick: { pega: [0, 0, -1], lado: 'r' },
  flexs: { pega: [1, 0, 0], tras: false, vistas: { tq: [0.62, 0.16, 1] } },
  pant: { pega: [1, 0, 0], tras: false, vistas: { tq: [0.35, 0.12, 1], pos: [-1, 0.5, 0.5] }, base: { arm: [0.1, 0.47, 0.29] },
    eq(k) {
      const { V, M, R, tubo } = k, F = k.frame(0);
      k.box([0.12, 0.46, 0], [0.42, 0.08, 0.4], M.pad); k.boxF(F, 't', [-0.16, 0.36, 0], [0.075, 0.66, 0.38]); tubo(k.ptF(F, 't', [-0.2, 0.4, 0]), V(-0.34, 0.06, 0), 0.055, 0.06); tubo(V(0.1, 0.05, 0), V(0.1, 0.42, 0), 0.075, 0.075); k.rails(-0.42, 1.2, 0.3); k.pegadores();
      // plataforma giratória: gira com a sola, em torno do eixo do tornozelo
      const sola = () => V(0.105, -0.1, 0).applyQuaternion(R.fq[0]).add(R.an[0]).setZ(0), Q = () => R.fq[0];
      k.plateAt(() => sola().add(V(0, -0.012, 0).applyQuaternion(R.fq[0])), Q, [0.17, 0.03, 0.42], M.frame); [-1, 0, 1].forEach(i => k.plateAt(() => sola().add(V(0.045 * i, 0.003, 0).applyQuaternion(R.fq[0])), Q, [0.012, 0.006, 0.4], M.steel, 0.002));
      [-1, 1].forEach(s => { k.link(() => sola().setZ(0.215 * s), () => R.an[0].clone().setZ(0.235 * s), 0.02, M.lever); k.padAt(() => R.an[0].clone().setZ(0.25 * s), () => V(0, 0, 1), 0.05, 0.036, M.steel); const a = R.an[0]; tubo(V(1.12, 0.05, 0.28 * s), V(a.x + 0.02, a.y, 0.28 * s), 0.05, 0.045); });
    } },
  flexd: { pega: [0, 1, 0], topo: 0.507, keys: [{ leg: [-0.92, 0.655, 0.1] }, { leg: [-0.77, 1.0, 0.1] }, { leg: [-0.38, 1.05, 0.1] }] },
  abd: { pega: [1, 0, 0], tras: false, vistas: { tq: [0.35, 0.34, 1], pos: [-1, 0.34, 0.6] }, base: { arm: [0.05, 0.5, 0.3] } },
  abdi: { pega: [1, 0, 0], encosto: false, base: { arm: [0.12, 0.54, 0.33] } },
  adu: { pega: [1, 0, 0], base: { arm: [0.05, 0.5, 0.3] }, vistas: { tq: [1, 0.55, 0.45] }, keys: [{}, { leg: [0.49, 0.2, 0.155], kp: [0.4, 1, 0.05] }] },
  bird: { subir: 0.041, lado: [2, 1],
    base: { root: [0, 0.485, 0], up: [1, 0.15, 0], arm: [0.46, 0.05, 0.2], leg: [-0.5, 0.05, 0.1], kp: [1, -1, 0], ank: 88, fixo: 1, palma: { d: [1, 0, 0], n: [0, 1, 0] } },
    keys: [{}, { armR: [1.02, 0.6, 0.2], legL: [-0.9, 0.5, -0.1], kpL: [0, -1, 0] }, { armL: [1.02, 0.6, -0.2], legR: [-0.9, 0.5, 0.1], kpR: [0, -1, 0] }] },
  plank: { vistas: { tq: [0.5, 0.45, 1], lat: [0.03, 0.12, 1], fr: [1, 0.3, 0.35], pos: [0.1, 0.4, -1] },
    base: { fixo: 1, ank: 0, armL: [0.52, 0.045, 0.27], epL: [0, -1, -0.86], armR: { p: [0.10, 0.06, 0.17] }, epR: [0.3, 1, -0.5], palmaL: { d: [0.1, 0, 1], n: [0, 1, 0] }, palmaR: { d: [-0.5, -0.45, 0.75], n: [0.1, 1, 0.3] }, legL: [-0.86, 0.05, 0.0], legR: [-0.86, 0.135, 0.02] },
    keys: [{ root: [-0.01, 0.205, 0], up: [0.82, 0.57, 0] }, { root: [0, 0.402, 0], up: [0.961, 0.276, 0] }] },
  lat: { pega: 'neutra', vistas: { lat: [0.5, 0.12, 1] }, base: { ep: [-0.7, -0.1, 0.7] }, keys: [{ arm: [0.07, 0.93, 0.25] }],
    eq(k) { [-1, 1].forEach(s => { k.stack(0.0, 1.12 * s, 2.0, 0.26); k.pulley([0.12, 0.12, 0.92 * s]); k.beam([0, 0.12, 1.0 * s], [0.12, 0.12, 0.94 * s], 0.012, k.M.steel); }); [0, 1].forEach(i => k.puxador(i, [0.12, 0.12, 0.92 * (i ? 1 : -1)])); } },
  front: { vistas: { lat: [0.1, 0.12, 1] }, keys: [{ arm: [0.2, 0.93, 0.15] }] },
  face: { pega: 'neutra', tras: true, vistas: { fr: [1, 0.24, 0.55] }, keys: [{}, { arm: [0.38, 1.6, 0.16], ep: [-0.2, 0.0, 1] }, { arm: [0.19, 1.66, 0.27], ep: [-0.35, -0.25, 1] }] },
  shr: { pega: [1, 0, 0], vistas: { fr: [1, 0.5, 0.5] },
    eq(k) {
      const { V, M, tubo } = k, F = k.frame(0); k.boxF(F, 't', [0.168, 0.29, 0], [0.075, 0.42, 0.27]);
      const a = k.ptF(F, 't', [0.22, 0.36, 0]), b = k.ptF(F, 't', [0.22, 0.14, 0]); tubo(a, V(a.x, 0.05, 0), 0.06, 0.06); tubo(b, V(a.x, 0.42, 0), 0.05, 0.05); k.rails(-0.3, a.x + 0.3); [0, 1].forEach(i => k.dumbbell(i));
    } },
  ptoque: { base: { root: [0, 0.4, 0], up: [1, 0.33, 0], arm: [0.47, 0.05, 0.2], leg: [-0.88, 0.15, 0.16], ank: 8, fixo: 1, ponta: 1, toe: [1, 0, 0], palma: { d: [1, 0, 0], n: [0, 1, 0] } },
    keys: [{}, { armR: [0.5, 0.42, -0.06], palmaR: { d: [0.1, 0.45, -1], n: [0.2, -1, -0.4] } }, { armL: [0.5, 0.42, 0.06], palmaL: { d: [0.1, 0.45, 1], n: [0.2, -1, 0.4] } }] },
  deadbug: { base: { root: [0.2, 0.092, 0], palma: { n: [0, 0, 1] }, livre: 1 } },
  pallof: { pega: [0, 1, 0], vistas: { lat: [0.1, 0.12, -1], fr: [1, 0.24, -0.35], tq: [0.8, 0.4, -0.72] },
    keys: [{ gripR: [0.27, 1.27, 0.0], gripL: [0.27, 1.185, 0.0] }, { gripR: [0.66, 1.3, 0.0], gripL: [0.66, 1.215, 0.0] }],
    eq(k) { const { V, M, R } = k; k.stack(0.2, 1.1, 2.0, 0.28); k.pulley([0.2, 1.25, 0.9]); k.beam([0.2, 1.25, 0.9], [0.2, 1.25, 1.06], 0.014, M.steel); const c = () => k.gripMid(); k.link(() => c().add(V(0, -0.1, 0)), () => c().add(V(0, 0.1, 0)), 0.019, M.frame); const J = () => c().lerp(V(0.2, 1.25, 0.9), 0.17); [-1, 1].forEach(s => k.link(() => c().add(V(0, 0.095 * s, 0)), J, 0.004, k.M.frame)); k.cable(J, [0.2, 1.25, 0.9]); } },
  supmaq: { braco: { horn: [0.12, -0.17, 0] } },
  cross: { pega: 'neutra', base: { root: [0, 0.965, 0], leg: [-0.2, 0.055, 0.14] }, vistas: { lat: [0.55, 0.14, 1] },
    eq(k) { [-1, 1].forEach(s => { k.stack(-0.05, 1.12 * s, 2.15, 0.26); k.pulley([-0.05, 2.02, 0.92 * s]); k.beam([-0.05, 2.02, 1.02 * s], [-0.05, 2.02, 0.94 * s], 0.012, k.M.steel); }); k.beam([-0.05, 2.15, -1.12], [-0.05, 2.15, 1.12], 0.025); [0, 1].forEach(i => k.puxador(i, [-0.05, 2.02, 0.92 * (i ? -1 : 1)])); } },
  tricorda: { pega: 'neutra', keys: [{ arm: [0.29, 1.25, 0.1] }, { arm: [0.13, 0.9, 0.17] }] },
  pullsa: { pega: 'neutra', base: { root: [0, 0.955, 0], leg: [-0.23, 0.055, 0.12] } },
  triv: { pega: [0, 0.4, -1], keys: [{ arm: [0.29, 1.25, 0.12] }, { arm: [0.14, 0.9, 0.13] }],
    eq(k) { const { V, R, M } = k; k.stack(0.68, 0, 2.15, 0.3); k.pulley([0.58, 2.05, 0]); const hub = () => k.gripMid().add(V(0.02, 0.1, 0)); [0, 1].forEach(i => { k.handle(i, null, 0.12); k.link(() => R.grip[i].clone().addScaledVector(R.eixo[i], 0.05), hub, 0.0145, M.steel); }); k.cable(hub, [0.58, 2.05, 0]); } },
  pulldown: { braco: { horn: [0.23, 0.05, 0], r: 0.19 }, vistas: { tq: [-0.9, 0.42, 0.8] } },
  row: { pega: [0, 1, 0], lever: { pv: [0.58, 0.17, 0.42] }, braco: { horn: [0.2, 0.08, 0], r: 0.17, arco: -0.8 }, vistas: { pos: [-1, 0.34, 0.12] },
    keys: [{ arm: [0.67, 1.02, 0.21], ep: [-0.6, -1, 0.4] }, { arm: [0.18, 0.9, 0.24], ep: [-1, -0.35, 0.3], shR: 1 }],
    eq(k) {
      const { V, M, tubo } = k, F = k.frame(0); k.assento({ x0: -0.22, x1: 0.24, top: 0.5, w: 0.36 });
      k.boxF(F, 't', [0.165, 0.33, 0], [0.075, 0.36, 0.28]); const c = k.ptF(F, 't', [0.22, 0.28, 0]); tubo(c, V(c.x + 0.1, 0.06, 0), 0.06, 0.06); tubo(V(0.1, 0.045, 0), V(0.78, 0.045, 0), 0.07, 0.07);
      [-1, 1].forEach(s => { tubo(V(0.5, 0.045, 0.36 * s), V(0.78, 0.045, 0.36 * s), 0.07, 0.07); k.no(V(0.5, 0.02, 0.36 * s), 0.09, 0.04, 0.08); tubo(V(0.58, 0.05, 0.36 * s), V(0.58, 0.19, 0.36 * s), 0.06, 0.05); }); tubo(V(0.78, 0.042, -0.4), V(0.78, 0.042, 0.4), 0.07, 0.065);
      [0, 1].forEach(i => k.lever(i));
    } },
  rowlow: { pega: 'neutra', keys: [{ arm: [0.52, 0.82, 0.075] }, { arm: [0.17, 0.72, 0.09] }],
    eq(k) {
      const { V, M, R, tubo } = k; k.box([-0.05, 0.33, 0], [0.75, 0.07, 0.34], M.pad); [-0.3, 0.2].forEach(x => k.beam([x, 0.03, 0], [x, 0.3, 0], 0.03)); k.rails(-0.5, 1.18);
      [0, 1].forEach(i => { const s = i ? -1 : 1, p = V(0.03, -0.112, 0).applyQuaternion(R.fq[i]).add(R.an[i]); k.plateAt(() => p, () => R.fq[i], [0.3, 0.026, 0.15], M.frame); tubo(p.clone().add(V(0.03, -0.03, 0)), V(p.x + 0.09, 0.06, 0.05 * s), 0.045, 0.045); });
      k.stack(1.3, 0, 1.4, 0.28); k.pulley([1.12, 0.42, 0]); tubo(V(1.14, 0.42, 0.045), V(1.3, 0.42, 0.045), 0.03, 0.02); k.triangulo([1.12, 0.42, 0]);
    } },
  rosca: { pega: 'sup', keys: [{}, {}, { arm: [0.21, 1.33, 0.19] }] },
  martelo: { pega: 'neutra', keys: [{ arm: [0.05, 0.92, 0.235] }, {}, { arm: [0.21, 1.33, 0.21] }] },
  stiff: { keys: [{ arm: [0.2, 0.92, 0.17] }, { arm: [0.27, 0.62, 0.17] }] },
  devh: { keys: [{ arm: [0.05, 1.17, 0.47] }, { arm: [0.03, 1.62, 0.2] }] },
  pranchaf: { base: { arm: [0.74, 0.05, 0.14], leg: [-0.9, 0.15, 0.1], ank: 8, fixo: 1, ponta: 1, toe: [1, 0, 0], palma: { d: [1, 0, -0.15], n: [0, 1, 0] } }, keys: [{ root: [0.0, 0.155, 0], up: [1, 0.3, 0] }, { root: [0, 0.235, 0], up: [1, 0.15, 0] }] },
  flexq: { lado: 'r', base: { arm: { p: [0.05, 0.05, 0.215] }, ep: [-1, 0.1, 0.9], palma: { d: { p: [0.75, -0.55, -0.35] }, n: { p: [0.35, 0.1, 1] } }, fixoR: 1, legR: [-0.64, 0.085, 0.12], ankR: 86 },
    keys: [{ root: [-0.1, 0.49, 0] }, { root: [0.06, 0.426, 0] }] },
  agach: { vistas: { lat: [0.45, 0.12, 1], pos: [-1, 0.3, 0.3] }, corpo: { wrist: 30 },
    base: { grip: { t: [-0.098, 0.462, 0.4] }, ank: null }, keys: [{}, { root: [-0.176, 0.57, 0] }],
    eq(k) {
      const { V, M, R, tubo } = k, x = k.gripMid().x; [-1, 1].forEach(s => { k.disco(V(x, 1.07, 0.66 * s), V(0, 1, 0), 0.02, 2.06, M.steel); tubo(V(x - 0.1, 0.05, 0.72 * s), V(x - 0.1, 2.12, 0.72 * s), 0.07, 0.06); [0.06, 2.1].forEach(y => tubo(V(x - 0.1, y, 0.7 * s), V(x + 0.02, y, 0.67 * s), 0.05, 0.05)); tubo(V(x - 0.42, 0.042, 0.72 * s), V(x + 0.55, 0.042, 0.72 * s), 0.07, 0.065); k.padAt(() => V(x, k.gripMid().y, 0.66 * s), () => V(0, 1, 0), 0.1, 0.034, M.frame); });
      tubo(V(x - 0.1, 2.12, -0.72), V(x - 0.1, 2.12, 0.72), 0.07, 0.07); tubo(V(x - 0.4, 0.042, -0.72), V(x - 0.4, 0.042, 0.72), 0.07, 0.065); k.bar(2.0, 0.18, false);
    } },
  bulg: { pega: [1, 0, 0], lado: 'r', base: { legL: [-0.68, 0.53, -0.12], fixoL: 1, ankL: 78 }, keys: [{ arm: { t: [0.03, -0.08, 0.27] } }, { arm: { t: [0.03, -0.08, 0.29] } }],
    eq(k) { const { V, M } = k; k.box([-0.82, 0.42, -0.12], [0.3, 0.075, 0.4], M.pad); [-0.9, -0.74].forEach(x => k.beam([x, 0.04, -0.12], [x, 0.39, -0.12], 0.028)); [-0.95, -0.69].forEach(x => { k.beam([x, 0.04, -0.32], [x, 0.04, 0.08], 0.03); }); k.beam([-0.95, 0.04, -0.12], [-0.69, 0.04, -0.12], 0.03); [0, 1].forEach(i => k.dumbbell(i)); } },
  remuni: { pega: [1, 0, 0], lado: 'r', base: { root: [-0.1, 0.94, 0], armL: [0.37, 0.505, -0.17], legL: [-0.5, 0.52, -0.12], fixoL: 1, ankL: 86, palmaL: { d: [1, 0, 0], n: [0, 1, 0] } }, keys: [{ armR: [0.38, 0.46, 0.24] }, { armR: [0.08, 0.84, 0.28] }] },
  pulln: { pega: 'neutra', keys: [{ arm: [0.16, 1.54, 0.085] }, { arm: [0.22, 1.33, 0.085] }, { arm: [0.24, 1.12, 0.085] }],
    eq(k) {
      const { V, M } = k; k.assento({ x0: -0.25, x1: 0.32, top: 0.5, w: 0.36 }); k.box([0.3, 0.71, 0], [0.12, 0.07, 0.42], M.pad); [-1, 1].forEach(s => k.beam([0.3, 0.7, 0.16 * s], [0.42, 0.05, 0.05 * s], 0.018));
      k.beam([0.3, 0.05, 0], [0.8, 0.05, 0], 0.03); k.stack(0.85, 0, 2.3, 0.3); k.pulley([0.2, 2.3, 0]); k.beam([0.2, 2.34, 0], [0.85, 2.34, 0], 0.03); k.triangulo([0.2, 2.3, 0]);
    } },
  supih: { keys: [{}, { arm: { t: [0.55, 0.47, 0.19] } }], foot: [0.80, null, 0.2], toe: [1, 0, 0.2], corpo: { pescoco: -14, cabeca: -4 } },
  lath: { pega: [1, 0, 0], keys: [{ arm: [0.08, 0.93, 0.26] }] },
  crucinv: { pega: [1, 0, 0], tras: true }
};
