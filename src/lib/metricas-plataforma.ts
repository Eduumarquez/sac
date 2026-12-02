/**
 * Métricas do SAC como negócio: as academias são os clientes (assinantes).
 * Tudo em centavos. Datas em ISO (o que vem do Supabase).
 */

export type AcademiaAssinante = {
  id: string;
  criado_em: string;
  cancelada_em: string | null;
  valor_assinatura_centavos: number;
};

export type GastoAquisicao = { mes: string; valor_centavos: number };

export type MetricasPlataforma = {
  /** Academias que não cancelaram. */
  assinantes: number;
  /** Faturamento mensal recorrente: soma das assinaturas de quem não cancelou. */
  mrrCentavos: number;
  /** Faturamento médio por academia. */
  ticketMedioCentavos: number;
  novasNoMes: number;
  canceladasNoMes: number;
  /** Assinantes no começo do mês (base do churn). */
  baseInicioMes: number;
  /** Fração de 0 a 1; null quando ainda não há base para calcular. */
  churnMes: number | null;
  /** Ticket médio ÷ churn mensal. null sem churn ou sem preço. */
  ltvCentavos: number | null;
  gastoAquisicaoMesCentavos: number;
  /** Gasto de aquisição do mês ÷ academias novas no mês. */
  cacCentavos: number | null;
};

/** "AAAA-MM" do mês de uma data, no fuso de São Paulo. */
export function mesDe(data: Date | string): string {
  const d = typeof data === "string" ? new Date(data) : data;
  const partes = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" }).formatToParts(d);
  const ano = partes.find((p) => p.type === "year")?.value;
  const mes = partes.find((p) => p.type === "month")?.value;
  return `${ano}-${mes}`;
}

export function calcularMetricas(academias: AcademiaAssinante[], gastos: GastoAquisicao[], hoje = new Date()): MetricasPlataforma {
  const mesAtual = mesDe(hoje);
  const ativas = academias.filter((a) => !a.cancelada_em);
  const mrrCentavos = ativas.reduce((s, a) => s + Math.max(0, a.valor_assinatura_centavos || 0), 0);
  const ticketMedioCentavos = ativas.length ? Math.round(mrrCentavos / ativas.length) : 0;

  const novasNoMes = academias.filter((a) => mesDe(a.criado_em) === mesAtual).length;
  const canceladasNoMes = academias.filter((a) => a.cancelada_em && mesDe(a.cancelada_em) === mesAtual).length;
  const baseInicioMes = academias.filter((a) =>
    mesDe(a.criado_em) < mesAtual && (!a.cancelada_em || mesDe(a.cancelada_em) >= mesAtual),
  ).length;
  const churnMes = baseInicioMes ? canceladasNoMes / baseInicioMes : null;
  const ltvCentavos = churnMes && ticketMedioCentavos ? Math.round(ticketMedioCentavos / churnMes) : null;

  const gastoAquisicaoMesCentavos = gastos
    .filter((g) => g.mes.slice(0, 7) === mesAtual)
    .reduce((s, g) => s + g.valor_centavos, 0);
  const cacCentavos = novasNoMes ? Math.round(gastoAquisicaoMesCentavos / novasNoMes) : null;

  return {
    assinantes: ativas.length,
    mrrCentavos,
    ticketMedioCentavos,
    novasNoMes,
    canceladasNoMes,
    baseInicioMes,
    churnMes,
    ltvCentavos,
    gastoAquisicaoMesCentavos,
    cacCentavos,
  };
}

/** Converte "1.234,56" ou "99" em centavos. null se não for um valor válido. */
export function reaisParaCentavos(texto: string): number | null {
  const limpo = texto.trim().replace(/^R\$\s*/i, "").replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return null;
  return Math.round(Number(limpo) * 100);
}
