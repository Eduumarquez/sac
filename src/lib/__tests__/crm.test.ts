import { describe, expect, it } from "vitest";
import { pessoaCorrespondente, prepararConversaoLead } from "../crm";
import type { BancoDados, Lead } from "../tipos";

const lead: Lead = { id: "l1", nome: "Ana", email: " ANA@EXEMPLO.COM ", telefone: "(11) 99999-0000", origem: "site", etapa: "novo", criadoEm: "2026-01-01", atualizadoEm: "2026-01-01" };
const db = { alunos: [], leads: [lead] } as unknown as BancoDados;

describe("CRM", () => {
  it("normaliza e detecta duplicidade entre leads", () => {
    expect(pessoaCorrespondente({ ...db, leads: [lead, { ...lead, id: "l2" }] }, lead)).toEqual({ tipo: "lead", id: "l2" });
  });

  it("prepara conversão idempotente de lead em aluno", () => {
    const aluno = { id: "a1", nome: "Ana", email: "ana@exemplo.com", telefone: "11999990000" } as never;
    const resultado = prepararConversaoLead(db, "l1", aluno, undefined, "2026-01-02", "i1");
    expect("erro" in resultado).toBe(false);
    if (!("erro" in resultado)) expect(resultado.lead).toMatchObject({ etapa: "ganho", alunoId: "a1" });
  });
});
