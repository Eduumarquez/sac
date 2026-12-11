import { gerarPlanta, type Bloco, type SalaPlanta } from "@/lib/planta";

/** A planta do labirinto, gerada uma vez e compartilhada por toda a cena. */
export const PLANTA = gerarPlanta();

const meio = (PLANTA.lado - 1) / 2;
/** Bloco da planta → posição no mundo 3D (x, z). Um bloco mede 1. */
export const mundo = (b: Bloco): [number, number] => [b.x - meio, b.y - meio];
/** Posição no mundo → bloco mais próximo. */
export const blocoDe = (x: number, z: number): Bloco => ({ x: Math.round(x + meio), y: Math.round(z + meio) });

export const ALTURA_MURO = 1.15;

/** Está dentro da sala do centro (5×5)? */
export const noCentro = (b: Bloco) => Math.abs(b.x - PLANTA.centro.x) <= 2 && Math.abs(b.y - PLANTA.centro.y) <= 2;

/** A sala cujo ponto de leitura é este bloco. */
export const salaDaLeitura = (b: Bloco): SalaPlanta | undefined =>
  PLANTA.salas.find((s) => s.leitura.x === b.x && s.leitura.y === b.y);

/**
 * O que a cena precisa saber a cada quadro, sem passar pelo React:
 * para onde o novelo está indo (fila de blocos) e onde ele está agora (posição contínua).
 */
export type Movimento = {
  fila: Bloco[];
  pos: { x: number; z: number };
  bloco: Bloco;
};

export function criarMovimento(): Movimento {
  const [x, z] = mundo(PLANTA.entrada);
  return { fila: [], pos: { x, z }, bloco: { ...PLANTA.entrada } };
}
