"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, CircleDollarSign, GraduationCap, ShieldCheck, UserRoundCheck, UserRoundX, Video } from "lucide-react";
import { Botao, CabecalhoPagina, Carregando, Cartao, Confirmacao, Etiqueta, Indicador } from "@/components/ui";
import { formatarDinheiro } from "@/lib/datas";
import { criarClienteNavegador } from "@/lib/supabase/client";

type AcademiaAdmin = { id: string; nome: string; ativo: boolean; criado_em: string };
type AlunoAdmin = {
  id: string;
  academia_id: string;
  nome: string;
  status: string;
  matriculado_em: string;
  cancelado_em: string | null;
  acesso_liberado: boolean;
};
type CobrancaAdmin = { aluno_id: string; valor_centavos: number; status: string };
type DadosAdmin = { academias: AcademiaAdmin[]; alunos: AlunoAdmin[]; cobrancas: CobrancaAdmin[] };
type AcaoAcesso = { tipo: "academia" | "aluno"; id: string; nome: string; liberar: boolean };

async function carregarDados(): Promise<DadosAdmin> {
  const supabase = criarClienteNavegador();
  const [academias, alunos, cobrancas] = await Promise.all([
    supabase.from("academias").select("id,nome,ativo,criado_em").order("nome"),
    supabase.from("alunos").select("id,academia_id,nome,status,matriculado_em,cancelado_em,acesso_liberado").order("nome"),
    supabase.from("cobrancas").select("aluno_id,valor_centavos,status"),
  ]);
  const erro = academias.error ?? alunos.error ?? cobrancas.error;
  if (erro) throw new Error("Não foi possível carregar os dados administrativos. Verifique as migrações e as permissões do Supabase.");
  return {
    academias: (academias.data ?? []) as AcademiaAdmin[],
    alunos: (alunos.data ?? []) as AlunoAdmin[],
    cobrancas: (cobrancas.data ?? []) as CobrancaAdmin[],
  };
}

