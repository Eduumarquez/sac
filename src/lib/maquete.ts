/**
 * A maquete: o labirinto visto em projeção, com paredes que sobem do chão.
 *
 * Sem biblioteca 3D. Cada trecho de parede vira uma face retangular (do chão até a altura),
 * projetada com um giro em torno do eixo vertical e uma inclinação da câmera.
 * Inclinação de 90° é a planta, vista de cima, e as paredes somem; perto de 35° é a maquete.
 * As faces são desenhadas da mais distante para a mais próxima, opacas, como num desenho de arquiteto.
 */

import type { Ponto } from "./labirinto";

export type Vista = {
  /** giro em torno do eixo vertical, em radianos */
  giro: number;
  /** inclinação da câmera, em radianos (π/2 = de cima) */
  inclinacao: number;
  /** altura das paredes, na mesma unidade do labirinto */
  altura: number;
};

/** Leva um ponto do mundo (x, y no chão, z para cima) para a tela. */
export function projetar(p: Ponto, z: number, v: Vista): { x: number; y: number; fundo: number } {
  const c = Math.cos(v.giro), s = Math.sin(v.giro);
  const xr = p.x * c - p.y * s;
  const yr = p.x * s + p.y * c;
  return {
    x: xr,
    y: yr * Math.sin(v.inclinacao) - z * Math.cos(v.inclinacao),
    // quanto maior, mais perto de quem olha (embaixo da tela)
    fundo: yr,
  };
}

export type Face = { d: string; fundo: number };

/** As faces das paredes, já projetadas e ordenadas do fundo para a frente. */
export function facesDasParedes(paredes: Ponto[][], v: Vista): Face[] {
  const faces: Face[] = [];
  const f = (n: number) => n.toFixed(1);
  for (const linha of paredes) {
    for (let i = 1; i < linha.length; i++) {
      const a = linha[i - 1], b = linha[i];
      const a0 = projetar(a, 0, v), b0 = projetar(b, 0, v);
      const a1 = projetar(a, v.altura, v), b1 = projetar(b, v.altura, v);
      faces.push({
        d: `M${f(a0.x)},${f(a0.y)}L${f(b0.x)},${f(b0.y)}L${f(b1.x)},${f(b1.y)}L${f(a1.x)},${f(a1.y)}Z`,
        fundo: (a0.fundo + b0.fundo) / 2,
      });
    }
  }
  return faces.sort((x, y) => x.fundo - y.fundo);
}

/** Uma linha do chão (o fio, por exemplo) projetada. */
export function linhaNoChao(pts: Ponto[], v: Vista, z = 0): string {
  return pts.map((p, i) => {
    const q = projetar(p, z, v);
    return `${i ? "L" : "M"}${q.x.toFixed(1)},${q.y.toFixed(1)}`;
  }).join("");
}
