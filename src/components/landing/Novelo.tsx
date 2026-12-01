/**
 * O novelo do cabeçalho: um indicador de leitura que não parece um.
 * Ele diminui conforme o fio desenrola pela página (variável --fio, de 0 a 1)
 * e volta a engordar quando a pessoa sobe.
 */
export function Novelo({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`relative inline-flex h-7 w-7 items-center justify-center ${className}`}>
      <svg
        viewBox="0 0 28 28"
        className="h-7 w-7 origin-center transition-transform duration-300 ease-out"
        style={{ transform: "scale(calc(1 - var(--fio, 0) * 0.72)) rotate(calc(var(--fio, 0) * -540deg))" }}
      >
        <g fill="none" stroke="var(--color-fio)" strokeLinecap="round">
          <circle cx="14" cy="14" r="10" strokeWidth="1.6" />
          {/* as voltas de linha em volta do novelo */}
          <ellipse cx="14" cy="14" rx="10" ry="4.2" transform="rotate(-35 14 14)" strokeWidth="1" />
          <ellipse cx="14" cy="14" rx="10" ry="6.5" transform="rotate(40 14 14)" strokeWidth="1" />
          <ellipse cx="14" cy="14" rx="3.6" ry="10" transform="rotate(-10 14 14)" strokeWidth="1" />
        </g>
      </svg>
    </span>
  );
}
