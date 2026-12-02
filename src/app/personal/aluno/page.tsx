"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useBanco } from "@/lib/db";
import { useMeuIdNaEquipe } from "@/lib/sessao";
import { Abas, Cartao, Carregando, Vazio } from "@/components/ui";
import { CabecalhoAluno, EvolucaoCargas, EvolucaoCorporal, Frequencia, PlanoAlimentarVisual, TreinoVisual } from "@/components/aluno";
import { EditorTreino, FormAvaliacao } from "@/components/editores";
import { FeedbacksDoAluno, LinhaDoTempo } from "@/components/equipe";
import { MetaAluno } from "@/components/meta";
import { AgendarAtendimento } from "@/components/agenda";
import { SessoesDoAluno } from "@/components/loja";
import { EncaminharFisio } from "@/components/saude";
import { DocumentosAluno, HistoricoAlteracoes } from "@/components/dados-aluno";

type Aba = "treino" | "avaliacao" | "evolucao" | "nutricao" | "equipe";

function Detalhe() {
  const db = useBanco();
  const meuId = useMeuIdNaEquipe("p-pers1");
  const id = useSearchParams().get("id") ?? "";
  const [aba, setAba] = useState<Aba>("treino");
  const [editando, setEditando] = useState(false);
  const [avaliando, setAvaliando] = useState(false);
  if (!db) return <Carregando />;
  const aluno = db.alunos.find((a) => a.id === id);
  if (!aluno) return <main className="w-full px-4 py-8 sm:px-6 lg:px-10"><Vazio>Aluno não encontrado.</Vazio></main>;
  const treino = db.treinos.find((t) => t.alunoId === id && t.ativo);
  const personalId = meuId === "p-pers1" ? aluno.personalId ?? meuId : meuId;
  const ultimaAltura = db.avaliacoes.filter((a) => a.alunoId === id).sort((a, b) => b.data.localeCompare(a.data))[0]?.alturaCm;

  return (
    <main className="w-full space-y-5 px-4 py-6 sm:px-6 lg:px-10">
      <Link href="/personal/" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900">← Meus alunos</Link>
      <CabecalhoAluno db={db} alunoId={id} />
      <MetaAluno db={db} alunoId={id} autorId={personalId} />
      <Abas<Aba> atual={aba} aoTrocar={setAba} abas={[{ id: "treino", rotulo: "Treino" }, { id: "avaliacao", rotulo: "Avaliação física" }, { id: "evolucao", rotulo: "Evolução" }, { id: "nutricao", rotulo: "Nutrição" }, { id: "equipe", rotulo: "Equipe" }]} />

      {aba === "treino" && (
        <Cartao titulo={editando ? "Montar treino" : "Treino atual"} acao={!editando && <button className="rounded-lg px-2 py-1 text-sm font-medium text-marca-700 hover:bg-marca-50" onClick={() => setEditando(true)}>{treino ? "Editar / renovar" : "Montar treino"}</button>}>
          {editando ? <EditorTreino alunoId={id} personalId={personalId} atual={treino} aoSalvar={() => setEditando(false)} /> : <TreinoVisual treino={treino} />}
        </Cartao>
      )}
      {aba === "treino" && !editando && <FeedbacksDoAluno db={db} alunoId={id} />}
      {aba === "treino" && !editando && <SessoesDoAluno db={db} alunoId={id} papel="personal" />}

      {aba === "equipe" && <LinhaDoTempo db={db} alunoId={id} autorId={personalId} />}
      {aba === "equipe" && <div className="grid gap-3 xl:grid-cols-2"><DocumentosAluno alunoId={id} /><HistoricoAlteracoes alunoId={id} /></div>}

      {aba === "avaliacao" && (
        <>
          <Cartao titulo="Nova avaliação" acao={!avaliando && <button className="rounded-lg px-2 py-1 text-sm font-medium text-marca-700 hover:bg-marca-50" onClick={() => setAvaliando(true)}>Registrar</button>}>
            {avaliando ? <FormAvaliacao alunoId={id} personalId={personalId} alturaAnterior={ultimaAltura} aoSalvar={() => setAvaliando(false)} /> : <p className="text-sm text-zinc-500">Registre peso, medidas e percentual de gordura. O aluno vê a evolução no app.</p>}
          </Cartao>
          <div className="grid gap-3 sm:grid-cols-2">
            <AgendarAtendimento db={db} alunoId={id} profissionalId={personalId} tipo="avaliacao" />
            <EncaminharFisio db={db} alunoId={id} deId={personalId} />
          </div>
          <EvolucaoCorporal db={db} alunoId={id} />
        </>
      )}

      {aba === "evolucao" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <EvolucaoCargas db={db} alunoId={id} />
          <Frequencia db={db} alunoId={id} />
        </div>
      )}

      {aba === "nutricao" && (
        <Cartao titulo="Plano alimentar (somente leitura)">
          <PlanoAlimentarVisual plano={db.planosAlimentares.find((p) => p.alunoId === id && p.ativo)} />
        </Cartao>
      )}
    </main>
  );
}

export default function Pagina() {
  return <Suspense fallback={<Carregando />}><Detalhe /></Suspense>;
}
