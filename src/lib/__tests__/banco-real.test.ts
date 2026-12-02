import { describe, expect, it } from "vitest";
import { COLECOES, diferencas, mensagemFalhaGravacao, montarBanco, ref, type Linha } from "../banco-real";
import { criarBancoDemo } from "../seed";

const AC = "00000000-0000-4000-8000-000000000001";
const base = criarBancoDemo(new Date("2026-12-02T12:00:00Z"));

describe("banco de verdade: diferenças", () => {
  it("não grava nada quando nada mudou", () => {
    expect(diferencas(base, { ...base }, AC)).toEqual([]);
  });

  it("grava só a linha nova", () => {
    const depois = { ...base, checkins: [...base.checkins, { id: "novo", alunoId: base.alunos[0].id, data: "2026-12-02T10:00:00Z" }] };
    const m = diferencas(base, depois, AC);
    expect(m).toHaveLength(1);
    expect(m[0].tabela).toBe("checkins");
    expect(m[0].gravar).toEqual([{ id: "novo", academia_id: AC, aluno_id: base.alunos[0].id, feito_em: "2026-12-02T10:00:00Z", metodo: "app" }]);
    expect(m[0].apagar).toEqual([]);
  });

  it("grava a linha alterada e apaga a removida", () => {
    const [primeiro, segundo, ...resto] = base.alunos;
    const depois = { ...base, alunos: [{ ...primeiro, nome: "Nome Novo" }, ...resto] };
    const m = diferencas(base, depois, AC).find((x) => x.tabela === "alunos")!;
    expect(m.gravar.map((l) => l.nome)).toEqual(["Nome Novo"]);
    expect(m.apagar).toEqual([{ id: segundo.id }]);
  });

  it("tira o aluno da aula apagando só a reserva", () => {
    const aula = base.aulas.find((a) => a.inscritos.length)!;
    const depois = { ...base, aulas: base.aulas.map((a) => (a.id === aula.id ? { ...a, inscritos: a.inscritos.slice(1) } : a)) };
    const m = diferencas(base, depois, AC);
    expect(m.map((x) => x.tabela)).toEqual(["reservas_aula"]);
    expect(m[0].apagar).toEqual([{ aula_id: aula.id, aluno_id: aula.inscritos[0] }]);
  });

  it("recado do aluno vai sem autor da equipe; id de demonstração vira nulo", () => {
    const aluno = base.alunos[0].id;
    const depois = { ...base, notas: [...base.notas, { id: "n1", alunoId: aluno, autorId: aluno, data: "2026-12-02T10:00:00Z", texto: "oi" }] };
    const linha = diferencas(base, depois, AC).find((x) => x.tabela === "notas_equipe")!.gravar[0];
    expect(linha.autor_id).toBeNull();
    expect(ref("p-dono")).toBeNull();
    expect(ref(AC)).toBe(AC);
  });
});

describe("banco de verdade: leitura", () => {
  it("monta as telas a partir das linhas e volta às mesmas linhas", () => {
    const linhas: Record<string, Linha[]> = {};
    for (const c of COLECOES) linhas[c.tabela] = c.extrair(base, AC);
    const lido = montarBanco("Academia X", linhas);
    expect(lido.academia.nome).toBe("Academia X");
    for (const c of ["aulas", "reservas_aula", "notas_equipe", "coberturas_personal_alunos", "treinos", "metas", "creditos"]) {
      const col = COLECOES.find((x) => x.tabela === c)!;
      expect(col.extrair(lido, AC), c).toEqual(col.extrair(base, AC));
    }
  });

  it("transforma a equipe em profissionais com uma função principal", () => {
    const db = montarBanco("A", { equipe: [
      { id: "e1", nome: "Ana", papel: "dono", papeis: ["dono", "personal"] },
      { id: "e2", nome: "Bia", papel: "professor", papeis: [] },
    ] });
    expect(db.profissionais.map((p) => p.papel)).toEqual(["personal", "personal"]);
  });
});

describe("banco de verdade: mensagens quando o banco recusa", () => {
  it("explica check-in repetido e e-mail repetido", () => {
    expect(mensagemFalhaGravacao({ code: "23505", message: 'duplicate key value violates unique constraint "checkins_um_por_dia"' })).toBe("Este aluno já fez check-in hoje.");
    expect(mensagemFalhaGravacao({ code: "23505", message: 'violates unique constraint "alunos_email_ativo_unico"' })).toMatch(/mesmo e-mail|este e-mail/);
  });
  it("repassa o motivo das regras do banco e trata falta de permissão", () => {
    expect(mensagemFalhaGravacao({ code: "23514", message: "CPF do aluno inválido." })).toMatch(/^CPF do aluno inválido\./);
    expect(mensagemFalhaGravacao({ code: "42501", message: "x" })).toMatch(/permissão/);
    expect(mensagemFalhaGravacao({ code: "XX000", message: "x" })).toMatch(/Não foi possível salvar/);
  });
});
