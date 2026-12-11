/**
 * Movimento do personagem no labirinto 3D, em lógica pura (sem three.js), para poder testar.
 *
 * - Clique: o caminho de blocos vira uma curva com cantos arredondados, percorrida com um perfil
 *   de velocidade (acelera devagar, cruza, freia na medida do que falta).
 * - Teclado: movimento contínuo com aceleração e atrito, e colisão circular contra os blocos de
 *   muro (desliza ao longo da parede em vez de travar).
 *
 * Coordenadas: as mesmas dos blocos da planta, mas contínuas (o centro do bloco (3, 4) é (3, 4)).
 */

import { livre, type Bloco, type Planta } from "./planta";

export type Ponto = { x: number; y: number };

/** Ajustes do movimento. Velocidades em blocos por segundo. */
export const AJUSTE = {
  velocidadeMaxima: 3.6,
  aceleracao: 2.6,
  desaceleracao: 3.2,
  raioCurva: 0.42,
  raioPersonagem: 0.24,
};

/**
 * Transforma um caminho de blocos numa curva suave: retas entre os centros dos blocos,
 * com cada canto trocado por um arco (curva de Bézier quadrática) de raio `raio`.
 * Como o raio é menor que meio bloco, a curva nunca sai dos blocos de chão.
 */
export function suavizarCaminho(blocos: Ponto[], raio = AJUSTE.raioCurva, passosPorCanto = 8): Ponto[] {
  // só os cantos importam: tira os pontos no meio de uma reta
  const cantos: Ponto[] = [];
  for (const b of blocos) {
    const a = cantos[cantos.length - 2], c = cantos[cantos.length - 1];
    if (a && c && Math.abs((c.x - a.x) * (b.y - c.y) - (c.y - a.y) * (b.x - c.x)) < 1e-9) cantos.pop();
    cantos.push({ x: b.x, y: b.y });
  }
  if (cantos.length < 3) return cantos;
  const saida: Ponto[] = [cantos[0]];
  for (let i = 1; i < cantos.length - 1; i++) {
    const a = cantos[i - 1], b = cantos[i], c = cantos[i + 1];
    const la = Math.hypot(b.x - a.x, b.y - a.y), lc = Math.hypot(c.x - b.x, c.y - b.y);
    const r = Math.min(raio, la / 2, lc / 2);
    const p0 = { x: b.x + ((a.x - b.x) / la) * r, y: b.y + ((a.y - b.y) / la) * r };
    const p2 = { x: b.x + ((c.x - b.x) / lc) * r, y: b.y + ((c.y - b.y) / lc) * r };
    for (let k = 0; k <= passosPorCanto; k++) {
      const t = k / passosPorCanto, u = 1 - t;
      saida.push({ x: u * u * p0.x + 2 * u * t * b.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * b.y + t * t * p2.y });
    }
  }
  saida.push(cantos[cantos.length - 1]);
  return saida;
}

/** Uma curva já com o comprimento acumulado, para andar por ela pela distância. */
export class Percurso {
  readonly pontos: Ponto[];
  readonly acumulado: number[];
  readonly comprimento: number;
  constructor(pontos: Ponto[]) {
    this.pontos = pontos;
    this.acumulado = [0];
    for (let i = 1; i < pontos.length; i++) this.acumulado.push(this.acumulado[i - 1] + Math.hypot(pontos[i].x - pontos[i - 1].x, pontos[i].y - pontos[i - 1].y));
    this.comprimento = this.acumulado[this.acumulado.length - 1] ?? 0;
  }
  /** Ponto e direção a uma distância `s` do começo. */
  em(s: number): { p: Ponto; dx: number; dy: number } {
    const alvo = Math.max(0, Math.min(this.comprimento, s));
    let i = 1;
    while (i < this.acumulado.length - 1 && this.acumulado[i] < alvo) i++;
    const a = this.pontos[i - 1] ?? this.pontos[0], b = this.pontos[i] ?? a;
    const seg = (this.acumulado[i] ?? 0) - (this.acumulado[i - 1] ?? 0) || 1;
    const t = (alvo - (this.acumulado[i - 1] ?? 0)) / seg;
    return { p: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, dx: (b.x - a.x) / seg, dy: (b.y - a.y) / seg };
  }
}

/**
 * Próxima velocidade num percurso: acelera até a máxima e começa a frear quando a distância
 * que falta pede (v² = 2·a·d), chegando ao destino devagar, sem tranco.
 */
export function proximaVelocidade(v: number, restante: number, dt: number, a = AJUSTE): number {
  const acelerou = v + a.aceleracao * dt;
  const freio = Math.sqrt(Math.max(0, 2 * a.desaceleracao * restante));
  return Math.max(0, Math.min(acelerou, a.velocidadeMaxima, freio + 0.05));
}

/** O bloco ocupa o quadrado [x−0,5, x+0,5] × [y−0,5, y+0,5]. */
const blocoMaisPerto = (p: Ponto): Bloco => ({ x: Math.round(p.x), y: Math.round(p.y) });

/**
 * Move um círculo de raio `raio` por `delta`, sem entrar nos muros. Resolve um eixo de cada vez,
 * o que faz o personagem deslizar ao longo da parede quando anda na diagonal contra ela.
 */
export function moverComColisao(planta: Pick<Planta, "lado" | "parede">, pos: Ponto, delta: Ponto, raio = AJUSTE.raioPersonagem): Ponto {
  const bate = (p: Ponto) => {
    const c = blocoMaisPerto(p);
    for (let by = c.y - 1; by <= c.y + 1; by++) {
      for (let bx = c.x - 1; bx <= c.x + 1; bx++) {
        if (livre(planta, { x: bx, y: by })) continue;
        // distância do centro do círculo ao quadrado do bloco
        const qx = Math.max(bx - 0.5, Math.min(p.x, bx + 0.5));
        const qy = Math.max(by - 0.5, Math.min(p.y, by + 0.5));
        if ((p.x - qx) ** 2 + (p.y - qy) ** 2 < raio * raio) return true;
      }
    }
    return false;
  };
  let p = { ...pos };
  // passos curtos, para não atravessar muro em quadro lento
  const passos = Math.max(1, Math.ceil(Math.hypot(delta.x, delta.y) / 0.1));
  for (let i = 0; i < passos; i++) {
    const tx = { x: p.x + delta.x / passos, y: p.y };
    if (!bate(tx)) p = tx;
    const ty = { x: p.x, y: p.y + delta.y / passos };
    if (!bate(ty)) p = ty;
  }
  return p;
}

/**
 * Velocidade no modo teclado: aproxima a velocidade atual da desejada (direção × máxima),
 * com resposta exponencial. Na diagonal, a direção é normalizada (não anda mais rápido).
 */
export function velocidadeTeclado(atual: Ponto, direcao: Ponto, dt: number, a = AJUSTE): Ponto {
  const n = Math.hypot(direcao.x, direcao.y);
  const alvo = n > 0 ? { x: (direcao.x / n) * a.velocidadeMaxima, y: (direcao.y / n) * a.velocidadeMaxima } : { x: 0, y: 0 };
  // acelera mais devagar do que freia: a sensação de peso
  const k = 1 - Math.exp(-dt * (n > 0 ? 5.5 : 7.5));
  return { x: atual.x + (alvo.x - atual.x) * k, y: atual.y + (alvo.y - atual.y) * k };
}
