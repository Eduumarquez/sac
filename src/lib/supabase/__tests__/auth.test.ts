import { describe, expect, it } from "vitest";
import { mensagemErroCadastro, sessoesDoUsuario } from "../auth";

describe("perfis de acesso Supabase", () => {
  it("oferece as funções múltiplas cadastradas para a mesma pessoa", () => {
    const sessoes = sessoesDoUsuario([
      {
        id: "staff-1",
        academia_id: "gym-1",
        nome: "Ana",
        papel: "personal",
        papeis: ["personal", "nutricionista"],
        academias: { nome: "Nova Era" },
      },
    ], []);

    expect(sessoes.map((sessao) => sessao.papel)).toEqual(["personal", "nutricionista"]);
    expect(sessoes[0].academiaNome).toBe("Nova Era");
  });

  it("permite que a mesma conta tenha perfil de equipe e de aluno", () => {
    const sessoes = sessoesDoUsuario([
      { id: "staff-1", academia_id: "gym-1", nome: "Ana", papel: "recepcao" },
    ], [
      { id: "student-1", academia_id: "gym-1", nome: "Ana", status: "ativo" },
    ]);

    expect(sessoes.map((sessao) => sessao.papel)).toEqual(["recepcao", "aluno"]);
  });

  it("ignora função desconhecida e aluno cancelado", () => {
    const sessoes = sessoesDoUsuario([
      { id: "staff-1", academia_id: "gym-1", nome: "Ana", papel: "administrador" },
    ], [
      { id: "student-1", academia_id: "gym-1", nome: "Ana", status: "cancelado" },
    ]);

    expect(sessoes).toEqual([]);
  });

  it("inclui o acesso de administrador da plataforma sem perfil de academia", () => {
    const admin = { papel: "admin" as const, id: "auth-admin", nome: "Admin" };
    expect(sessoesDoUsuario([], [], admin)).toEqual([admin]);
  });
});

describe("mensagens de erro do cadastro", () => {
  it("explica quando o envio de e-mail não está liberado", () => {
    expect(mensagemErroCadastro("email_address_not_authorized")).toMatch(/envio de e-mails de confirmação ainda não está liberado/);
    expect(mensagemErroCadastro(undefined, "Email address not authorized")).toMatch(/não está liberado/);
  });
  it("diferencia limite de e-mails, tentativas, e-mail inválido e senha fraca", () => {
    expect(mensagemErroCadastro("over_email_send_rate_limit")).toMatch(/limite/);
    expect(mensagemErroCadastro("over_request_rate_limit")).toMatch(/Muitas tentativas/);
    expect(mensagemErroCadastro("email_address_invalid")).toMatch(/não é aceito/);
    expect(mensagemErroCadastro("weak_password")).toMatch(/Senha fraca/);
    expect(mensagemErroCadastro("algo_novo", "falhou")).toMatch(/Não foi possível criar a conta/);
  });
});
