"use client";

import { useEffect, useState } from "react";
import { CalendarClock, ShieldCheck, UserRound, X } from "lucide-react";
import { alterar } from "@/lib/db";
import { agendamentosDaCobertura, coberturasDoAluno, validarCobertura } from "@/lib/coberturas";
import { dataISO, formatarData, novoId } from "@/lib/datas";
import type { BancoDados, CoberturaPersonal } from "@/lib/tipos";
import { Botao, Cartao, avisar, estiloInput } from "./ui";

export function PainelCobertura({ db, personalId }: { db: BancoDados; personalId?: string }) {
  const personal = db.profissionais.find((p) => p.id === personalId && p.papel === "personal");
  const meusAlunos = db.alunos.filter((a) => a.status === "ativo" && a.personalId === personal?.id);
  const substitutos = db.profissionais.filter((p) => p.papel === "personal" && p.id !== personal?.id);
  const primeiroSubstitutoId = substitutos[0]?.id ?? "";
  const [dia, setDia] = useState(dataISO(new Date(Date.now() + 86_400_000)));
  const [inicio, setInicio] = useState("18:00");
  const [fim, setFim] = useState("19:00");
  const [substitutoId, setSubstitutoId] = useState(primeiroSubstitutoId);
  const [alunosIds, setAlunosIds] = useState<string[]>([]);
  const [erro, setErro] = useState("");

  useEffect(() => setSubstitutoId(primeiroSubstitutoId), [personalId, primeiroSubstitutoId]);

  const futuras = db.coberturas
    .filter((c) => c.personalId === personalId && c.status === "confirmada" && c.dia >= dataISO(new Date()))
    .sort((a, b) => a.dia.localeCompare(b.dia) || a.inicio.localeCompare(b.inicio));

  function salvar() {
    if (!personalId) return;
    const cobertura: Omit<CoberturaPersonal, "id" | "status" | "criadaEm"> = {
      personalId,
      substitutoId,
      dia,
      inicio,
      fim,
      alunosIds,
    };
    const validacao = validarCobertura(db, cobertura);
    if (validacao) {
      setErro(validacao);
      return;
    }
    const coberturaId = novoId();
    const agendamentosIds = agendamentosDaCobertura(db, cobertura);
    alterar((d) => ({
      ...d,
      coberturas: [...d.coberturas, { ...cobertura, id: coberturaId, status: "confirmada", criadaEm: new Date().toISOString() }],
      agendamentosCobertura: [
        ...d.agendamentosCobertura,
        ...d.agendamentos.filter((a) => agendamentosIds.includes(a.id)).map((a) => ({ coberturaId, agendamentoId: a.id, alunoId: a.alunoId })),
      ],
      agendamentos: d.agendamentos.map((a) =>
        agendamentosIds.includes(a.id) ? { ...a, profissionalId: cobertura.substitutoId } : a,
      ),
    }));
    setErro("");
    setAlunosIds([]);
    avisar("Cobertura confirmada. Os alunos selecionados já podem ver o aviso no app.");
  }

  function cancelar(coberturaId: string) {
    alterar((d) => ({
      ...d,
      coberturas: d.coberturas.map((c) => c.id === coberturaId ? { ...c, status: "cancelada" } : c),
      agendamentos: d.agendamentos.map((a) => {
        const cobertura = d.coberturas.find((c) => c.id === coberturaId);
        const associado = d.agendamentosCobertura.some((v) => v.coberturaId === coberturaId && v.agendamentoId === a.id);
        return cobertura && associado && a.profissionalId === cobertura.substitutoId
          ? { ...a, profissionalId: cobertura.personalId }
          : a;
      }),
    }));
    avisar("Cobertura cancelada; o aviso foi removido do app dos alunos.");
  }

  return (
    <Cartao titulo="Cobertura de ausência" icone={<CalendarClock size={18} />}>
      <p className="mb-3 text-sm text-zinc-600">Avise seus alunos e combine outro personal para manter o treino sem interrupção. Não é necessário informar o motivo da ausência.</p>
      {!personalId ? <p className="text-sm text-zinc-500">Selecione seu perfil de personal para organizar uma cobertura.</p> : (
        <div className="space-y-4">
          {!substitutos.length ? <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Cadastre outro personal na equipe para oferecer cobertura.</p> : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm font-medium text-zinc-700">Dia<input type="date" min={dataISO(new Date())} className={`${estiloInput} mt-1`} value={dia} onChange={(e) => setDia(e.target.value)} /></label>
                <label className="block text-sm font-medium text-zinc-700">Personal substituto<select className={`${estiloInput} mt-1`} value={substitutoId} onChange={(e) => setSubstitutoId(e.target.value)}><option value="">Selecione</option>{substitutos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
                <label className="block text-sm font-medium text-zinc-700">Início<input type="time" className={`${estiloInput} mt-1`} value={inicio} onChange={(e) => setInicio(e.target.value)} /></label>
                <label className="block text-sm font-medium text-zinc-700">Término<input type="time" className={`${estiloInput} mt-1`} value={fim} onChange={(e) => setFim(e.target.value)} /></label>
              </div>
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-zinc-700">Alunos que precisam do aviso</legend>
                {!meusAlunos.length ? <p className="text-sm text-zinc-500">Você não tem alunos ativos atribuídos.</p> : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {meusAlunos.map((aluno) => (
                      <label key={aluno.id} className="flex items-center gap-2 rounded-xl bg-zinc-50 p-2.5 text-sm">
                        <input type="checkbox" checked={alunosIds.includes(aluno.id)} onChange={(e) => setAlunosIds((ids) => e.target.checked ? [...ids, aluno.id] : ids.filter((id) => id !== aluno.id))} />
                        {aluno.nome}
                      </label>
                    ))}
                  </div>
                )}
              </fieldset>
              {erro && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{erro}</p>}
              <Botao onClick={salvar} disabled={!substitutos.length || !meusAlunos.length}>Confirmar cobertura</Botao>
            </>
          )}
          {futuras.length > 0 && (
            <section className="border-t border-zinc-100 pt-3">
              <h3 className="mb-2 text-sm font-semibold">Coberturas futuras</h3>
              <ul className="space-y-2">
                {futuras.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 rounded-xl bg-zinc-50 p-3 text-sm">
                    <span className="min-w-0 flex-1">{formatarData(c.dia)} · {c.inicio}–{c.fim}<span className="block text-xs text-zinc-500">{db.profissionais.find((p) => p.id === c.substitutoId)?.nome} · {c.alunosIds.length} aluno(s)</span></span>
                    <button className="rounded-lg p-2 text-zinc-500 hover:bg-red-50 hover:text-red-700" onClick={() => cancelar(c.id)} aria-label="Cancelar cobertura"><X size={16} /></button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </Cartao>
  );
}

export function AvisosCobertura({ db, alunoId }: { db: BancoDados; alunoId: string }) {
  const coberturas = coberturasDoAluno(db, alunoId);
  if (!coberturas.length) return null;
  return (
    <section aria-label="Avisos sobre seu personal" className="mb-4 space-y-2">
      {coberturas.map((c) => {
        const personal = db.profissionais.find((p) => p.id === c.personalId)?.nome ?? "Seu personal";
        const substituto = db.profissionais.find((p) => p.id === c.substitutoId)?.nome ?? "outro personal da equipe";
        return (
          <article key={c.id} className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sky-950">
            <h2 className="flex items-center gap-2 font-semibold"><ShieldCheck size={18} /> Seu treino está garantido</h2>
            <p className="mt-1 text-sm">{personal} estará ausente em {formatarData(c.dia)}, das {c.inicio} às {c.fim}. {substituto} fará seu acompanhamento.</p>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-sky-800"><UserRound size={14} /> Seu treino e seu acompanhamento continuam; não é necessário remarcar.</p>
          </article>
        );
      })}
    </section>
  );
}
