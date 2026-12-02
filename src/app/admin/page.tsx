"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bug, Building2, CircleDollarSign, Megaphone, Repeat, TrendingDown, UserPlus, Users, Video } from "lucide-react";
import { Botao, CabecalhoPagina, Campo, Carregando, Cartao, Confirmacao, Etiqueta, Indicador, avisar, estiloInput } from "@/components/ui";
import { formatarDinheiro } from "@/lib/datas";
import { calcularMetricas, mesDe, reaisParaCentavos } from "@/lib/metricas-plataforma";
import { criarClienteNavegador } from "@/lib/supabase/client";

type AcademiaAdmin = {
  id: string;
  nome: string;
  ativo: boolean;
  criado_em: string;
  cancelada_em: string | null;
  valor_assinatura_centavos: number;
};
type DonoAdmin = { academia_id: string; nome: string; papel: string; papeis: string[] | null };
type GastoAdmin = { id: string; mes: string; canal: string; valor_centavos: number };
type ContasMes = { mes: string; contas: number; confirmadas: number };
type ErroApp = { id: number; criado_em: string; pagina: string; mensagem: string; navegador: string | null };
type DadosAdmin = {
  academias: AcademiaAdmin[];
  donos: DonoAdmin[];
  alunosPorAcademia: Map<string, number>;
  gastos: GastoAdmin[];
  contas: ContasMes[];
  erros: ErroApp[];
};
type Acao =
  | { tipo: "bloqueio"; academia: AcademiaAdmin }
  | { tipo: "cancelamento"; academia: AcademiaAdmin };

async function carregarDados(): Promise<DadosAdmin> {
  const supabase = criarClienteNavegador();
  const [academias, equipe, alunos, gastos, contas, erros] = await Promise.all([
    supabase.from("academias").select("id,nome,ativo,criado_em,cancelada_em,valor_assinatura_centavos").order("criado_em", { ascending: false }),
    supabase.from("equipe").select("academia_id,nome,papel,papeis"),
    supabase.from("alunos").select("academia_id").neq("status", "cancelado"),
    supabase.from("gastos_aquisicao").select("id,mes,canal,valor_centavos").order("mes", { ascending: false }),
    supabase.rpc("admin_contas_por_mes"),
    supabase.from("erros_app").select("id,criado_em,pagina,mensagem,navegador").order("criado_em", { ascending: false }).limit(30),
  ]);
  const erro = academias.error ?? equipe.error ?? alunos.error ?? gastos.error ?? contas.error;
  if (erro) throw new Error("Não foi possível carregar os dados da plataforma. Confirme que sua conta é admin.");
  const alunosPorAcademia = new Map<string, number>();
  for (const a of (alunos.data ?? []) as { academia_id: string }[]) {
    alunosPorAcademia.set(a.academia_id, (alunosPorAcademia.get(a.academia_id) ?? 0) + 1);
  }
  return {
    academias: (academias.data ?? []) as AcademiaAdmin[],
    donos: ((equipe.data ?? []) as DonoAdmin[]).filter((m) => m.papel === "dono" || m.papeis?.includes("dono")),
    alunosPorAcademia,
    gastos: (gastos.data ?? []) as GastoAdmin[],
    erros: erros.error ? [] : ((erros.data ?? []) as ErroApp[]),
    contas: ((contas.data ?? []) as ContasMes[]).map((c) => ({ ...c, contas: Number(c.contas), confirmadas: Number(c.confirmadas) })),
  };
}

