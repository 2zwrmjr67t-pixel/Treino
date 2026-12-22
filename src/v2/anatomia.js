/* Mapa anatômico frontal: contornos dos músculos e sulcos, desenhados sobre a pose de repouso (x lateral, y altura, em metros).
   Vira uma textura pequena, gerada no aparelho: R, G = distância ao contorno (peitoral, deltoide); B = relevo. */
import * as THREE from 'three';
const PEC = [[.004, .604], [.002, .52], [.004, .45], [.035, .427], [.08, .419], [.125, .43], [.165, .463], [.198, .508], [.228, .53], [.25, .548], [.22, .576], [.17, .596], [.12, .608], [.06, .611]];
const DELT = [[.15, .614], [.18, .66], [.25, .66], [.31, .60], [.345, .52], [.338, .465], [.318, .478], [.285, .51], [.254, .55], [.22, .58], [.18, .6]];
/* [profundidade, largura, pontos] */
const SULCOS = [
  [1, .010, [[0, .6], [0, .45], [0, .3], [0, .15]]],
  [.8, .010, [[.072, .4], [.08, .32], [.076, .25], [.062, .18], [.045, .12]]],
  [.62, .008, [[0, .362], [.03, .366], [.066, .356]]], [.62, .008, [[0, .302], [.035, .304], [.07, .296]]], [.5, .008, [[0, .243], [.035, .243], [.066, .236]]],
  [.55, .012, [[.012, .42], [.05, .405], [.09, .375], [.118, .335]]],
  [.45, .008, [[.118, .405], [.15, .385]]], [.45, .008, [[.112, .372], [.146, .35]]], [.4, .008, [[.108, .338], [.138, .316]]],
  [.8, .008, [[.25, .548], [.22, .577], [.17, .597], [.12, .61]]],
  [.5, .010, [[.05, .622], [.12, .626], [.17, .64]]],
  [.7, .012, [[.335, .47], [.285, .508], [.25, .55]]],
  [.6, .012, [[.15, -.2], [.143, -.27], [.125, -.33], [.12, -.37]]], [.5, .012, [[.18, -.18], [.185, -.28], [.175, -.34]]], [.6, .012, [[.09, -.13], [.1, -.22], [.105, -.31], [.125, -.375]]]
];
export const FAIXA = { x: .42, y0: -.5, y1: .7 };
function seg(x, y, a, b) { const ex = b[0] - a[0], ey = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(x - a[0] - t * ex, y - a[1] - t * ey); }
function sdf(x, y, P) { let d = 9, i = false; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; d = Math.min(d, seg(x, y, a, b)); if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) i = !i; } return i ? d : -d; }
/* contorno suavizado (Chaikin), sem cantos vivos */
const liso = P => { for (let n = 0; n < 2; n++) P = P.flatMap((a, i) => { const b = P[(i + 1) % P.length]; return a[0] < .005 && b[0] < .005 ? [a, b] : [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]]; }); return P; };
export function mapaFrontal() {
  const W = 168, H = 480, D = new Uint8Array(W * H * 4), p = liso(PEC), d = liso(DELT), ss = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = (i + .5) / W * FAIXA.x, y = FAIXA.y0 + (j + .5) / H * (FAIXA.y1 - FAIXA.y0), o = (j * W + i) * 4;
    const a = y > .35 ? sdf(x, y, p) : -1, b = y > .35 ? sdf(x, y, d) : -1; let h = .5 + .22 * ss(a / .04) + .12 * ss(b / .04);
    SULCOS.forEach(([k, w, P]) => { let q = 9; for (let n = 0; n < P.length - 1; n++) q = Math.min(q, seg(x, y, P[n], P[n + 1])); if (q < w * 3) h -= .2 * k * Math.exp(-q * q / w / w); });
    D[o] = 127.5 + Math.max(-1, Math.min(1, a / .03)) * 127.5; D[o + 1] = 127.5 + Math.max(-1, Math.min(1, b / .03)) * 127.5; D[o + 2] = Math.max(0, Math.min(255, h * 255)); D[o + 3] = 255;
  }
  const t = new THREE.DataTexture(D, W, H); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
