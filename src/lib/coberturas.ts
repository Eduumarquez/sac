import type { BancoDados, CoberturaPersonal } from "./tipos";
import { dataISO } from "./datas";

type NovaCobertura = Omit<CoberturaPersonal, "id" | "status" | "criadaEm">;

export function validarCobertura(db: BancoDados, nova: NovaCobertura, hoje = new Date()): string | null {
  const personal = db.profissionais.find((p) => p.id === nova.personalId && p.papel === "personal");
  const substituto = db.profissionais.find((p) => p.id === nova.substitutoId && p.papel === "personal");
  if (!personal) return "Selecione um personal válido.";
  if (!substituto || substituto.id === personal.id) return "Escolha outro personal para fazer a cobertura.";
  const dia = new Date(`${nova.dia}T00:00:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nova.dia) || Number.isNaN(dia.getTime()) || dataISO(dia) !== nova.dia || nova.dia < dataISO(hoje)) {
    return "Escolha hoje ou uma data futura.";
  }
  const horarioValido = (valor: string) => {
    const partes = /^(\d{2}):(\d{2})$/.exec(valor);
    return !!partes && Number(partes[1]) < 24 && Number(partes[2]) < 60;
  };
  if (!horarioValido(nova.inicio) || !horarioValido(nova.fim) || nova.inicio >= nova.fim) {
    return "Informe um horário válido, com término depois do início.";
  }
  if (nova.alunosIds.length === 0) return "Selecione pelo menos um aluno.";
  const idsInvalidos = nova.alunosIds.some((id) => !db.alunos.some((a) => a.id === id && a.status === "ativo" && a.personalId === personal.id));
  if (idsInvalidos) return "Selecione apenas alunos ativos atribuídos a você.";

  const inicioMs = new Date(`${nova.dia}T${nova.inicio}:00`).getTime();
  const fimMs = new Date(`${nova.dia}T${nova.fim}:00`).getTime();
  const agendamentosAfetados = db.agendamentos.filter((a) => {
    const horario = new Date(a.inicio).getTime();
    return a.status === "marcado" && a.profissionalId === personal.id && horario >= inicioMs && horario < fimMs;
  });
  if (agendamentosAfetados.some((a) => !nova.alunosIds.includes(a.alunoId))) {
    return "Inclua todos os alunos com atendimento marcado neste horário para transferir os agendamentos.";
  }
  const agendaOcupada = db.agendamentos.some((a) => {
    const horario = new Date(a.inicio).getTime();
    return a.status === "marcado" && a.profissionalId === substituto.id && horario >= inicioMs && horario < fimMs;
  });
  const aulaOcupada = db.aulas.some((a) => {
    const inicioAula = new Date(a.inicio).getTime();
    const fimAula = inicioAula + a.duracaoMin * 60_000;
    return a.profissionalId === substituto.id && inicioAula < fimMs && inicioMs < fimAula;
  });
  if (agendaOcupada || aulaOcupada) return "O personal substituto já tem um compromisso neste horário.";

  const sobrepoe = (a: { inicio: string; fim: string }, b: { inicio: string; fim: string }) =>
    a.inicio < b.fim && b.inicio < a.fim;
  const conflito = db.coberturas.some((c) =>
    c.status === "confirmada" &&
    c.dia === nova.dia &&
    sobrepoe(c, nova) &&
    ([personal.id, substituto.id].includes(c.personalId) ||
      [personal.id, substituto.id].includes(c.substitutoId) ||
      c.alunosIds.some((id) => nova.alunosIds.includes(id))),
  );
  return conflito ? "Já existe uma cobertura neste horário para o personal, substituto ou aluno selecionado." : null;
}

export function agendamentosDaCobertura(db: BancoDados, cobertura: NovaCobertura): string[] {
  const inicioMs = new Date(`${cobertura.dia}T${cobertura.inicio}:00`).getTime();
  const fimMs = new Date(`${cobertura.dia}T${cobertura.fim}:00`).getTime();
  return db.agendamentos
    .filter((a) => {
      const horario = new Date(a.inicio).getTime();
      return a.status === "marcado" && a.profissionalId === cobertura.personalId &&
        cobertura.alunosIds.includes(a.alunoId) && horario >= inicioMs && horario < fimMs;
    })
    .map((a) => a.id);
}

export function coberturasDoAluno(db: BancoDados, alunoId: string, hoje = new Date()): CoberturaPersonal[] {
  return db.coberturas
    .filter((c) => c.status === "confirmada" && c.dia >= dataISO(hoje) && c.alunosIds.includes(alunoId))
    .sort((a, b) => a.dia.localeCompare(b.dia) || a.inicio.localeCompare(b.inicio));
}
