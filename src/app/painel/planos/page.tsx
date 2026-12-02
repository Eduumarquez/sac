"use client";

import { useState } from "react";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { alterar, useBanco } from "@/lib/db";
import { formatarDinheiro, novoId } from "@/lib/datas";
import { reaisParaCentavos } from "@/lib/metricas-plataforma";
import type { Plano } from "@/lib/tipos";
import { Botao, CabecalhoPagina, Campo, Carregando, Cartao, Confirmacao, Etiqueta, Vazio, avisar, estiloInput } from "@/components/ui";

type Formulario = {
  id?: string; nome: string; valor: string; meses: string; personal: boolean; nutri: boolean; descricao: string;
  agregador: "" | "wellhub" | "totalpass";
};
const VAZIO: Formulario = { nome: "", valor: "", meses: "1", personal: false, nutri: false, descricao: "", agregador: "" };

const paraFormulario = (p: Plano): Formulario => ({
  id: p.id, nome: p.nome, valor: (p.valorCentavos / 100).toFixed(2).replace(".", ","), meses: String(p.periodicidadeMeses),
  personal: p.incluiPersonal, nutri: p.incluiNutricionista, descricao: p.descricao, agregador: p.agregador ?? "",
});

export default function PlanosDaAcademia() {
  const db = useBanco();
  const [form, setForm] = useState<Formulario | null>(null);
  const [erro, setErro] = useState("");
  const [remover, setRemover] = useState<Plano | null>(null);
  if (!db) return <Carregando />;

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const valor = form.agregador ? 0 : reaisParaCentavos(form.valor);
    const meses = Number(form.meses);
    if (form.nome.trim().length < 2) return setErro("Dê um nome ao plano.");
    if (valor === null) return setErro("Valor inválido. Use, por exemplo, 129,90.");
    if (!Number.isInteger(meses) || meses < 1 || meses > 24) return setErro("A cobrança deve ser a cada 1 a 24 meses.");
    const plano: Plano = {
      id: form.id ?? novoId(), nome: form.nome.trim(), valorCentavos: valor, periodicidadeMeses: meses,
      incluiPersonal: form.personal, incluiNutricionista: form.nutri, descricao: form.descricao.trim(),
      agregador: form.agregador || undefined,
    };
    alterar((d) => ({ ...d, planos: form.id ? d.planos.map((p) => (p.id === form.id ? plano : p)) : [...d.planos, plano] }));
    avisar(form.id ? "Plano atualizado" : "Plano criado");
    setForm(null);
    setErro("");
  }

  const emUso = (id: string) => db.alunos.filter((a) => a.planoId === id && a.status !== "cancelado").length;

  return (
    <main className="w-full px-4 py-8 sm:px-6 lg:px-10">
      <CabecalhoPagina
        titulo="Planos"
        subtitulo="O que a academia vende na matrícula"
        voltar={{ href: "/painel/", rotulo: "Painel" }}
        acao={!form && <Botao icone={<Plus size={18} />} onClick={() => { setForm(VAZIO); setErro(""); }}>Novo plano</Botao>}
      />

      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <Cartao titulo="Planos da academia" icone={<Tags size={18} />}>
          {!db.planos.length ? (
            <Vazio acao={<Botao onClick={() => setForm(VAZIO)}>Criar o primeiro plano</Botao>}>Nenhum plano ainda. Crie pelo menos um para fazer matrículas.</Vazio>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {db.planos.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-zinc-900">
                      {p.nome}
                      {p.agregador && <Etiqueta cor="azul">{p.agregador === "wellhub" ? "Wellhub" : "Totalpass"}</Etiqueta>}
                      {p.incluiPersonal && <Etiqueta>Personal</Etiqueta>}
                      {p.incluiNutricionista && <Etiqueta>Nutricionista</Etiqueta>}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {p.agregador ? "Pago pelo agregador" : `${formatarDinheiro(p.valorCentavos)} a cada ${p.periodicidadeMeses === 1 ? "mês" : `${p.periodicidadeMeses} meses`}`}
                      {" · "}{emUso(p.id)} aluno(s)
                    </p>
                  </div>
                  <Botao tamanho="sm" variante="secundario" icone={<Pencil size={15} />} onClick={() => { setForm(paraFormulario(p)); setErro(""); }}>Editar</Botao>
                  <Botao tamanho="sm" variante="secundario" icone={<Trash2 size={15} />} disabled={emUso(p.id) > 0} onClick={() => setRemover(p)}>Remover</Botao>
                </li>
              ))}
            </ul>
          )}
        </Cartao>

        {form && (
          <Cartao titulo={form.id ? "Editar plano" : "Novo plano"}>
            <form onSubmit={salvar} noValidate className="space-y-3">
              <Campo rotulo="Nome"><input className={estiloInput} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder="Mensal, Trimestral, Completo..." /></Campo>
              <Campo rotulo="Tipo">
                <select className={estiloInput} value={form.agregador} onChange={(e) => setForm({ ...form, agregador: e.target.value as Formulario["agregador"] })}>
                  <option value="">Plano da academia</option>
                  <option value="wellhub">Wellhub</option>
                  <option value="totalpass">Totalpass</option>
                </select>
              </Campo>
              {!form.agregador && (
                <div className="grid grid-cols-2 gap-3">
                  <Campo rotulo="Valor (R$)"><input inputMode="decimal" className={estiloInput} value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} /></Campo>
                  <Campo rotulo="Cobrar a cada (meses)"><input inputMode="numeric" className={estiloInput} value={form.meses} onChange={(e) => setForm({ ...form, meses: e.target.value })} /></Campo>
                </div>
              )}
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="flex items-center gap-2"><input type="checkbox" checked={form.personal} onChange={(e) => setForm({ ...form, personal: e.target.checked })} /> Inclui personal</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={form.nutri} onChange={(e) => setForm({ ...form, nutri: e.target.checked })} /> Inclui nutricionista</label>
              </div>
              <Campo rotulo="Descrição" dica="Aparece para o aluno na matrícula."><textarea rows={2} className={estiloInput} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} /></Campo>
              {erro && <p role="alert" className="text-sm text-red-700">{erro}</p>}
              <div className="flex gap-2">
                <Botao type="submit" className="flex-1">Salvar</Botao>
                <Botao type="button" variante="secundario" onClick={() => { setForm(null); setErro(""); }}>Cancelar</Botao>
              </div>
            </form>
          </Cartao>
        )}
      </div>

      <Confirmacao
        aberta={remover !== null}
        titulo="Remover plano?"
        texto={`${remover?.nome} deixa de aparecer na matrícula.`}
        rotuloConfirmar="Remover"
        perigoso
        aoConfirmar={() => { if (remover) { alterar((d) => ({ ...d, planos: d.planos.filter((p) => p.id !== remover.id) })); avisar("Plano removido"); } }}
        aoFechar={() => setRemover(null)}
      />
    </main>
  );
}
