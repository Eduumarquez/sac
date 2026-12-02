import { comprimentos, gerarLabirinto } from "@/lib/labirinto";

/** O labirinto do site, gerado uma vez e compartilhado entre a entrada, o percurso e o mapa. */
export const LAB = gerarLabirinto(60);
export const ACUMULADO = comprimentos(LAB.caminho);

/**
 * Altura de rolagem de um corredor, em vh, proporcional ao comprimento do trecho (3 vh por célula).
 * Os mais longos são comprimidos para a caminhada não cansar.
 */
export function alturaDoCorredor(de: number, ate: number): number {
  const celulas = (ate - de) / LAB.u;
  return Math.round(Math.min(220, Math.max(70, celulas * 3)));
}

/** Escala e centro para o labirinto inteiro caber na tela. */
export function enquadrar(largura: number, altura: number, folga = 0.86) {
  const { x, y, largura: lw, altura: lh } = LAB.limites;
  const escala = Math.min((largura * folga) / lw, (altura * folga) / lh);
  return { escala, cx: x + lw / 2, cy: y + lh / 2 };
}
