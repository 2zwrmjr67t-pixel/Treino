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
  }
};
