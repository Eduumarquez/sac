/**
 * A história de um aluno contada em pontos de presença, para a página inicial.
 *
 * Cada coluna é uma semana e cada linha é um dia. O aluno começa firme, vai rareando
 * e some; o próprio termômetro de risco do sistema (`calcularRisco`) decide em que
 * dia o alerta acende. Depois do contato da equipe, ele volta.
 */
import { calcularRisco, type ResultadoRisco } from "./risco";

export type Dia = { semana: number; diaSemana: number; indice: number; treinou: boolean; fase: "antes" | "depois" };

/** Treinos por semana (dias da semana, 0 = segunda) antes do alerta: firme, depois rareando, depois nada. */
const ROTINA: number[][] = [
  [0, 2, 4], [0, 2, 4], [0, 1, 3], [0, 2, 4], [0, 2, 4, 5], [1, 3], [0, 2, 4], [0, 3],
  [2], [1], [], [], [],
];
/** As semanas depois da mensagem: ele volta. */
const VOLTA: number[][] = [[1, 3], [0, 2, 4], [0, 2, 4]];

export const SEMANAS = ROTINA.length + VOLTA.length;

const DIA_MS = 86_400_000;
const INICIO = new Date(2026, 0, 5); // uma segunda-feira qualquer
const dataDo = (indice: number) => new Date(INICIO.getTime() + indice * DIA_MS);

function montar(semanas: number[][], primeiraSemana: number, fase: Dia["fase"]): Dia[] {
  return semanas.flatMap((dias, s) =>
    Array.from({ length: 7 }, (_, d) => {
      const semana = primeiraSemana + s;
      return { semana, diaSemana: d, indice: semana * 7 + d, treinou: dias.includes(d), fase };
    }),
  );
}

/**
 * Percorre os dias antes da volta e devolve o primeiro em que o termômetro sai do "baixo".
 * O aluno tem um ano de casa, mensalidade em dia e treino recente: só a frequência pesa.
 */
export function acharAlerta(dias: Dia[]): { indice: number; risco: ResultadoRisco } | null {
  const matriculadoEm = new Date(INICIO.getTime() - 365 * DIA_MS);
  for (const dia of dias) {
    // as primeiras 6 semanas são o histórico que o termômetro usa de comparação
    if (dia.fase !== "antes" || dia.indice < 42) continue;
    const hoje = dataDo(dia.indice);
    const checkins = dias.filter((d) => d.treinou && d.indice < dia.indice).map((d) => dataDo(d.indice));
    const risco = calcularRisco({ matriculadoEm, checkins, diasAtrasoPagamento: 0, treinoAtualCriadoEm: dataDo(dia.indice - 20) }, hoje);
    if (risco.nivel !== "baixo") return { indice: dia.indice, risco };
  }
  return null;
}

export type Historia = { dias: Dia[]; alerta: { indice: number; risco: ResultadoRisco } };

/** A história completa: dias até o alerta, o alerta e a volta logo depois. */
export function historiaDoAluno(): Historia {
  const antes = montar(ROTINA, 0, "antes");
  const alerta = acharAlerta(antes);
  if (!alerta) throw new Error("a história precisa de um alerta");
  // corta no dia do alerta e emenda a volta na semana seguinte
  const ate = antes.filter((d) => d.indice <= alerta.indice);
  const semanaDaVolta = Math.floor(alerta.indice / 7) + 1;
  const resto = antes.filter((d) => d.indice > alerta.indice && d.semana < semanaDaVolta).map((d) => ({ ...d, treinou: false }));
  const volta = montar(VOLTA, semanaDaVolta, "depois");
  return { dias: [...ate, ...resto, ...volta], alerta };
}