const porcentagem = (v: number | null) => v === null ? "—" : `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
const dinheiroOuTraco = (v: number | null) => v === null ? "—" : formatarDinheiro(v);
const nomeDoMes = (iso: string) => new Date(`${iso.slice(0, 7)}-15T12:00:00Z`).toLocaleDateString("pt-BR", { month: "short", year: "numeric" });

export default function AdminPlataforma() {
  const [dados, setDados] = useState<DadosAdmin | null>(null);
  const [erro, setErro] = useState("");
  const [acao, setAcao] = useState<Acao | null>(null);
  const [precos, setPrecos] = useState<Record<string, string>>({});
  const [gasto, setGasto] = useState({ mes: mesDe(new Date()), canal: "", valor: "" });

  const recarregar = useCallback(async () => {
    try {
      setDados(await carregarDados());
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha inesperada ao carregar o painel.");
    }
  }, []);
  useEffect(() => { void recarregar(); }, [recarregar]);

  async function atualizarAcademia(id: string, mudanca: Partial<AcademiaAdmin>, aviso: string) {
    setErro("");
    const { error } = await criarClienteNavegador().from("academias").update(mudanca).eq("id", id).select("id").single();
    if (error) { setErro("Não foi possível salvar. Tente novamente."); return; }
    avisar(aviso);
    void recarregar();
  }

  async function salvarPreco(academia: AcademiaAdmin) {
    const centavos = reaisParaCentavos(precos[academia.id] ?? "");
    if (centavos === null) { setErro("Valor inválido. Use, por exemplo, 199,90."); return; }
    await atualizarAcademia(academia.id, { valor_assinatura_centavos: centavos }, "Mensalidade salva");
    setPrecos((p) => Object.fromEntries(Object.entries(p).filter(([id]) => id !== academia.id)));
  }

  async function lancarGasto(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    const centavos = reaisParaCentavos(gasto.valor);
    if (!/^\d{4}-\d{2}$/.test(gasto.mes)) return setErro("Escolha o mês do gasto.");
    if (!gasto.canal.trim()) return setErro("Informe o canal (ex.: Instagram, indicação).");
    if (centavos === null) return setErro("Valor do gasto inválido.");
    const { error } = await criarClienteNavegador().from("gastos_aquisicao").insert({ mes: `${gasto.mes}-01`, canal: gasto.canal.trim(), valor_centavos: centavos });
    if (error) { setErro("Não foi possível lançar o gasto."); return; }
    avisar("Gasto lançado");
    setGasto((g) => ({ ...g, canal: "", valor: "" }));
    void recarregar();
  }

  async function apagarGasto(id: string) {
    const { error } = await criarClienteNavegador().from("gastos_aquisicao").delete().eq("id", id);
    if (error) { setErro("Não foi possível apagar o gasto."); return; }
    void recarregar();
  }

  if (erro && !dados) {
    return <main className="w-full px-4 py-8 sm:px-6 lg:px-10"><p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{erro}</p></main>;
  }
  if (!dados) return <Carregando />;

  const m = calcularMetricas(dados.academias, dados.gastos);
  const donoPorAcademia = new Map(dados.donos.map((d) => [d.academia_id, d.nome]));
  const totalAlunos = [...dados.alunosPorAcademia.values()].reduce((s, n) => s + n, 0);
  const totalContas = dados.contas.reduce((s, c) => s + c.contas, 0);
  const contasMes = dados.contas.find((c) => c.mes.slice(0, 7) === mesDe(new Date()))?.contas ?? 0;
  const errosDia = dados.erros.filter((e) => Date.now() - new Date(e.criado_em).getTime() < 86_400_000).length;
  const semPreco = dados.academias.some((a) => !a.cancelada_em && !a.valor_assinatura_centavos);

  return (
    <main className="w-full px-4 py-8 sm:px-6 lg:px-10">
      <CabecalhoPagina titulo="Administração do SAC" subtitulo="As academias são os clientes da plataforma" />
      <Link href="/admin/videos/" className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-marca-200 bg-marca-50 px-4 text-sm font-semibold text-marca-800 hover:bg-marca-100">
        <Video size={17} /> Gerenciar vídeos dos exercícios
      </Link>
      {erro && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{erro}</p>}

      <section aria-label="Indicadores do negócio" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador rotulo="Assinantes" valor={m.assinantes} detalhe={`+${m.novasNoMes} academia(s) no mês`} icone={<Building2 size={18} />} />
        <Indicador rotulo="Faturamento mensal (MRR)" valor={formatarDinheiro(m.mrrCentavos)} detalhe={`Ticket médio ${formatarDinheiro(m.ticketMedioCentavos)}`} icone={<CircleDollarSign size={18} />} />
        <Indicador rotulo="Churn no mês" valor={porcentagem(m.churnMes)} detalhe={`${m.canceladasNoMes} cancelamento(s) de ${m.baseInicioMes} no início do mês`} icone={<TrendingDown size={18} />} destaque={m.canceladasNoMes ? "vermelho" : undefined} />
        <Indicador rotulo="LTV" valor={dinheiroOuTraco(m.ltvCentavos)} detalhe="Ticket médio ÷ churn mensal" icone={<Repeat size={18} />} />
        <Indicador rotulo="CAC no mês" valor={dinheiroOuTraco(m.cacCentavos)} detalhe={`${formatarDinheiro(m.gastoAquisicaoMesCentavos)} gastos ÷ ${m.novasNoMes} nova(s)`} icone={<Megaphone size={18} />} />
        <Indicador rotulo="Contas criadas" valor={totalContas} detalhe={`${contasMes} neste mês`} icone={<UserPlus size={18} />} />
        <Indicador rotulo="Alunos nas academias" valor={totalAlunos} detalhe="Matrículas não canceladas" icone={<Users size={18} />} />
        <Indicador rotulo="Faturamento anual (ARR)" valor={formatarDinheiro(m.mrrCentavos * 12)} detalhe="MRR × 12" icone={<CircleDollarSign size={18} />} />
      </section>

      {semPreco && (
        <p className="my-4 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
          Há academias sem mensalidade definida. Enquanto o preço não for preenchido, faturamento, ticket médio e LTV ficam zerados ou vazios.
        </p>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Cartao titulo="Academias assinantes" icone={<Building2 size={18} />}>
          {!dados.academias.length ? <p className="text-sm text-zinc-500">Nenhuma academia ainda.</p> : (
            <ul className="divide-y divide-zinc-100">
              {dados.academias.map((a) => (
                <li key={a.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="min-w-0 flex-1 truncate text-sm font-semibold text-zinc-900">{a.nome}</p>
                    {a.cancelada_em ? <Etiqueta cor="zinc">Cancelada</Etiqueta> : <Etiqueta cor={a.ativo ? "verde" : "vermelho"}>{a.ativo ? "Ativa" : "Bloqueada"}</Etiqueta>}
                  </div>
                  <p className="text-xs text-zinc-500">
                    Dono: {donoPorAcademia.get(a.id) ?? "—"} · {dados.alunosPorAcademia.get(a.id) ?? 0} aluno(s) · desde {new Date(a.criado_em).toLocaleDateString("pt-BR")}
                    {a.cancelada_em && ` · cancelou em ${new Date(a.cancelada_em).toLocaleDateString("pt-BR")}`}
                  </p>
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="flex items-center gap-2 text-xs text-zinc-600">
                      Mensalidade R$
                      <input
                        inputMode="decimal"
                        aria-label={`Mensalidade de ${a.nome}`}
                        className={`${estiloInput} h-9 w-28`}
                        value={precos[a.id] ?? (a.valor_assinatura_centavos / 100).toFixed(2).replace(".", ",")}
                        onChange={(e) => setPrecos((p) => ({ ...p, [a.id]: e.target.value }))}
                      />
                    </label>
                    {precos[a.id] !== undefined && <Botao tamanho="sm" onClick={() => void salvarPreco(a)}>Salvar</Botao>}
                    <span className="flex-1" />
                    {!a.cancelada_em && (
                      <Botao tamanho="sm" variante={a.ativo ? "perigo" : "secundario"} onClick={() => setAcao({ tipo: "bloqueio", academia: a })}>{a.ativo ? "Bloquear" : "Liberar"}</Botao>
                    )}
                    <Botao tamanho="sm" variante="secundario" onClick={() => setAcao({ tipo: "cancelamento", academia: a })}>{a.cancelada_em ? "Reativar assinatura" : "Marcar cancelamento"}</Botao>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Cartao>

        <div className="space-y-5">
          <Cartao titulo="Gastos para trazer academias" icone={<Megaphone size={18} />}>
            <form onSubmit={lancarGasto} noValidate className="grid grid-cols-2 gap-2">
              <Campo rotulo="Mês"><input type="month" className={estiloInput} value={gasto.mes} onChange={(e) => setGasto({ ...gasto, mes: e.target.value })} /></Campo>
              <Campo rotulo="Valor (R$)"><input inputMode="decimal" className={estiloInput} value={gasto.valor} onChange={(e) => setGasto({ ...gasto, valor: e.target.value })} /></Campo>
              <div className="col-span-2"><Campo rotulo="Canal"><input className={estiloInput} value={gasto.canal} onChange={(e) => setGasto({ ...gasto, canal: e.target.value })} placeholder="Instagram, indicação, evento..." /></Campo></div>
              <Botao type="submit" className="col-span-2">Lançar gasto</Botao>
            </form>
            {!!dados.gastos.length && (
              <ul className="mt-4 divide-y divide-zinc-100 text-sm">
                {dados.gastos.slice(0, 12).map((g) => (
                  <li key={g.id} className="flex items-center gap-2 py-2">
                    <span className="w-20 shrink-0 text-xs text-zinc-500">{nomeDoMes(g.mes)}</span>
                    <span className="min-w-0 flex-1 truncate">{g.canal}</span>
                    <span className="font-medium">{formatarDinheiro(g.valor_centavos)}</span>
                    <button className="text-xs text-zinc-400 hover:text-red-700" onClick={() => void apagarGasto(g.id)} aria-label={`Apagar gasto ${g.canal}`}>apagar</button>
                  </li>
                ))}
              </ul>
            )}
          </Cartao>

          <Cartao titulo={`Erros no app · ${errosDia} nas últimas 24h`} icone={<Bug size={18} />}>
            {!dados.erros.length ? <p className="text-sm text-zinc-500">Nenhum erro registrado.</p> : (
              <ul className="max-h-80 divide-y divide-zinc-100 overflow-y-auto text-sm">
                {dados.erros.map((e) => (
                  <li key={e.id} className="py-2">
                    <p className="break-words font-medium text-zinc-800">{e.mensagem}</p>
                    <p className="text-xs text-zinc-500">{new Date(e.criado_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })} · {e.pagina}</p>
                  </li>
                ))}
              </ul>
            )}
          </Cartao>

          <Cartao titulo="Contas criadas por mês" icone={<UserPlus size={18} />}>
            {!dados.contas.length ? <p className="text-sm text-zinc-500">Ninguém criou conta ainda.</p> : (
              <ul className="divide-y divide-zinc-100 text-sm">
                {[...dados.contas].reverse().slice(0, 12).map((c) => (
                  <li key={c.mes} className="flex items-center justify-between py-2">
                    <span className="text-zinc-600">{nomeDoMes(c.mes)}</span>
                    <span><strong>{c.contas}</strong> <span className="text-xs text-zinc-500">({c.confirmadas} confirmadas)</span></span>
                  </li>
                ))}
              </ul>
            )}
          </Cartao>
        </div>
      </div>

      <Confirmacao
        aberta={acao !== null}
        titulo={acao?.tipo === "bloqueio"
          ? `${acao.academia.ativo ? "Bloquear" : "Liberar"} ${acao.academia.nome}?`
          : `${acao?.academia.cancelada_em ? "Reativar" : "Cancelar"} assinatura de ${acao?.academia.nome}?`}
        texto={acao?.tipo === "bloqueio"
          ? (acao.academia.ativo ? "Ninguém da academia (equipe e alunos) consegue acessar até ser liberada de novo." : "A equipe e os alunos voltam a acessar.")
          : (acao?.academia.cancelada_em ? "A academia volta a contar como assinante." : "A academia deixa de contar como assinante e entra no churn deste mês. O acesso é bloqueado.")}
        rotuloConfirmar="Confirmar"
        perigoso={acao?.tipo === "bloqueio" ? acao.academia.ativo : !acao?.academia.cancelada_em}
        aoConfirmar={() => {
          if (!acao) return;
          const a = acao.academia;
          if (acao.tipo === "bloqueio") void atualizarAcademia(a.id, { ativo: !a.ativo }, a.ativo ? "Academia bloqueada" : "Academia liberada");
          else if (a.cancelada_em) void atualizarAcademia(a.id, { cancelada_em: null, ativo: true }, "Assinatura reativada");
          else void atualizarAcademia(a.id, { cancelada_em: new Date().toISOString(), ativo: false }, "Cancelamento registrado");
        }}
        aoFechar={() => setAcao(null)}
      />
    </main>
  );
}
