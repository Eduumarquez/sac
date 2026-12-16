"use client";

import { useMemo, useState } from "react";
import { Check, ChevronRight, MessageCircle, Plus, Search, Target, UserRound } from "lucide-react";
import { alterar, useBanco } from "@/lib/db";
import { prepararConversaoLead } from "@/lib/crm";
import { dataISO, novoId } from "@/lib/datas";
import { Botao, CabecalhoPagina, Cartao, Carregando, Etiqueta, Vazio, avisar, estiloInput } from "@/components/ui";
import type { EtapaLead, Lead, OrigemLead } from "@/lib/tipos";

const ETAPAS: { id: EtapaLead; rotulo: string }[] = [
  { id: "novo", rotulo: "Novos" }, { id: "contato", rotulo: "Em contato" }, { id: "experimental", rotulo: "Experimental" },
  { id: "proposta", rotulo: "Proposta" }, { id: "ganho", rotulo: "Ganhos" }, { id: "perdido", rotulo: "Perdidos" },
];
const ORIGENS: { valor: OrigemLead; texto: string }[] = [
  { valor: "site", texto: "Site" }, { valor: "indicacao", texto: "Indicação" }, { valor: "instagram", texto: "Instagram" },
  { valor: "whatsapp", texto: "WhatsApp" }, { valor: "ex_aluno", texto: "Ex-aluno" }, { valor: "outro", texto: "Outro" },
];

