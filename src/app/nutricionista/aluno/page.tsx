"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useBanco } from "@/lib/db";
import { useMeuIdNaEquipe } from "@/lib/sessao";
import { Abas, Cartao, Carregando, GraficoLinha, Vazio } from "@/components/ui";
import { CabecalhoAluno, Frequencia, HistoricoConsultas, PlanoAlimentarVisual, TreinoVisual } from "@/components/aluno";
import { EditorPlanoAlimentar, FormConsulta } from "@/components/editores";
import { LinhaDoTempo } from "@/components/equipe";
import { MetaAluno } from "@/components/meta";
import { AgendarAtendimento } from "@/components/agenda";
import { ExamesAluno } from "@/components/saude";
import { DocumentosAluno, HistoricoAlteracoes } from "@/components/dados-aluno";

type Aba = "consulta" | "plano" | "exames" | "evolucao" | "treino" | "equipe";

function Detalhe() {
  const db = useBanco();
  const meuId = useMeuIdNaEquipe("p-nutri1");
  const id = useSearchParams().get("id") ?? "";
  const [aba, setAba] = useState<Aba>("consulta");
  const [editando, setEditando] = useState(false);
  const [registrando, setRegistrando] = useState(false);
  if (!db) return <Carregando />;
  const aluno = db.alunos.find((a) => a.id === id);
  if (!aluno) return <main className="w-full px-4 py-8 sm:px-6 lg:px-10"><Vazio>Paciente não encontrado.</Vazio></main>;
  const nutriId = meuId === "p-nutri1" ? aluno.nutricionistaId ?? meuId : meuId;
  const plano = db.planosAlimentares.find((p) => p.alunoId === id && p.ativo);
  const pesos = [
    ...db.consultas.filter((c) => c.alunoId === id && c.pesoKg).map((c) => ({ x: new Date(c.data), y: c.pesoKg! })),
    ...db.avaliacoes.filter((a) => a.alunoId === id).map((a) => ({ x: new Date(a.data), y: a.pesoKg })),
  ];
  const adesao = db.consultas.filter((c) => c.alunoId === id && c.adesao).map((c) => ({ x: new Date(c.data), y: c.adesao! }));

  return (
    <main className="w-full space-y-5 px-4 py-6 sm:px-6 lg:px-10">
      <Link href="/nutricionista/" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900">← Meus pacientes</Link>
      <CabecalhoAluno db={db} alunoId={id} />
      <MetaAluno db={db} alunoId={id} autorId={nutriId} />
      <Abas<Aba> atual={aba} aoTrocar={setAba} abas={[{ id: "consulta", rotulo: "Consultas" }, { id: "plano", rotulo: "Plano alimentar" }, { id: "exames", rotulo: "Exames" }, { id: "evolucao", rotulo: "Evolução" }, { id: "treino", rotulo: "Treino" }, { id: "equipe", rotulo: "Equipe" }]} />

      {aba === "exames" && <ExamesAluno db={db} alunoId={id} quem="nutricionista" />}
      {aba === "equipe" && <LinhaDoTempo db={db} alunoId={id} autorId={nutriId} />}
      {aba === "equipe" && <div className="grid gap-3 xl:grid-cols-2"><DocumentosAluno alunoId={id} /><HistoricoAlteracoes alunoId={id} /></div>}

      {aba === "consulta" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Cartao titulo="Nova consulta" acao={!registrando && <button className="rounded-lg px-2 py-1 text-sm font-medium text-marca-700 hover:bg-marca-50" onClick={() => setRegistrando(true)}>Registrar</button>}>
            {registrando ? <FormConsulta alunoId={id} nutricionistaId={nutriId} aoSalvar={() => setRegistrando(false)} /> : <p className="text-sm text-zinc-500">Registre peso, adesão ao plano, anotações e o próximo retorno.</p>}
          </Cartao>
          <AgendarAtendimento db={db} alunoId={id} profissionalId={nutriId} tipo="consulta" />
          <Cartao titulo="Histórico" className="sm:col-span-2"><HistoricoConsultas db={db} alunoId={id} /></Cartao>
        </div>
      )}

      {aba === "plano" && (
        <Cartao titulo={editando ? "Montar plano alimentar" : "Plano atual"} acao={!editando && <button className="rounded-lg px-2 py-1 text-sm font-medium text-marca-700 hover:bg-marca-50" onClick={() => setEditando(true)}>{plano ? "Editar" : "Criar plano"}</button>}>
          {editando ? <EditorPlanoAlimentar alunoId={id} nutricionistaId={nutriId} atual={plano} aoSalvar={() => setEditando(false)} /> : <PlanoAlimentarVisual plano={plano} />}
        </Cartao>
      )}

      {aba === "evolucao" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Cartao titulo="Peso"><GraficoLinha pontos={pesos} unidade="kg" /></Cartao>
          <Cartao titulo="Adesão ao plano (1 a 5)"><GraficoLinha pontos={adesao} unidade="pts" /></Cartao>
          <Frequencia db={db} alunoId={id} />
        </div>
      )}

      {aba === "treino" && (
        <Cartao titulo="Treino atual (somente leitura)"><TreinoVisual treino={db.treinos.find((t) => t.alunoId === id && t.ativo)} /></Cartao>
      )}
    </main>
  );
}

export default function Pagina() {
  return <Suspense fallback={<Carregando />}><Detalhe /></Suspense>;
}
