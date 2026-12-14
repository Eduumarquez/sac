"use client";

import { useState } from "react";

type Linha = { a: string; b: string; sinal?: boolean };
const PAPEIS: { id: string; nome: string; frase: string; titulo: string; linhas: Linha[] }[] = [
  {
    id: "dono", nome: "Dono e recepção",
    frase: "Abre o dia sabendo quem ligar. Vê a lista de risco, o financeiro e quanto a academia segurou no mês.",
    titulo: "Lista do dia",
    linhas: [
      { a: "Rafael Lima", b: "frequência caiu pela metade", sinal: true },
      { a: "Júlia Santos", b: "16 dias sem treinar", sinal: true },
      { a: "Marcos Rocha", b: "mensalidade 18 dias atrasada" },
      { a: "Ana Costa", b: "45 dias de casa" },
    ],
  },
  {
    id: "personal", nome: "Personal",
    frase: "Monta treinos por divisão, faz avaliações e recebe só os alunos dele que precisam de atenção.",
    titulo: "Meus alunos",
    linhas: [
      { a: "Treino A · Peito e tríceps", b: "Rafael · criado há 62 dias", sinal: true },
      { a: "Avaliação física", b: "Júlia · quinta, 18h" },
      { a: "Evolução de carga", b: "Ana · +12% no agachamento" },
    ],
  },
  {
    id: "nutri", nome: "Nutricionista",
    frase: "Plano alimentar, consultas e retornos no mesmo lugar, com o histórico que o personal também vê.",
    titulo: "Retornos",
    linhas: [
      { a: "Carla Mendes", b: "retorno vencido há 9 dias", sinal: true },
      { a: "Paulo Nunes", b: "consulta amanhã, 10h" },
      { a: "Ana Costa", b: "plano atualizado" },
    ],
  },
  {
    id: "aluno", nome: "Aluno",
    frase: "Check-in, treino do dia com as cargas, a sequência de semanas e a meta. O motivo para voltar amanhã.",
    titulo: "Hoje",
    linhas: [
      { a: "Treino B · Costas", b: "6 exercícios · 50 min" },
      { a: "Sequência", b: "5 semanas seguidas" },
      { a: "Meta", b: "−4 kg · faltam 1,2 kg" },
    ],
  },
];

/** "Toda a equipe olhando para o mesmo aluno": uma aba por papel. */
export function Papeis() {
  const [ativo, setAtivo] = useState(PAPEIS[0].id);
  const p = PAPEIS.find((x) => x.id === ativo)!;
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-start">
      <div>
        <div role="tablist" aria-label="Papéis" className="flex flex-wrap gap-2">
          {PAPEIS.map((x) => (
            <button
              key={x.id}
              role="tab"
              type="button"
              aria-selected={x.id === ativo}
              onClick={() => setAtivo(x.id)}
              className={`rounded-full border px-4 py-2 text-sm transition-colors ${x.id === ativo ? "border-[var(--tinta)] bg-[var(--tinta)] text-white" : "border-[var(--linha)] hover:border-[var(--tinta)]/40"}`}
            >
              {x.nome}
            </button>
          ))}
        </div>
        <p key={p.id} className="aparecer mt-8 max-w-md text-2xl leading-snug tracking-tight sm:text-3xl">{p.frase}</p>
      </div>
      <div key={p.id} role="tabpanel" className="aparecer rounded-[28px] border border-[var(--linha)] bg-white p-6 sm:p-8">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--tinta-suave)]">{p.titulo}</p>
        <ul className="mt-4 divide-y divide-[var(--linha)]">
          {p.linhas.map((l) => (
            <li key={l.a + l.b} className="flex items-center justify-between gap-4 py-3.5">
              <span className="text-sm font-medium">{l.a}</span>
              <span className={`text-right text-sm ${l.sinal ? "text-[var(--sinal)]" : "text-[var(--tinta-suave)]"}`}>{l.b}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
