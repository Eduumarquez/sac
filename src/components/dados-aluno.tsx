"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, FileText, History, Paperclip, Trash2, UserX } from "lucide-react";
import { recarregarBancoReal } from "@/lib/banco-real";
import { criarClienteNavegador, supabaseConfigurado } from "@/lib/supabase/client";
import { useSessao } from "@/lib/sessao";
import { Botao, Cartao, Confirmacao, avisar, estiloInput } from "./ui";

const NOME_TABELA: Record<string, string> = {
  treinos: "o treino", avaliacoes_fisicas: "uma avaliação física", planos_alimentares: "o plano alimentar",
  consultas_nutricionais: "uma consulta", metas: "a meta", anamneses: "a anamnese", documentos: "um documento",
};
const NOME_CAMPO: Record<string, string> = {
  nome: "nome", divisoes: "exercícios", ativo: "ativo", peso_kg: "peso", altura_cm: "altura", gordura_pct: "gordura",
  meta_kcal: "calorias", proteina_g: "proteína", refeicoes: "refeições", orientacoes: "orientações", restricoes: "restrições",
  anotacoes: "anotações", adesao: "adesão", alvo: "alvo", prazo: "prazo", tipo: "tipo", respostas: "respostas",
  lesoes: "lesões", medicamentos: "medicamentos", observacoes: "observações", proximo_retorno: "retorno",
};
const ACAO: Record<string, string> = { criou: "criou", alterou: "alterou", apagou: "apagou" };

type Registro = { id: number; tabela: string; acao: string; autor_nome: string; campos: string[]; feito_em: string };

function SoNoSistemaReal({ titulo, icone }: { titulo: string; icone: React.ReactNode }) {
  return <Cartao titulo={titulo} icone={icone}><p className="text-sm text-zinc-500">Disponível com o sistema ligado ao banco. Na demonstração não há dados reais.</p></Cartao>;
}

