import { gerarPlanta, type Bloco, type SalaPlanta } from "@/lib/planta";
import type { Percurso, Ponto } from "@/lib/movimento";

/** A planta do labirinto, gerada uma vez e compartilhada por toda a cena. */
export const PLANTA = gerarPlanta();

const meio = (PLANTA.lado - 1) / 2;
/** Posição na planta (blocos, contínua) → posição no mundo 3D (x, z). Um bloco mede 1. */
export const mundo = (b: Ponto | Bloco): [number, number] => [b.x - meio, b.y - meio];
/** Posição no mundo → posição na planta (contínua). */
export const naPlanta = (x: number, z: number): Ponto => ({ x: x + meio, y: z + meio });
/** Posição no mundo → bloco mais próximo. */
export const blocoDe = (x: number, z: number): Bloco => ({ x: Math.round(x + meio), y: Math.round(z + meio) });

export const ALTURA_MURO = 1.6;

/** Está dentro da câmara do centro (9×9)? */
export const noCentro = (b: Bloco) => Math.abs(b.x - PLANTA.centro.x) <= 4 && Math.abs(b.y - PLANTA.centro.y) <= 4;

/** A câmara cujo ponto de leitura é este bloco. */
export const salaDaLeitura = (b: Bloco): SalaPlanta | undefined =>
  PLANTA.salas.find((s) => s.leitura.x === b.x && s.leitura.y === b.y);

/**
 * O estado do movimento, lido e escrito a cada quadro, fora do React:
 * - `pos`: onde o novelo está (na planta, contínuo);
 * - `vel`: velocidade atual (blocos/s), usada pela câmera e pelo rolar;
 * - `percurso` / `s` / `v`: a ida suave de um clique (curva, distância andada, velocidade);
 * - `teclas`: a direção pedida pelo teclado agora;
 * - `paraLer`: a câmara em que ele vai parar para ler, ao fim do percurso atual.
 */
export type Movimento = {
  pos: Ponto;
  vel: Ponto;
  percurso: Percurso | null;
  s: number;
  v: number;
  teclas: Ponto;
  bloco: Bloco;
  paraLer: SalaPlanta | null;
};

export function criarMovimento(): Movimento {
  const inicio = { x: PLANTA.entrada.x, y: PLANTA.entrada.y - 1 };
  return { pos: { ...inicio }, vel: { x: 0, y: 0 }, percurso: null, s: 0, v: 0, teclas: { x: 0, y: 0 }, bloco: { ...inicio }, paraLer: null };
}
