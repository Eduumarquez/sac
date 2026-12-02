/**
 * O símbolo do Mítos: um labirinto quadrado desenhado por uma linha só, que entra por baixo,
 * dá duas voltas e termina num ponto no centro. É o fio percorrendo o labirinto até o fim.
 *
 * O traço é grosso e arredondado, para funcionar pequeno (ícone do app) e grande (abertura).
 */

/** O traço do símbolo, numa caixa de 32 × 32. */
export const TRACO_LOGO = "M16 28.5 H3.5 V3.5 H28.5 V28.5 H22.5 V9.5 H9.5 V22.5 H16 V16";
export const PONTO_LOGO = { x: 16, y: 16 };

export function Simbolo({ className = "", traco = 2.6 }: { className?: string; traco?: number }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d={TRACO_LOGO} fill="none" stroke="currentColor" strokeWidth={traco} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={PONTO_LOGO.x} cy={PONTO_LOGO.y} r={traco * 0.95} fill="var(--color-fio)" />
    </svg>
  );
}
