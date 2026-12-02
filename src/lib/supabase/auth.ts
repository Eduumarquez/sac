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

export type ResultadoLoginSupabase = { sessoes: Sessao[] } | { erro: string };

export async function entrarComSupabase(email: string, senha: string): Promise<ResultadoLoginSupabase> {
  if (!supabaseConfigurado()) return { erro: "O acesso integrado ainda não está configurado." };

  const supabase = criarClienteNavegador();
  const { data: autenticacao, error: erroAutenticacao } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password: senha,
  });
  if (erroAutenticacao || !autenticacao.user) return { erro: "E-mail ou senha inválidos." };

  const [equipe, alunos] = await Promise.all([
    supabase
      .from("equipe")
      .select("id, academia_id, nome, papel, papeis, academias(nome)")
      .eq("usuario_id", autenticacao.user.id),
    supabase
      .from("alunos")
      .select("id, academia_id, nome, status, academias(nome)")
      .eq("usuario_id", autenticacao.user.id),
  ]);

  if (equipe.error || alunos.error) {
    const { error: erroSaida } = await supabase.auth.signOut();
    return {
      erro: erroSaida
        ? "Não foi possível validar o acesso nem encerrar a sessão. Feche esta página e tente novamente."
        : "Não foi possível carregar seus perfis. Confirme se as migrações do Supabase foram aplicadas.",
    };
  }

  const sessaoAdmin: Sessao | undefined = autenticacao.user.app_metadata?.role === "platform_admin"
    ? {
        papel: "admin",
        id: autenticacao.user.id,
        nome: typeof autenticacao.user.user_metadata?.full_name === "string"
          ? autenticacao.user.user_metadata.full_name.trim() || "Administrador"
          : "Administrador",
      }
    : undefined;
  const sessoes = sessoesDoUsuario(
    (equipe.data ?? []) as MembroAutenticado[],
    (alunos.data ?? []) as AlunoAutenticado[],
    sessaoAdmin,
  );
  if (sessoes.length) return { sessoes };

  const { error: erroSaida } = await supabase.auth.signOut();
  return {
    erro: erroSaida
      ? "Sua conta ainda não tem um perfil autorizado e não foi possível encerrar a sessão. Feche esta página e tente novamente."
      : "Sua conta ainda não tem um perfil autorizado pela academia.",
  };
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