export default function CRM() {
  const db = useBanco();
  const [busca, setBusca] = useState("");
  const [etapa, setEtapa] = useState<EtapaLead | "todos">("todos");
  const [novoAberto, setNovoAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [origem, setOrigem] = useState<OrigemLead>("site");
  const [planoId, setPlanoId] = useState("");
  const [convertendo, setConvertendo] = useState<string | null>(null);
  const [interacao, setInteracao] = useState<Record<string, string>>({});

  const leads = useMemo(() => db?.leads ?? [], [db]);
  const filtrados = useMemo(() => leads.filter((lead) => {
    const texto = `${lead.nome} ${lead.email ?? ""} ${lead.telefone ?? ""}`.toLocaleLowerCase("pt-BR");
    return texto.includes(busca.toLocaleLowerCase("pt-BR")) && (etapa === "todos" || lead.etapa === etapa);
  }), [busca, etapa, leads]);
  const ganhos = leads.filter((lead) => lead.etapa === "ganho").length;
  const conversao = leads.length ? Math.round((ganhos / leads.length) * 100) : 0;

  if (!db) return <Carregando />;
  const banco = db;

  async function criarLead() {
    if (!nome.trim()) return;
    const agora = new Date().toISOString();
    const lead: Lead = { id: novoId(), nome: nome.trim(), email: email.trim() || undefined, telefone: telefone.trim() || undefined, origem, etapa: "novo", criadoEm: agora, atualizadoEm: agora };
    const duplicado = leads.find((item) => (lead.email && item.email?.toLocaleLowerCase("pt-BR") === lead.email.toLocaleLowerCase("pt-BR")) || (lead.telefone && item.telefone?.replace(/\D/g, "") === lead.telefone.replace(/\D/g, "")));
    if (duplicado) { avisar(`Lead semelhante já cadastrado: ${duplicado.nome}`); return; }
    await alterar((atual) => ({ ...atual, leads: [...(atual.leads ?? []), lead] }));
    setNome(""); setEmail(""); setTelefone(""); setNovoAberto(false); avisar("Lead cadastrado");
  }

  async function mover(lead: Lead, novaEtapa: EtapaLead) {
    await alterar((atual) => ({ ...atual, leads: (atual.leads ?? []).map((item) => item.id === lead.id ? { ...item, etapa: novaEtapa, atualizadoEm: new Date().toISOString() } : item) }));
  }

  async function registrarInteracao(lead: Lead) {
    const resumo = interacao[lead.id]?.trim();
    if (!resumo) return;
    await alterar((atual) => ({ ...atual, interacoesComerciais: [...(atual.interacoesComerciais ?? []), { id: novoId(), leadId: lead.id, data: new Date().toISOString(), canal: "sistema", resumo }] }));
    setInteracao((atual) => ({ ...atual, [lead.id]: "" })); avisar("Interação registrada");
  }

  async function converter(lead: Lead) {
    if (!planoId) { avisar("Escolha um plano para converter o lead"); return; }
    const plano = banco.planos.find((item) => item.id === planoId);
    if (!plano) return;
    const agora = new Date().toISOString();
    const aluno = { id: novoId(), nome: lead.nome, email: lead.email ?? "", telefone: lead.telefone ?? "", nascimento: "", objetivo: "saude" as const, planoId, matriculadoEm: agora, status: "ativo" as const, origem: "direto" as const };
    const cobranca = { id: novoId(), alunoId: aluno.id, valorCentavos: plano.valorCentavos, vencimento: dataISO(new Date()), status: "pendente" as const };
    const resultado = prepararConversaoLead(banco, lead.id, aluno, cobranca, agora, novoId());
    if ("erro" in resultado) { avisar(resultado.erro); return; }
    await alterar((atual) => ({ ...atual, alunos: [...atual.alunos, resultado.aluno], cobrancas: [...atual.cobrancas, resultado.cobranca!], leads: (atual.leads ?? []).map((item) => item.id === lead.id ? resultado.lead : item), interacoesComerciais: [...(atual.interacoesComerciais ?? []), resultado.interacao] }));
    setConvertendo(null); avisar("Lead convertido e primeira cobrança criada");
  }

  return <main className="w-full px-4 py-8 sm:px-6 lg:px-10">
    <CabecalhoPagina titulo="CRM comercial" subtitulo="Organize oportunidades, follow-ups e conversões em um único fluxo" acao={<Botao onClick={() => setNovoAberto(true)} icone={<Plus size={17} />}>Novo lead</Botao>} />
    <div className="grid gap-3 sm:grid-cols-3"><Cartao titulo="Leads no funil"><p className="text-3xl font-bold">{leads.length}</p><p className="mt-1 text-sm text-zinc-500">registros comerciais</p></Cartao><Cartao titulo="Em acompanhamento"><p className="text-3xl font-bold">{leads.filter((l) => ["contato", "experimental", "proposta"].includes(l.etapa)).length}</p><p className="mt-1 text-sm text-zinc-500">oportunidades abertas</p></Cartao><Cartao titulo="Conversão"><p className="text-3xl font-bold">{conversao}%</p><p className="mt-1 text-sm text-zinc-500">ganhos sobre todos os leads</p></Cartao></div>
    <div className="mt-6 flex flex-col gap-2 sm:flex-row"><div className="relative flex-1"><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" /><input className={`${estiloInput} pl-10`} value={busca} onChange={(event) => setBusca(event.target.value)} placeholder="Buscar por nome, e-mail ou telefone" /></div><select className={estiloInput + " sm:w-48"} value={etapa} onChange={(event) => setEtapa(event.target.value as EtapaLead | "todos")}><option value="todos">Todas as etapas</option>{ETAPAS.map((item) => <option key={item.id} value={item.id}>{item.rotulo}</option>)}</select></div>
    {novoAberto && <Cartao className="mt-4" titulo="Novo lead"><div className="grid gap-3 sm:grid-cols-2"><input className={estiloInput} placeholder="Nome completo" value={nome} onChange={(e) => setNome(e.target.value)} /><input className={estiloInput} placeholder="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /><input className={estiloInput} placeholder="Telefone" value={telefone} onChange={(e) => setTelefone(e.target.value)} /><select className={estiloInput} value={origem} onChange={(e) => setOrigem(e.target.value as OrigemLead)}>{ORIGENS.map((item) => <option key={item.valor} value={item.valor}>{item.texto}</option>)}</select></div><div className="mt-3 flex gap-2"><Botao onClick={() => void criarLead()} disabled={!nome.trim()}>Cadastrar lead</Botao><Botao variante="secundario" onClick={() => setNovoAberto(false)}>Cancelar</Botao></div></Cartao>}
    <div className="mt-6 grid gap-4 lg:grid-cols-3">{ETAPAS.slice(0, 5).map((coluna) => <section key={coluna.id} className="min-h-44 rounded-2xl bg-zinc-100/70 p-3"><div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold text-zinc-700">{coluna.rotulo}</h2><Etiqueta>{filtrados.filter((l) => l.etapa === coluna.id).length}</Etiqueta></div><div className="space-y-3">{filtrados.filter((l) => l.etapa === coluna.id).map((lead) => <article key={lead.id} className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"><div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><UserRound size={17} /></span><div className="min-w-0 flex-1"><p className="font-semibold text-zinc-900">{lead.nome}</p><p className="truncate text-xs text-zinc-500">{lead.email ?? lead.telefone ?? "Sem contato"}</p></div></div><div className="mt-3 flex flex-wrap gap-1.5"><Etiqueta cor="azul">{ORIGENS.find((item) => item.valor === lead.origem)?.texto}</Etiqueta>{lead.proximoContatoEm && <Etiqueta>Follow-up {lead.proximoContatoEm}</Etiqueta>}</div><div className="mt-3 flex gap-2"><select className="min-w-0 flex-1 rounded-lg border border-zinc-200 px-2 py-1.5 text-xs" value={lead.etapa} onChange={(e) => void mover(lead, e.target.value as EtapaLead)} aria-label={`Etapa de ${lead.nome}`}>{ETAPAS.map((item) => <option key={item.id} value={item.id}>{item.rotulo}</option>)}</select>{lead.telefone && <a className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700" href={`https://wa.me/${lead.telefone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" aria-label={`Abrir WhatsApp de ${lead.nome}`}><MessageCircle size={16} /></a>}</div><div className="mt-3 flex gap-2"><input className="min-w-0 flex-1 rounded-lg border border-zinc-200 px-2 py-1.5 text-xs" placeholder="Registrar interação" value={interacao[lead.id] ?? ""} onChange={(e) => setInteracao((atual) => ({ ...atual, [lead.id]: e.target.value }))} /><button className="rounded-lg bg-zinc-900 px-2 text-white" onClick={() => void registrarInteracao(lead)} aria-label="Registrar interação"><Check size={15} /></button></div>{lead.etapa !== "ganho" && <button className="mt-3 flex w-full items-center justify-center gap-1 text-xs font-semibold text-blue-700 hover:underline" onClick={() => setConvertendo(lead.id)}>Converter em aluno <ChevronRight size={14} /></button>}{convertendo === lead.id && <div className="mt-3 border-t border-zinc-100 pt-3"><select className="w-full rounded-lg border border-zinc-200 px-2 py-1.5 text-xs" value={planoId} onChange={(e) => setPlanoId(e.target.value)}><option value="">Selecione o plano</option>{db.planos.filter((p) => !p.agregador).map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select><button className="mt-2 w-full rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white" onClick={() => void converter(lead)}>Confirmar conversão</button></div>}</article>)}</div></section>)}</div>
    {!filtrados.length && <div className="mt-6"><Vazio icone={<Target size={28} />}>Nenhum lead corresponde aos filtros atuais.</Vazio></div>}
  </main>;
}
