"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, MessageCircle } from "lucide-react";
import { historiaDoAluno } from "@/lib/presenca";
import { mensagemSugerida } from "@/lib/risco";
import { useNaTela } from "./Revelar";

const DIAS = ["S", "T", "Q", "Q", "S", "S", "D"];
const ALUNO = "Rafael";

/**
 * A assinatura da página: a grade de presença de um aluno.
 * As semanas entram uma a uma; os pontos rareiam; o termômetro acende o alerta;
 * a equipe manda a mensagem; ele volta. A história do produto em poucos segundos.
 */
export function GradePresenca() {
  const historia = useMemo(() => historiaDoAluno(), []);
  const semanas = Math.max(...historia.dias.map((d) => d.semana)) + 1;
  const semanaAlerta = Math.floor(historia.alerta.indice / 7);
  const [ref, visto] = useNaTela<HTMLDivElement>("0px");
  // quantas semanas já apareceram e em que ponto da história estamos
  const [mostradas, setMostradas] = useState(0);
  const [fase, setFase] = useState<"caindo" | "alerta" | "enviada" | "voltou">("caindo");
  const [rodada, setRodada] = useState(0);

  useEffect(() => {
    if (!visto) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMostradas(semanas); setFase("voltou"); return;
    }
    const timers: number[] = [];
    const em = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
    setMostradas(0); setFase("caindo");
    let t = 350;
    for (let s = 1; s <= semanaAlerta + 1; s++) { const n = s; em(t, () => setMostradas(n)); t += 230; }
    em(t + 150, () => setFase("alerta"));
    em(t + 2600, () => setFase("enviada"));
    t += 3400;
    for (let s = semanaAlerta + 2; s <= semanas; s++) { const n = s; em(t, () => setMostradas(n)); t += 260; }
    em(t + 100, () => setFase("voltou"));
    return () => timers.forEach(clearTimeout);
  }, [visto, semanas, semanaAlerta, rodada]);

  const r = historia.alerta.risco;
  const motivo = (r.motivos.find((m) => m.includes("frequência")) ?? r.motivos[0]).replace(/\b1 treinos/, "1 treino");

  return (
    <div ref={ref} className="relative">
      <div className="rounded-[28px] border border-[var(--linha)] bg-white p-5 shadow-[0_30px_80px_-40px_rgba(35,64,255,.35)] sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--cobalto-claro)] text-sm font-semibold text-[var(--cobalto)]">RL</span>
            <div>
              <p className="text-sm font-semibold">Rafael Lima</p>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--tinta-suave)]">presença · {semanas} semanas</p>
            </div>
          </div>
          <Estado fase={fase} />
        </div>

        <div className="mt-6 flex gap-3">
          <div className="grid shrink-0 grid-rows-7 gap-[var(--vao)] pt-px font-mono text-[10px] text-[var(--tinta-suave)]" aria-hidden>
            {DIAS.map((d, i) => <span key={i} className="flex h-[var(--ponto)] items-center">{d}</span>)}
          </div>
          <div
            className="grid grid-flow-col grid-rows-7 gap-[var(--vao)]"
            role="img"
            aria-label={`Grade de presença: o aluno treinava 3 vezes por semana, foi rareando, o sistema acendeu um alerta (${motivo}) e, depois da mensagem, ele voltou.`}
          >
            {historia.dias.map((d) => {
              const visivel = d.semana < mostradas;
              const alerta = d.indice === historia.alerta.indice && fase !== "caindo";
              const tipo = alerta ? "alerta" : d.treinou ? (d.fase === "depois" ? "volta" : "treino") : "vazio";
              return <span key={d.indice} className="ponto" data-tipo={tipo} data-calmo={fase === "voltou"} data-visivel={visivel} style={{ transitionDelay: `${d.diaSemana * 28}ms` }} />;
            })}
          </div>
        </div>

        <div className="mt-6 min-h-[118px]">
          {fase === "caindo" && (
            <p className="text-sm text-[var(--tinta-suave)]">Cada ponto é um dia. Os azuis são treinos.</p>
          )}
          {(fase === "alerta" || fase === "enviada") && (
            <div className="aparecer rounded-2xl border border-[var(--sinal)]/30 bg-[var(--sinal-fundo)] p-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--sinal)]">Atenção · {r.pontuacao} pontos</p>
              <p className="mt-1 text-sm font-medium">{motivo[0].toUpperCase() + motivo.slice(1)}</p>
              <div className="mt-3 flex items-center gap-2">
                <span className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-white transition-colors ${fase === "enviada" ? "bg-[var(--tinta)]" : "bg-[var(--cobalto)]"}`}>
                  {fase === "enviada" ? <><Check size={14} /> Mensagem enviada</> : <><MessageCircle size={14} /> Chamar no WhatsApp</>}
                  {fase === "alerta" && <span className="clique" aria-hidden />}
                </span>
              </div>
            </div>
          )}
          {fase === "voltou" && (
            <div className="aparecer flex items-start justify-between gap-4">
              <p className="text-sm">
                <span className="font-medium">Ele voltou.</span>{" "}
                <span className="text-[var(--tinta-suave)]">“{mensagemSugerida(ALUNO, r).split(".")[0]}.”</span>
              </p>
              <button type="button" onClick={() => setRodada((n) => n + 1)} className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-[var(--cobalto)] hover:underline">
                ver de novo
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Estado({ fase }: { fase: "caindo" | "alerta" | "enviada" | "voltou" }) {
  const [rotulo, cor] =
    fase === "voltou" ? ["treinando", "var(--cobalto)"] : fase === "caindo" ? ["acompanhando", "var(--tinta-suave)"] : ["em risco", "var(--sinal)"];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--linha)] px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider" style={{ color: cor }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: cor }} /> {rotulo}
    </span>
  );
}
