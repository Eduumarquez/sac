import { describe, expect, it } from "vitest";
import { agendamentosDaCobertura, coberturasDoAluno, validarCobertura } from "../coberturas";
import { criarBancoDemo } from "../seed";

const hoje = new Date("2026-11-12T12:00:00");

describe("coberturas de personal", () => {
  it("mostra ao aluno somente a cobertura confirmada atribuída a ele", () => {
    const db = criarBancoDemo(hoje);
    expect(coberturasDoAluno(db, "a3", hoje).map((c) => c.substitutoId)).toEqual(["p-pers2"]);
    expect(coberturasDoAluno(db, "a1", hoje)).toEqual([]);
    expect(coberturasDoAluno({ ...db, coberturas: db.coberturas.map((c) => ({ ...c, status: "cancelada" as const })) }, "a3", hoje)).toEqual([]);
  });

  it("exige substituto distinto e aluno ativo atribuído ao personal ausente", () => {
    const db = criarBancoDemo(hoje);
    const cobertura = { personalId: "p-pers1", substitutoId: "p-pers1", dia: "2026-11-15", inicio: "18:00", fim: "19:00", alunosIds: ["a3"] };
    expect(validarCobertura(db, cobertura, hoje)).toMatch(/outro personal/);
    expect(validarCobertura(db, { ...cobertura, substitutoId: "p-pers2", alunosIds: ["a2"] }, hoje)).toMatch(/alunos ativos atribuídos/);
  });

  it("bloqueia horários inválidos e conflito de substituto/aluno", () => {
    const db = criarBancoDemo(hoje);
    const base = { personalId: "p-pers1", substitutoId: "p-pers2", dia: "2026-11-13", inicio: "18:00", fim: "19:00", alunosIds: ["a3"] };
    expect(validarCobertura(db, { ...base, fim: "18:00" }, hoje)).toMatch(/horário válido/);
    expect(validarCobertura(db, base, hoje)).toMatch(/Já existe uma cobertura/);
    expect(validarCobertura(db, { ...base, dia: "2026-11-15", alunosIds: ["a1"], inicio: "24:00" }, hoje)).toMatch(/horário válido/);
  });

  it("transfere os agendamentos afetados e impede deixar alunos marcados sem cobertura", () => {
    const agenda = { id: "g1", alunoId: "a3", profissionalId: "p-pers1", tipo: "avaliacao" as const, inicio: new Date("2026-11-15T18:15:00").toISOString(), status: "marcado" as const };
    const db = { ...criarBancoDemo(hoje), aulas: [], coberturas: [], agendamentos: [agenda] };
    const cobertura = { personalId: "p-pers1", substitutoId: "p-pers2", dia: "2026-11-15", inicio: "18:00", fim: "19:00", alunosIds: ["a3"] };
    expect(validarCobertura(db, cobertura, hoje)).toBeNull();
    expect(agendamentosDaCobertura(db, cobertura)).toEqual(["g1"]);
    expect(validarCobertura(db, { ...cobertura, alunosIds: ["a1"] }, hoje)).toMatch(/Inclua todos os alunos/);
    expect(validarCobertura({ ...db, agendamentos: [agenda, { ...agenda, id: "g2", alunoId: "a5", profissionalId: "p-pers2" }] }, cobertura, hoje)).toMatch(/compromisso/);
  });
});
