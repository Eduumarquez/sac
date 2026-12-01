/**
 * Dez colunas, dez alunos. Quatro a seis não estão mais lá: sobra só o contorno.
 * O fio passa por trás da colunata; onde falta coluna, ele aparece.
 */

const FALTAM = new Set([1, 4, 6, 8, 9]); // cinco de dez: o meio da faixa de 40% a 60%

function Coluna({ falta, i }: { falta: boolean; i: number }) {
  return (
    <svg
      viewBox="0 0 40 150"
      className="revelar h-28 w-auto sm:h-40"
      style={{ ["--atraso" as string]: `${i * 70}ms` }}
      aria-hidden
    >
      <g
        fill={falta ? "none" : "var(--color-linho)"}
        stroke="var(--color-tinta)"
        strokeWidth={falta ? 1 : 1.3}
        strokeDasharray={falta ? "3 4" : undefined}
        opacity={falta ? 0.35 : 1}
      >
        {/* ábaco e equino (o capitel dórico) */}
        <rect x="2" y="2" width="36" height="7" />
        <path d="M5 9 Q20 18 35 9 L33 15 H7 Z" />
        {/* fuste com caneluras */}
        <path d="M8 15 L10 140 H30 L32 15 Z" />
        {!falta && <path d="M14 18 L15 138 M20 18 V138 M26 18 L25 138" strokeWidth="0.7" opacity="0.5" />}
        {/* base */}
        <rect x="5" y="140" width="30" height="8" />
      </g>
    </svg>
  );
}

export function Colunata() {
  return (
    <ol className="flex items-end justify-between gap-1 sm:gap-3" aria-label="De dez alunos, cinco foram embora">
      {Array.from({ length: 10 }, (_, i) => (
        <li key={i} className="flex justify-center">
          <Coluna falta={FALTAM.has(i)} i={i} />
        </li>
      ))}
    </ol>
  );
}
