import type { PapelSessao, Sessao } from "../sessao";
import { criarClienteNavegador, supabaseConfigurado } from "./client";

type AcademiaRelacionada = { nome: string } | { nome: string }[] | null;

export type MembroAutenticado = {
  id: string;
  academia_id: string;
  nome: string;
  papel: string;
  papeis?: string[];
  academias?: AcademiaRelacionada;
};

export type AlunoAutenticado = {
  id: string;
  academia_id: string;
  nome: string;
  status?: string;
  academias?: AcademiaRelacionada;
};

const papelDaEquipe: Record<string, Exclude<PapelSessao, "demo" | "aluno"> | undefined> = {
  dono: "dono",
  recepcao: "recepcao",
  professor: "personal",
  personal: "personal",
  nutricionista: "nutricionista",
  fisioterapeuta: "fisioterapeuta",
};

function nomeDaAcademia(relacao?: AcademiaRelacionada): string | undefined {
  const registro = Array.isArray(relacao) ? relacao[0] : relacao;
  return registro?.nome;
}

export function sessoesDoUsuario(
  equipe: MembroAutenticado[],
  alunos: AlunoAutenticado[],
  admin?: Sessao,
): Sessao[] {
  const sessoes: Sessao[] = admin ? [admin] : [];
  const adicionadas = new Set<string>();

  for (const membro of equipe) {
    const nome = membro.nome.trim();
    const papeis = membro.papeis?.length ? membro.papeis : [membro.papel];
    for (const papel of papeis) {
      const papelSessao = papelDaEquipe[papel];
      if (!papelSessao) continue;
      const chave = `${membro.academia_id}:${membro.id}:${papelSessao}`;
      if (adicionadas.has(chave)) continue;
      adicionadas.add(chave);
      sessoes.push({
        papel: papelSessao,
        id: membro.id,
        nome,
        academiaId: membro.academia_id,
        academiaNome: nomeDaAcademia(membro.academias),
      });
    }
  }

  for (const aluno of alunos) {
    if (aluno.status === "cancelado") continue;
    const chave = `${aluno.academia_id}:${aluno.id}:aluno`;
    if (adicionadas.has(chave)) continue;
    adicionadas.add(chave);
    sessoes.push({
      papel: "aluno",
      id: aluno.id,
      nome: aluno.nome.trim(),
      academiaId: aluno.academia_id,
      academiaNome: nomeDaAcademia(aluno.academias),
    });
  }

  return sessoes;
}

export type ResultadoLoginSupabase =
  | { sessoes: Sessao[] }
  | { semPerfil: true; email: string; nome: string }
  | { erro: string };

type ClienteSupabase = ReturnType<typeof criarClienteNavegador>;
type UsuarioAuth = { id: string; email?: string | null; app_metadata?: Record<string, unknown>; user_metadata?: Record<string, unknown> };

const nomeDoUsuario = (usuario: UsuarioAuth, padrao: string) =>
  typeof usuario.user_metadata?.full_name === "string" && usuario.user_metadata.full_name.trim()
    ? usuario.user_metadata.full_name.trim()
    : padrao;

/** Liga a conta às matrículas e convites do mesmo e-mail e devolve os perfis dela. */
export async function carregarSessoes(supabase: ClienteSupabase, usuario: UsuarioAuth): Promise<Sessao[] | { erro: string }> {
  const vinculo = await supabase.rpc("vincular_minha_conta");
  if (vinculo.error) return { erro: "Não foi possível verificar seus acessos. Tente novamente em instantes." };

  const [equipe, alunos] = await Promise.all([
    supabase
      .from("equipe")
      .select("id, academia_id, nome, papel, papeis, academias(nome)")
      .eq("usuario_id", usuario.id),
    supabase
      .from("alunos")
      .select("id, academia_id, nome, status, academias(nome)")
      .eq("usuario_id", usuario.id),
  ]);
  if (equipe.error || alunos.error) return { erro: "Não foi possível carregar seus perfis. Tente novamente em instantes." };

  const sessaoAdmin: Sessao | undefined = usuario.app_metadata?.role === "platform_admin"
    ? { papel: "admin", id: usuario.id, nome: nomeDoUsuario(usuario, "Administrador") }
    : undefined;
  return sessoesDoUsuario(
    (equipe.data ?? []) as MembroAutenticado[],
    (alunos.data ?? []) as AlunoAutenticado[],
    sessaoAdmin,
  );
}

function mensagemErroLogin(mensagem: string): string {
  if (/email not confirmed/i.test(mensagem)) return "Confirme seu e-mail pelo link que enviamos antes de entrar.";
  return "E-mail ou senha inválidos.";
}

export async function entrarComSupabase(email: string, senha: string): Promise<ResultadoLoginSupabase> {
  if (!supabaseConfigurado()) return { erro: "O acesso integrado ainda não está configurado." };

  const supabase = criarClienteNavegador();
  const { data: autenticacao, error: erroAutenticacao } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password: senha,
  });
  if (erroAutenticacao || !autenticacao.user) return { erro: mensagemErroLogin(erroAutenticacao?.message ?? "") };

  const resultado = await carregarSessoes(supabase, autenticacao.user);
  if ("erro" in resultado) {
    await supabase.auth.signOut();
    return resultado;
  }
  if (resultado.length) return { sessoes: resultado };
  // Conta sem perfil: continua logada para poder criar a própria academia.
  return { semPerfil: true, email: autenticacao.user.email ?? email, nome: nomeDoUsuario(autenticacao.user, "") };
}

