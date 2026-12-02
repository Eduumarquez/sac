"use client";

import { useCallback, useEffect, useState } from "react";
import { MailPlus, Trash2, Users } from "lucide-react";
import { criarClienteNavegador, supabaseConfigurado } from "@/lib/supabase/client";
import { useSessao } from "@/lib/sessao";
import { emailValido } from "@/lib/mascaras";
import { Botao, CabecalhoPagina, Campo, Carregando, Cartao, Chip, Confirmacao, Etiqueta, avisar, estiloInput } from "@/components/ui";

const FUNCOES = [
  { valor: "personal", texto: "Personal" },
  { valor: "nutricionista", texto: "Nutricionista" },
  { valor: "fisioterapeuta", texto: "Fisioterapia" },
  { valor: "recepcao", texto: "Recepção" },
] as const;

const NOME_FUNCAO: Record<string, string> = {
  dono: "Dono", professor: "Personal", personal: "Personal", nutricionista: "Nutricionista",
  fisioterapeuta: "Fisioterapia", recepcao: "Recepção",
};

type Membro = { id: string; nome: string; papel: string; papeis: string[] | null; usuario_id: string };
type Convite = { id: string; nome: string; email: string; papeis: string[]; criado_em: string };
type Remocao = { tipo: "membro" | "convite"; id: string; nome: string };

const funcoesDe = (papeis: string[] | null, papel?: string) =>
  [...new Set((papeis?.length ? papeis : papel ? [papel] : []).map((p) => NOME_FUNCAO[p] ?? p))].join(", ");