/** Quem criou, alterou ou apagou treino, avaliação, plano alimentar, consulta, meta, anamnese e documentos. */
export function HistoricoAlteracoes({ alunoId }: { alunoId: string }) {
  const [lista, setLista] = useState<Registro[] | null>(null);
  const [erro, setErro] = useState("");
  const [todos, setTodos] = useState(false);
  useEffect(() => {
    if (!supabaseConfigurado()) return;
    let ativo = true;
    criarClienteNavegador().from("auditoria").select("id, tabela, acao, autor_nome, campos, feito_em")
      .eq("aluno_id", alunoId).order("feito_em", { ascending: false }).limit(100)
      .then(({ data, error }) => {
        if (!ativo) return;
        if (error) setErro("Não foi possível carregar o histórico.");
        else setLista((data ?? []) as Registro[]);
      });
    return () => { ativo = false; };
  }, [alunoId]);
  if (!supabaseConfigurado()) return <SoNoSistemaReal titulo="Histórico de alterações" icone={<History size={18} />} />;
  const visiveis = (lista ?? []).slice(0, todos ? 100 : 8);
  return (
    <Cartao titulo="Histórico de alterações" icone={<History size={18} />}>
      {erro ? <p className="text-sm text-red-700">{erro}</p> : !lista ? <p className="text-sm text-zinc-500">Carregando...</p> : !lista.length ? (
        <p className="text-sm text-zinc-500">Nenhuma alteração registrada ainda.</p>
      ) : (
        <>
          <ul className="divide-y divide-zinc-100 text-sm">
            {visiveis.map((r) => (
              <li key={r.id} className="py-2">
                <span className="font-medium">{r.autor_nome}</span> {ACAO[r.acao] ?? r.acao} {NOME_TABELA[r.tabela] ?? r.tabela}
                {r.acao === "alterou" && r.campos.length > 0 && <span className="text-zinc-500"> ({r.campos.map((c) => NOME_CAMPO[c] ?? c).join(", ")})</span>}
                <span className="block text-xs text-zinc-400">{new Date(r.feito_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</span>
              </li>
            ))}
          </ul>
          {lista.length > 8 && <button onClick={() => setTodos(!todos)} className="mt-2 text-xs font-medium text-marca-700">{todos ? "Mostrar menos" : `Ver todas (${lista.length})`}</button>}
        </>
      )}
    </Cartao>
  );
}

type Documento = { id: string; tipo: string; nome: string; caminho: string; tamanho_bytes: number; criado_em: string };
const TIPOS_ACEITOS = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const ROTULO_TIPO: Record<string, string> = { atestado: "Atestado", exame: "Exame", outro: "Outro" };

/** Atestados e exames do aluno, num arquivo privado. Só quem pode ver a saúde do aluno acessa. */
export function DocumentosAluno({ alunoId }: { alunoId: string }) {
  const sessao = useSessao();
  const academiaId = sessao?.academiaId;
  const [lista, setLista] = useState<Documento[] | null>(null);
  const [tipo, setTipo] = useState("atestado");
  const [enviando, setEnviando] = useState(false);
  const [apagar, setApagar] = useState<Documento | null>(null);
  const arquivo = useRef<HTMLInputElement>(null);

  const carregar = useCallback(async () => {
    if (!supabaseConfigurado()) return;
    const { data, error } = await criarClienteNavegador().from("documentos").select("id, tipo, nome, caminho, tamanho_bytes, criado_em")
      .eq("aluno_id", alunoId).order("criado_em", { ascending: false });
    if (error) { avisar("Não foi possível carregar os documentos."); return; }
    setLista((data ?? []) as Documento[]);
  }, [alunoId]);
  useEffect(() => { void carregar(); }, [carregar]);

  if (!supabaseConfigurado()) return <SoNoSistemaReal titulo="Documentos" icone={<Paperclip size={18} />} />;

  async function enviar(f: File) {
    if (!academiaId || !sessao) return;
    if (!TIPOS_ACEITOS.includes(f.type)) { avisar("Envie PDF, JPG, PNG ou WEBP."); return; }
    if (f.size > 10 * 1024 * 1024) { avisar("O arquivo pode ter no máximo 10 MB."); return; }
    setEnviando(true);
    const supabase = criarClienteNavegador();
    const extensao = f.name.includes(".") ? f.name.split(".").pop()!.toLowerCase().replace(/[^a-z0-9]/g, "") : "pdf";
    const caminho = `${academiaId}/${alunoId}/${crypto.randomUUID()}.${extensao}`;
    try {
      const { data: usuario } = await supabase.auth.getUser();
      const envio = await supabase.storage.from("documentos").upload(caminho, f, { contentType: f.type, upsert: false });
      if (envio.error) { avisar("Não foi possível enviar o arquivo."); return; }
      const { error } = await supabase.from("documentos").insert({
        academia_id: academiaId, aluno_id: alunoId, tipo, nome: f.name.slice(0, 200), caminho,
        tipo_mime: f.type, tamanho_bytes: f.size, enviado_por: usuario.user?.id,
      });
      if (error) {
        await supabase.storage.from("documentos").remove([caminho]);
        avisar(error.message?.includes("autorizou") ? error.message : "Não foi possível registrar o documento.");
        return;
      }
      avisar("Documento enviado");
      await carregar();
    } finally {
      setEnviando(false);
      if (arquivo.current) arquivo.current.value = "";
    }
  }

  async function abrir(d: Documento) {
    const { data, error } = await criarClienteNavegador().storage.from("documentos").createSignedUrl(d.caminho, 60);
    if (error || !data) { avisar("Não foi possível abrir o documento."); return; }
    window.open(data.signedUrl, "_blank", "noopener");
  }

  async function confirmarApagar() {
    if (!apagar) return;
    const supabase = criarClienteNavegador();
    const { error } = await supabase.storage.from("documentos").remove([apagar.caminho]);
    if (error) { avisar("Não foi possível apagar o arquivo."); return; }
    await supabase.from("documentos").delete().eq("id", apagar.id);
    avisar("Documento apagado");
    await carregar();
  }

  return (
    <Cartao titulo="Documentos" icone={<Paperclip size={18} />}>
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Tipo do documento" className={`${estiloInput} h-10 w-36`} value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="atestado">Atestado</option><option value="exame">Exame</option><option value="outro">Outro</option>
        </select>
        <input ref={arquivo} type="file" accept={TIPOS_ACEITOS.join(",")} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void enviar(f); }} />
        <Botao tamanho="sm" disabled={enviando} icone={<Paperclip size={15} />} onClick={() => arquivo.current?.click()}>{enviando ? "Enviando..." : "Enviar arquivo"}</Botao>
        <span className="text-xs text-zinc-500">PDF ou imagem, até 10 MB. Só a equipe que atende o aluno, o dono e o próprio aluno veem.</span>
      </div>
      {lista && (lista.length ? (
        <ul className="mt-3 divide-y divide-zinc-100 text-sm">
          {lista.map((d) => (
            <li key={d.id} className="flex items-center gap-3 py-2">
              <FileText size={18} className="shrink-0 text-zinc-400" />
              <button onClick={() => void abrir(d)} className="min-w-0 flex-1 truncate text-left font-medium text-marca-700 hover:underline">{d.nome}</button>
              <span className="shrink-0 text-xs text-zinc-500">{ROTULO_TIPO[d.tipo] ?? d.tipo} · {new Date(d.criado_em).toLocaleDateString("pt-BR")}</span>
              <button onClick={() => setApagar(d)} aria-label={`Apagar ${d.nome}`} className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-700"><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-sm text-zinc-500">Nenhum documento enviado.</p>)}
      <Confirmacao aberta={apagar !== null} titulo="Apagar documento?" texto={`${apagar?.nome} será apagado de vez.`} rotuloConfirmar="Apagar" perigoso aoConfirmar={() => void confirmarApagar()} aoFechar={() => setApagar(null)} />
    </Cartao>
  );
}

/** Baixa tudo o que existe sobre o aluno, em JSON (direito de acesso da LGPD). */
export async function baixarDadosDoAluno(alunoId: string, nome: string) {
  const { data, error } = await criarClienteNavegador().rpc("exportar_dados_aluno", { p_aluno_id: alunoId });
  if (error) { avisar(error.message || "Não foi possível exportar os dados."); return; }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `dados-${nome.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "aluno"}.json`;
  a.click();
  URL.revokeObjectURL(url);
  avisar("Arquivo com os dados baixado");
}

/** Para o dono: exportar e anonimizar os dados de um aluno (LGPD). */
export function DadosDoAlunoLgpd({ alunoId, nome }: { alunoId: string; nome: string }) {
  const router = useRouter();
  const [confirmar, setConfirmar] = useState(false);
  const [digitado, setDigitado] = useState("");
  const [trabalhando, setTrabalhando] = useState(false);
  if (!supabaseConfigurado()) return <SoNoSistemaReal titulo="Dados do aluno (LGPD)" icone={<UserX size={18} />} />;

  async function anonimizar() {
    setTrabalhando(true);
    try {
      const supabase = criarClienteNavegador();
      const docs = await supabase.from("documentos").select("id, caminho").eq("aluno_id", alunoId);
      const caminhos = ((docs.data ?? []) as { caminho: string }[]).map((d) => d.caminho);
      if (caminhos.length) {
        const r = await supabase.storage.from("documentos").remove(caminhos);
        if (r.error) { avisar("Não foi possível apagar os documentos do aluno."); return; }
        await supabase.from("documentos").delete().eq("aluno_id", alunoId);
      }
      const { error } = await supabase.rpc("anonimizar_aluno", { p_aluno_id: alunoId });
      if (error) { avisar(error.message || "Não foi possível anonimizar."); return; }
      recarregarBancoReal();
      avisar("Dados do aluno anonimizados");
      router.push("/painel/");
    } finally {
      setTrabalhando(false);
    }
  }

  return (
    <Cartao titulo="Dados do aluno (LGPD)" icone={<UserX size={18} />}>
      <p className="text-sm text-zinc-600">O aluno tem direito a receber uma cópia dos dados e a pedir que sejam apagados.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Botao tamanho="sm" variante="secundario" icone={<Download size={15} />} onClick={() => void baixarDadosDoAluno(alunoId, nome)}>Exportar dados</Botao>
        <Botao tamanho="sm" variante="perigo" icone={<UserX size={15} />} onClick={() => { setDigitado(""); setConfirmar(true); }}>Apagar e anonimizar</Botao>
      </div>
      {confirmar && (
        <div className="mt-3 space-y-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">
          <p>Isso apaga de vez treino, avaliações, dieta, anamnese, exames, documentos, check-ins, recados e o histórico, e tira nome, e-mail, CPF e telefone. Ficam só as mensalidades e vendas, sem identificar a pessoa. <strong>Não dá para desfazer.</strong></p>
          <p>Para confirmar, digite o nome do aluno: <strong>{nome}</strong></p>
          <input className={estiloInput} value={digitado} onChange={(e) => setDigitado(e.target.value)} aria-label="Nome do aluno para confirmar" />
          <div className="flex gap-2">
            <Botao tamanho="sm" variante="perigo" disabled={trabalhando || digitado.trim() !== nome.trim()} onClick={() => void anonimizar()}>{trabalhando ? "Apagando..." : "Apagar e anonimizar"}</Botao>
            <Botao tamanho="sm" variante="secundario" onClick={() => setConfirmar(false)}>Cancelar</Botao>
          </div>
        </div>
      )}
    </Cartao>
  );
}