/** Explica em português por que o cadastro falhou (códigos de erro do Supabase Auth). */
export function mensagemErroCadastro(codigo?: string, mensagem = ""): string {
  const c = codigo ?? "";
  if (c === "email_address_not_authorized" || /not authorized/i.test(mensagem)) {
    return "O envio de e-mails de confirmação ainda não está liberado no sistema, então não conseguimos criar sua conta agora. Avise a academia e tente de novo mais tarde.";
  }
  if (c === "over_email_send_rate_limit" || /email rate limit/i.test(mensagem)) {
    return "Muitas contas foram criadas na última hora e o envio de e-mails está temporariamente no limite. Tente de novo em alguns minutos.";
  }
  if (c === "over_request_rate_limit" || /rate limit/i.test(mensagem)) return "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.";
  if (c === "email_address_invalid" || /email address .* is invalid/i.test(mensagem)) return "Este e-mail não é aceito. Confira se digitou certo ou use outro e-mail.";
  if (c === "weak_password" || /password/i.test(mensagem)) return "Senha fraca. Use pelo menos 8 caracteres, misturando letras e números.";
  if (c === "signup_disabled") return "Novos cadastros estão desativados no momento. Fale com a academia.";
  if (c === "user_already_exists" || c === "email_exists") return "Já existe uma conta com este e-mail. Entre com sua senha.";
  return "Não foi possível criar a conta. Confira o e-mail e tente novamente.";
}

export type ResultadoCadastro = { confirmarEmail: true } | { erro: string };

export function enderecoDeRetorno(origem: string, basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ""): string {
  return `${origem}${basePath}/entrar/?confirmado=1`;
}

export async function cadastrarComSupabase(nome: string, email: string, senha: string): Promise<ResultadoCadastro> {
  if (!supabaseConfigurado()) return { erro: "O cadastro ainda não está disponível neste site." };
  const supabase = criarClienteNavegador();
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password: senha,
    options: {
      data: { full_name: nome.trim() },
      emailRedirectTo: enderecoDeRetorno(window.location.origin),
    },
  });
  if (error) return { erro: mensagemErroCadastro(error.code, error.message) };
  // Se o e-mail já tinha conta, o Supabase não revela: a pessoa recebe o aviso por e-mail.
  if (data.session) await supabase.auth.signOut();
  return { confirmarEmail: true };
}

export async function criarAcademia(nome: string, responsavel: string, cnpj: string): Promise<{ sessao: Sessao } | { erro: string }> {
  const supabase = criarClienteNavegador();
  const { data: usuario } = await supabase.auth.getUser();
  if (!usuario.user) return { erro: "Sua sessão expirou. Entre de novo para criar a academia." };
  const criada = await supabase.rpc("criar_academia", { p_nome: nome, p_nome_responsavel: responsavel, p_cnpj: cnpj || null });
  if (criada.error) return { erro: criada.error.message || "Não foi possível criar a academia." };
  const sessoes = await carregarSessoes(supabase, usuario.user);
  if ("erro" in sessoes) return sessoes;
  const dono = sessoes.find((s) => s.papel === "dono" && s.academiaId === criada.data);
  return dono ? { sessao: dono } : { erro: "A academia foi criada, mas não consegui abrir o painel. Entre de novo." };
}

export async function sairDoSupabase(): Promise<string | null> {
  if (!supabaseConfigurado()) return null;
  try {
    const { error } = await criarClienteNavegador().auth.signOut();
    return error ? "Não foi possível encerrar a sessão. Tente novamente." : null;
  } catch {
    return "Não foi possível conectar ao serviço de autenticação para encerrar a sessão.";
  }
}

/** Manda o e-mail com o link para criar uma senha nova. */
export async function pedirRecuperacaoSenha(email: string): Promise<{ ok: true } | { erro: string }> {
  if (!supabaseConfigurado()) return { erro: "A recuperação de senha ainda não está disponível neste site." };
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const { error } = await criarClienteNavegador().auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: `${window.location.origin}${base}/nova-senha/`,
  });
  // Por segurança, não dizemos se o e-mail tem conta: só os erros de envio aparecem.
  if (error) return { erro: mensagemErroCadastro(error.code, error.message) };
  return { ok: true };
}

/** Grava a senha nova de quem abriu o link do e-mail. */
export async function definirNovaSenha(senha: string): Promise<{ ok: true } | { erro: string }> {
  const supabase = criarClienteNavegador();
  const { data } = await supabase.auth.getSession();
  if (!data.session) return { erro: "O link expirou ou já foi usado. Peça um novo em \"Esqueci minha senha\"." };
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) {
    if (error.code === "same_password") return { erro: "A senha nova precisa ser diferente da anterior." };
    return { erro: mensagemErroCadastro(error.code, error.message) };
  }
  await supabase.auth.signOut();
  return { ok: true };
}