export default function EquipeDaAcademia() {
  const sessao = useSessao();
  const academiaId = sessao?.papel === "dono" ? sessao.academiaId : undefined;
  const [membros, setMembros] = useState<Membro[] | null>(null);
  const [convites, setConvites] = useState<Convite[]>([]);
  const [erro, setErro] = useState("");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [funcoes, setFuncoes] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [remover, setRemover] = useState<Remocao | null>(null);

  const carregar = useCallback(async () => {
    if (!academiaId) return;
    const supabase = criarClienteNavegador();
    const [m, c] = await Promise.all([
      supabase.from("equipe").select("id, nome, papel, papeis, usuario_id").eq("academia_id", academiaId).order("nome"),
      supabase.from("convites_equipe").select("id, nome, email, papeis, criado_em").eq("academia_id", academiaId).is("aceito_em", null).order("criado_em", { ascending: false }),
    ]);
    if (m.error || c.error) { setErro("Não foi possível carregar a equipe. Atualize a página."); return; }
    setMembros((m.data ?? []) as Membro[]);
    setConvites((c.data ?? []) as Convite[]);
  }, [academiaId]);

  useEffect(() => { void carregar(); }, [carregar]);

  async function convidar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (!academiaId) return;
    if (nome.trim().length < 2) return setErro("Informe o nome da pessoa.");
    if (!emailValido(email)) return setErro("Informe um e-mail válido.");
    if (!funcoes.length) return setErro("Escolha ao menos uma função.");
    setEnviando(true);
    const { error } = await criarClienteNavegador().rpc("convidar_equipe", {
      p_academia_id: academiaId, p_email: email, p_nome: nome, p_papeis: funcoes,
    });
    setEnviando(false);
    if (error) { setErro(error.message || "Não foi possível criar o convite."); return; }
    avisar("Convite criado");
    setNome(""); setEmail(""); setFuncoes([]);
    void carregar();
  }

  async function confirmarRemocao() {
    if (!remover) return;
    const tabela = remover.tipo === "membro" ? "equipe" : "convites_equipe";
    const { error } = await criarClienteNavegador().from(tabela).delete().eq("id", remover.id);
    if (error) { setErro("Não foi possível remover. Tente novamente."); return; }
    avisar(remover.tipo === "membro" ? "Removido da equipe" : "Convite cancelado");
    void carregar();
  }

  if (!supabaseConfigurado()) {
    return <main className="w-full px-4 py-8 sm:px-6 lg:px-10"><p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">A gestão da equipe funciona só com o sistema conectado ao banco. No modo demonstração a equipe é de exemplo.</p></main>;
  }
  if (sessao && !academiaId) {
    return <main className="w-full px-4 py-8 sm:px-6 lg:px-10"><p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">Só o dono da academia gerencia a equipe.</p></main>;
  }
  if (!membros && !erro) return <Carregando />;

  return (
    <main className="w-full px-4 py-8 sm:px-6 lg:px-10">
      <CabecalhoPagina titulo="Equipe" subtitulo={sessao?.academiaNome} voltar={{ href: "/painel/", rotulo: "Painel" }} />
      {erro && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{erro}</p>}

      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <Cartao titulo="Convidar alguém" icone={<MailPlus size={18} />}>
          <form onSubmit={convidar} noValidate className="space-y-3">
            <Campo rotulo="Nome"><input className={estiloInput} value={nome} onChange={(e) => setNome(e.target.value)} /></Campo>
            <Campo rotulo="E-mail"><input type="email" className={estiloInput} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="pessoa@exemplo.com" /></Campo>
            <Campo rotulo="Função" grupo>
              <div className="flex flex-wrap gap-2">
                {FUNCOES.map((f) => (
                  <Chip key={f.valor} ativo={funcoes.includes(f.valor)} aoTocar={() => setFuncoes((atual) => atual.includes(f.valor) ? atual.filter((x) => x !== f.valor) : [...atual, f.valor])}>{f.texto}</Chip>
                ))}
              </div>
            </Campo>
            <Botao type="submit" className="w-full" disabled={enviando}>{enviando ? "Criando convite..." : "Convidar"}</Botao>
            <p className="text-xs text-zinc-500">A pessoa cria a conta no SAC com este e-mail e, ao confirmar, já entra com a função escolhida. Avise ela pelo WhatsApp.</p>
          </form>
        </Cartao>

        <div className="space-y-5">
          <Cartao titulo="Equipe" icone={<Users size={18} />}>
            <ul className="divide-y divide-zinc-100">
              {(membros ?? []).map((m) => (
                <li key={m.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-zinc-900">{m.nome}</p>
                    <p className="text-xs text-zinc-500">{funcoesDe(m.papeis, m.papel)}</p>
                  </div>
                  {m.id !== sessao?.id && (
                    <Botao tamanho="sm" variante="secundario" icone={<Trash2 size={15} />} onClick={() => setRemover({ tipo: "membro", id: m.id, nome: m.nome })}>Remover</Botao>
                  )}
                </li>
              ))}
            </ul>
          </Cartao>

          <Cartao titulo="Convites pendentes">
            {!convites.length ? <p className="text-sm text-zinc-500">Nenhum convite pendente.</p> : (
              <ul className="divide-y divide-zinc-100">
                {convites.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-zinc-900">{c.nome}</p>
                      <p className="truncate text-xs text-zinc-500">{c.email} · {funcoesDe(c.papeis)}</p>
                    </div>
                    <Etiqueta cor="amarelo">Aguardando</Etiqueta>
                    <Botao tamanho="sm" variante="secundario" onClick={() => setRemover({ tipo: "convite", id: c.id, nome: c.nome })}>Cancelar</Botao>
                  </li>
                ))}
              </ul>
            )}
          </Cartao>
        </div>
      </div>

      <Confirmacao
        aberta={remover !== null}
        titulo={remover?.tipo === "membro" ? "Remover da equipe?" : "Cancelar convite?"}
        texto={remover?.tipo === "membro" ? `${remover.nome} perde o acesso à academia na hora.` : `${remover?.nome} não vai mais entrar na equipe com este convite.`}
        rotuloConfirmar={remover?.tipo === "membro" ? "Remover" : "Cancelar convite"}
        perigoso
        aoConfirmar={() => void confirmarRemocao()}
        aoFechar={() => setRemover(null)}
      />
    </main>
  );
}
