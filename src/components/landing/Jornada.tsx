/**
 * Os primeiros 90 dias, em sete paradas, como as sete voltas do labirinto clássico.
 *
 * Detalhe para quem conhece: o labirinto de Creta não percorre as voltas em ordem.
 * O caminho vai da 3ª para a 2ª, a 1ª, a 4ª, a 7ª, a 6ª, a 5ª e só então chega ao centro.
 * Os numerais gregos discretos de cada parada seguem essa ordem.
 */

const PARADAS = [
  { volta: "Γ", quando: "Dia 1", titulo: "Matrícula", texto: "Plano, anamnese e pagamento online. O personal e a nutri já são definidos." },
  { volta: "Β", quando: "Dia 2", titulo: "Avaliação", texto: "Medidas e objetivo. É o ponto de partida que o aluno vai querer superar." },
  { volta: "Α", quando: "Dia 3", titulo: "1º treino", texto: "O treino já está no app, com as cargas e o descanso de cada série." },
  { volta: "Δ", quando: "Semana 1", titulo: "1ª semana", texto: "Se ele não voltar em sete dias, a recepção fica sabendo." },
  { volta: "Ζ", quando: "≈ Dia 15", titulo: "5ª visita", texto: "A partir daqui, a retenção passa de 90%. O hábito começa a se sustentar.", destaque: true },
  { volta: "Ϛ", quando: "Dia 30", titulo: "30 dias", texto: "Primeira reavaliação. Ver o próprio progresso é o que faz voltar." },
  { volta: "Ε", quando: "Dia 90", titulo: "90 dias", texto: "A fase mais arriscada passou. Agora é manter." },
];

export function Jornada() {
  return (
    <ol className="relative grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-7 lg:gap-x-0 lg:gap-y-0">
      {/* a linha que liga as paradas, em degraus, como um meandro */}
      <svg viewBox="0 0 700 60" preserveAspectRatio="none" className="pointer-events-none absolute left-0 top-[8px] hidden h-[60px] w-full lg:block" aria-hidden>
        <path
          d="M50,10 H150 V50 H250 V10 H350 V50 H450 V10 H550 V50 H650"
          fill="none"
          stroke="var(--color-tinta)"
          strokeOpacity="0.35"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {PARADAS.map((p, i) => (
        <li
          key={p.titulo}
          className={`revelar relative ${i % 2 === 1 ? "lg:pt-10" : ""}`}
          style={{ ["--atraso" as string]: `${i * 80}ms` }}
        >
          <div className="flex items-center gap-3 lg:flex-col lg:items-center lg:text-center">
            <span
              className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${p.destaque ? "border-fio bg-fio text-linho" : "border-tinta/40 bg-linho text-tinta-3"}`}
              title={`${p.volta}΄`}
            >
              <span className="titulo-suave text-sm">{p.volta}</span>
            </span>
            <span className="relative z-10 bg-linho px-1.5 text-xs uppercase tracking-[0.18em] text-tinta-4">{p.quando}</span>
          </div>
          <div className="lg:mt-3 lg:px-1 lg:text-center">
            <p className={`titulo-suave relative z-10 mt-2 inline-block bg-linho px-1.5 text-2xl ${p.destaque ? "text-fio" : "text-tinta"}`}>{p.titulo}</p>
            <p className="relative z-10 mt-1.5 bg-linho text-sm leading-relaxed text-tinta-3">{p.texto}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
