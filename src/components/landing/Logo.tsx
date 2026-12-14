/**
 * O símbolo: uma grade de presença em miniatura. A primeira coluna cheia, a segunda rareando,
 * e na terceira só o ponto laranja: o aluno que o sistema percebeu a tempo.
 */
export const PONTOS_LOGO: { x: number; y: number; sinal?: boolean }[] = [
  { x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 },
  { x: 1, y: 1 }, { x: 1, y: 2 },
  { x: 2, y: 2, sinal: true },
];

export function Logo({ tamanho = 28, animar = false, cor = "var(--cobalto)", className = "" }: { tamanho?: number; animar?: boolean; cor?: string; className?: string }) {
  return (
    <svg viewBox="0 0 30 30" width={tamanho} height={tamanho} className={className} aria-hidden>
      {PONTOS_LOGO.map((p, i) => (
        <circle
          key={i}
          cx={5 + p.x * 10}
          cy={5 + p.y * 10}
          r={p.sinal ? 4.2 : 3.6}
          fill={p.sinal ? "var(--sinal)" : cor}
          className={animar ? "ponto-logo" : undefined}
          style={animar ? { animationDelay: `${120 + i * (p.sinal ? 190 : 95)}ms` } : undefined}
        />
      ))}
    </svg>
  );
}
