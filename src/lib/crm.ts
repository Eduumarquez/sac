import type { Aluno, BancoDados, Cobranca, InteracaoComercial, Lead, TarefaComercial } from "./tipos";

export function emailNormalizado(email?: string) {
  return email?.trim().toLocaleLowerCase("pt-BR") || "";
}

export function telefoneNormalizado(telefone?: string) {
  return (telefone ?? "").replace(/\D/g, "");
}

/** Encontra um aluno ou lead existente para impedir duplicidade na conversão. */
export function pessoaCorrespondente(db: BancoDados, lead: Lead): { tipo: "aluno" | "lead"; id: string } | null {
  const email = emailNormalizado(lead.email);
  const telefone = telefoneNormalizado(lead.telefone);
  const aluno = db.alunos.find((a) => (email && emailNormalizado(a.email) === email) || (telefone && telefoneNormalizado(a.telefone) === telefone));
  if (aluno) return { tipo: "aluno", id: aluno.id };
  const outro = (db.leads ?? []).find((l) => l.id !== lead.id && ((email && emailNormalizado(l.email) === email) || (telefone && telefoneNormalizado(l.telefone) === telefone)));
  return outro ? { tipo: "lead", id: outro.id } : null;
}

export function leadPodeConverter(lead: Lead) {
  return lead.etapa !== "perdido" && !lead.alunoId;
}

type Conversao = { lead: Lead; aluno: Aluno; cobranca?: Cobranca; interacao: InteracaoComercial };

/** Constrói a conversão sem gravar: o chamador persiste tudo em uma única alteração. */
export function prepararConversaoLead(db: BancoDados, leadId: string, aluno: Aluno, cobranca: Cobranca | undefined, agora: string, id: string): Conversao | { erro: string } {
  const lead = (db.leads ?? []).find((item) => item.id === leadId);
  if (!lead) return { erro: "Lead não encontrado" };
  if (!leadPodeConverter(lead)) return { erro: "Lead já convertido ou perdido" };
  const existente = pessoaCorrespondente(db, lead);
  if (existente?.tipo === "aluno" && existente.id !== aluno.id) return { erro: "Já existe um aluno com este e-mail ou telefone" };
  return {
    lead: { ...lead, etapa: "ganho", alunoId: aluno.id, atualizadoEm: agora },
    aluno,
    cobranca,
    interacao: { id, leadId, data: agora, canal: "sistema", resumo: "Lead convertido em aluno" },
  };
}

export function tarefasAbertasDoLead(db: BancoDados, leadId: string): TarefaComercial[] {
  return (db.tarefasComerciais ?? []).filter((tarefa) => tarefa.leadId === leadId && tarefa.status === "aberta");
}
