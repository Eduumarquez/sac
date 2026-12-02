import { comprimentos, gerarLabirinto, paredes } from "@/lib/labirinto";

/** O labirinto do site, gerado uma vez e compartilhado entre a entrada, o percurso e o mapa. */
export const LAB = gerarLabirinto(60);
export const ACUMULADO = comprimentos(LAB.caminho);
export const PAREDES = paredes(LAB.caminho, LAB.corredor);

/**
 * Altura de rolagem de um corredor, em vh, proporcional ao comprimento do trecho.
 * Os mais longos são comprimidos para a caminhada não cansar.
 */
export function alturaDoCorredor(de: number, ate: number): number {
  const voltas = (ate - de) / LAB.u;
  return Math.round(Math.min(240, Math.max(70, voltas * 2.6)));
}

/** Escala e centro para o labirinto inteiro caber na tela. */
export function enquadrar(largura: number, altura: number, folga = 0.86) {
  const { x, y, largura: lw, altura: lh } = LAB.limites;
  const escala = Math.min((largura * folga) / lw, (altura * folga) / lh);
  return { escala, cx: x + lw / 2, cy: y + lh / 2 };
}
