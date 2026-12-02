"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { alterar } from "@/lib/db";
import { recarregarBancoReal } from "@/lib/banco-real";
import { criarClienteNavegador, supabaseConfigurado } from "@/lib/supabase/client";
import { formatarData } from "@/lib/datas";
import { VERSAO_TERMO_SAUDE } from "@/lib/lgpd";
import type { BancoDados } from "@/lib/tipos";
import { Botao, Cartao, Confirmacao, avisar } from "./ui";
import { baixarDadosDoAluno } from "./dados-aluno";

/** No app do aluno: ver, revogar e dar de novo a autorização para dados de saúde. */
export function PrivacidadeAluno({ db, alunoId }: { db: BancoDados; alunoId: string }) {
  const aluno = db.alunos.find((a) => a.id === alunoId);
  const [confirmar, setConfirmar] = useState(false);
  const [salvando, setSalvando] = useState(false);
  if (!aluno) return null;
  const autorizado = Boolean(aluno.consentimentoSaudeEm);

  async function definir(autorizar: boolean) {
    setSalvando(true);
    try {
      if (supabaseConfigurado()) {
        const { error } = await criarClienteNavegador().rpc("aluno_definir_consentimento_saude", { p_aluno_id: alunoId, p_autorizar: autorizar });
        if (error) { avisar(error.message || "Não foi possível salvar. Tente de novo."); return; }
        recarregarBancoReal();
      } else {
        await alterar((d) => ({ ...d, alunos: d.alunos.map((a) => (a.id === alunoId ? { ...a, consentimentoSaudeEm: autorizar ? new Date().toISOString() : undefined } : a)) }));
      }
      avisar(autorizar ? "Autorização registrada" : "Autorização revogada");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Cartao titulo="Privacidade" icone={<ShieldCheck size={18} />}>
      {autorizado ? (
        <p className="text-sm text-zinc-600">Você autorizou a equipe a usar seus dados de saúde (anamnese, medidas e evolução) em {formatarData(aluno.consentimentoSaudeEm!)}. Termo {VERSAO_TERMO_SAUDE}.</p>
      ) : (
        <p className="text-sm text-zinc-600">Você não autorizou o uso dos seus dados de saúde. A equipe não consegue registrar avaliações, plano alimentar ou exames até você autorizar.</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Botao tamanho="sm" variante="secundario" disabled={salvando} onClick={() => (autorizado ? setConfirmar(true) : void definir(true))}>
          {autorizado ? "Revogar autorização" : "Autorizar uso dos dados de saúde"}
        </Botao>
        {supabaseConfigurado() && <Botao tamanho="sm" variante="secundario" onClick={() => void baixarDadosDoAluno(alunoId, aluno.nome)}>Baixar meus dados</Botao>}
      </div>
      <p className="mt-2 text-xs text-zinc-500">Para apagar seus dados, peça à academia: ela faz isso pelo sistema.</p>
      <Confirmacao
        aberta={confirmar}
        titulo="Revogar a autorização?"
        texto="O que já foi registrado continua guardado, mas a equipe não consegue registrar novas avaliações, planos alimentares ou exames até você autorizar de novo."
        rotuloConfirmar="Revogar"
        perigoso
        aoConfirmar={() => void definir(false)}
        aoFechar={() => setConfirmar(false)}
      />
    </Cartao>
  );
}