export default function AdminPlataforma() {
  const [dados, setDados] = useState<DadosAdmin | null>(null);
  const [erro, setErro] = useState("");
  const [alterando, setAlterando] = useState("");
  const [acaoPendente, setAcaoPendente] = useState<AcaoAcesso | null>(null);

  useEffect(() => {
    let ativo = true;
    carregarDados()
      .then((resultado) => { if (ativo) setDados(resultado); })
      .catch((falha: unknown) => {
        if (ativo) setErro(falha instanceof Error ? falha.message : "Falha inesperada ao carregar o painel.");
      });
    return () => { ativo = false; };
  }, []);

  async function mudarAcesso(tipo: "academia" | "aluno", id: string, liberar: boolean) {
    const chave = `${tipo}:${id}`;
    setAlterando(chave);
    setErro("");
    try {
      const supabase = criarClienteNavegador();
      const resultado = tipo === "academia"
        ? await supabase.from("academias").update({ ativo: liberar }).eq("id", id).select("id").single()
        : await supabase.from("alunos").update({ acesso_liberado: liberar }).eq("id", id).select("id").single();
      if (resultado.error) throw resultado.error;
      setDados((atual) => atual && (tipo === "academia"
        ? { ...atual, academias: atual.academias.map((academia) => academia.id === id ? { ...academia, ativo: liberar } : academia) }
        : { ...atual, alunos: atual.alunos.map((aluno) => aluno.id === id ? { ...aluno, acesso_liberado: liberar } : aluno) }));
      try {
        setDados(await carregarDados());
      } catch {
        setErro("O acesso foi atualizado, mas não consegui recarregar os indicadores. Atualize a página.");
      }
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível atualizar o acesso. Tente novamente.");
    } finally {
      setAlterando("");
    }
  }

  if (erro && !dados) {
    return <main className="mx-auto max-w-6xl px-4 py-8"><p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{erro}</p></main>;
  }
  if (!dados) return <Carregando />;

  const agora = new Date();
  const mesAtual = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`;
  const alunosNovos = dados.alunos.filter((aluno) => aluno.matriculado_em.startsWith(mesAtual)).length;
  const academiasNovas = dados.academias.filter((academia) => academia.criado_em.startsWith(mesAtual)).length;
  const cobrancasPagas = dados.cobrancas.filter((cobranca) => cobranca.status === "pago");
  const faturamento = cobrancasPagas.reduce((total, cobranca) => total + cobranca.valor_centavos, 0);
  const alunosPagantes = new Set(cobrancasPagas.map((cobranca) => cobranca.aluno_id));
  const ltvRegistrado = alunosPagantes.size ? faturamento / alunosPagantes.size : 0;
  const canceladosNoMes = dados.alunos.filter((aluno) => aluno.cancelado_em?.startsWith(mesAtual)).length;
  const coorteInicial = dados.alunos.filter((aluno) =>
    aluno.matriculado_em < `${mesAtual}-01` &&
    (!aluno.cancelado_em || aluno.cancelado_em >= `${mesAtual}-01`),
  ).length;
  const churn = coorteInicial ? (canceladosNoMes / coorteInicial) * 100 : 0;
  const academiaPorId = new Map(dados.academias.map((academia) => [academia.id, academia.nome]));

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <CabecalhoPagina
        titulo="Administração da plataforma"
        subtitulo="Acessos e indicadores registrados no SAC"
      />
      <Link href="/admin/videos/" className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-marca-200 bg-marca-50 px-4 text-sm font-semibold text-marca-800 hover:bg-marca-100">
        <Video size={17} /> Gerenciar vídeos dos exercícios
      </Link>
      {erro && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{erro}</p>}

      <section aria-label="Indicadores da plataforma" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador rotulo="Academias ativas" valor={dados.academias.filter((academia) => academia.ativo).length} detalhe={`de ${dados.academias.length} cadastradas`} icone={<Building2 size={18} />} />
        <Indicador rotulo="Novos cadastros no mês" valor={alunosNovos + academiasNovas} detalhe={`${academiasNovas} academia(s) · ${alunosNovos} aluno(s)`} icone={<GraduationCap size={18} />} />
        <Indicador rotulo="Faturamento registrado" valor={formatarDinheiro(faturamento)} detalhe="Soma de cobranças marcadas como pagas" icone={<CircleDollarSign size={18} />} />
        <Indicador rotulo="Churn de alunos no mês" valor={`${churn.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`} detalhe={`${canceladosNoMes} cancelamento(s) na coorte do mês`} icone={<UserRoundX size={18} />} />
      </section>

      <p className="my-4 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
        O LTV abaixo é uma estimativa por aluno com base nas cobranças registradas. Ainda não há assinatura nem confirmação de pagamentos por gateway.
      </p>
      <div className="mb-6">
        <Indicador rotulo="LTV registrado por aluno pagante" valor={formatarDinheiro(ltvRegistrado)} detalhe={`${alunosPagantes.size} aluno(s) com ao menos uma cobrança paga registrada`} icone={<CircleDollarSign size={18} />} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Cartao titulo="Academias" icone={<Building2 size={18} />}>
          {!dados.academias.length ? <p className="text-sm text-zinc-500">Nenhuma academia cadastrada.</p> : (
            <ul className="divide-y divide-zinc-100">
              {dados.academias.map((academia) => (
                <li key={academia.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-zinc-900">{academia.nome}</p>
                    <p className="mt-1 text-xs text-zinc-500">{new Date(academia.criado_em).toLocaleDateString("pt-BR")}</p>
                  </div>
                  <Etiqueta cor={academia.ativo ? "verde" : "vermelho"}>{academia.ativo ? "Liberada" : "Bloqueada"}</Etiqueta>
                  <Botao
                    tamanho="sm"
                    variante={academia.ativo ? "perigo" : "secundario"}
                    disabled={alterando === `academia:${academia.id}`}
                    onClick={() => setAcaoPendente({ tipo: "academia", id: academia.id, nome: academia.nome, liberar: !academia.ativo })}
                  >
                    {academia.ativo ? "Bloquear" : "Liberar"}
                  </Botao>
                </li>
              ))}
            </ul>
          )}
        </Cartao>

        <Cartao titulo="Acesso dos alunos" icone={<ShieldCheck size={18} />}>
          {!dados.alunos.length ? <p className="text-sm text-zinc-500">Nenhum aluno cadastrado.</p> : (
            <ul className="max-h-[34rem] divide-y divide-zinc-100 overflow-y-auto">
              {dados.alunos.map((aluno) => (
                <li key={aluno.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-zinc-900">{aluno.nome}</p>
                    <p className="mt-1 truncate text-xs text-zinc-500">{academiaPorId.get(aluno.academia_id) ?? "Academia"} · {aluno.status}</p>
                  </div>
                  <Etiqueta cor={aluno.acesso_liberado ? "verde" : "vermelho"}>{aluno.acesso_liberado ? "Liberado" : "Bloqueado"}</Etiqueta>
                  <Botao
                    tamanho="sm"
                    variante={aluno.acesso_liberado ? "perigo" : "secundario"}
                    disabled={alterando === `aluno:${aluno.id}`}
                    icone={aluno.acesso_liberado ? <UserRoundX size={15} /> : <UserRoundCheck size={15} />}
                    onClick={() => setAcaoPendente({ tipo: "aluno", id: aluno.id, nome: aluno.nome, liberar: !aluno.acesso_liberado })}
                  >
                    {aluno.acesso_liberado ? "Bloquear" : "Liberar"}
                  </Botao>
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      </div>
      <Confirmacao
        aberta={acaoPendente !== null}
        titulo={`${acaoPendente?.liberar ? "Liberar" : "Bloquear"} acesso?`}
        texto={acaoPendente?.tipo === "academia"
          ? `${acaoPendente.nome}: o bloqueio impede o acesso de toda a equipe e dos alunos desta academia.`
          : `${acaoPendente?.nome}: o aluno perde acesso ao aplicativo até ser liberado novamente.`}
        rotuloConfirmar={acaoPendente?.liberar ? "Liberar acesso" : "Bloquear acesso"}
        perigoso={!acaoPendente?.liberar}
        aoConfirmar={() => {
          if (acaoPendente) void mudarAcesso(acaoPendente.tipo, acaoPendente.id, acaoPendente.liberar);
        }}
        aoFechar={() => setAcaoPendente(null)}
      />
    </main>
  );
}
