"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Send } from "lucide-react";
import { historiaDoAluno } from "@/lib/presenca";
import { mensagemSugerida } from "@/lib/risco";

const PASSOS = [
  {
    rotulo: "01 · Percebe",
    titulo: "A frequência cai antes do cancelamento.",
    texto: "Ninguém some de uma vez. Três treinos por semana viram dois, depois um. O sistema acompanha cada check-in e compara as duas últimas semanas com as quatro anteriores.",
  },
  {
    rotulo: "02 · Pesa",
    titulo: "Um termômetro soma os sinais.",
    texto: "Dias sem treinar, queda de frequência, mensalidade atrasada, poucos meses de casa, treino velho. Cada sinal vale pontos, de 0 a 100, e o motivo vem escrito.",
  },
  {
    rotulo: "03 · Avisa",
    titulo: "A equipe recebe a mensagem pronta.",
    texto: "Quem está em risco aparece na lista do dia da recepção e do personal, com uma mensagem humana para mandar no WhatsApp. Um toque e o aluno sabe que alguém notou.",
  },
];

/** Os sinais do termômetro (os mesmos de src/lib/risco.ts). */
const SINAIS = [
  { nome: "14+ dias sem treinar", pontos: 40 },
  { nome: "Frequência caiu pela metade", pontos: 25, ativo: true },
  { nome: "Mensalidade atrasada 15+ dias", pontos: 20 },
  { nome: "Menos de 90 dias de casa", pontos: 10 },
  { nome: "Treino com mais de 60 dias", pontos: 10 },
];

/**
 * "Como funciona": o texto rola à direita; à esquerda, um quadro fixo que muda conforme o passo.
 */
export function Passos() {
  const [ativo, setAtivo] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entradas) => entradas.forEach((e) => { if (e.isIntersecting) setAtivo(Number((e.target as HTMLElement).dataset.passo)); }),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
      <div className="hidden lg:block">
        <div className="sticky top-[18vh]">
          <Quadro passo={ativo} />
        </div>
      </div>
      <div>
        {PASSOS.map((p, i) => (
          <div
            key={p.rotulo}
            ref={(el) => { refs.current[i] = el; }}
            data-passo={i}
            className={`flex min-h-[70vh] flex-col justify-center py-10 transition-opacity duration-500 lg:min-h-[80vh] ${ativo === i ? "opacity-100" : "lg:opacity-30"}`}
          >
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[var(--cobalto)]">{p.rotulo}</p>
            <h3 className="mt-3 text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl">{p.titulo}</h3>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-[var(--tinta-suave)]">{p.texto}</p>
            <div className="mt-8 lg:hidden"><Quadro passo={i} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Quadro({ passo }: { passo: number }) {
  return (
    <div className="relative h-[420px] overflow-hidden lg:h-auto lg:aspect-[5/4] rounded-[28px] border border-[var(--linha)] bg-white p-6 sm:p-8">
      <div className={`quadro ${passo === 0 ? "on" : ""}`}><Barras /></div>
      <div className={`quadro ${passo === 1 ? "on" : ""}`}><Termometro /></div>
      <div className={`quadro ${passo === 2 ? "on" : ""}`}><Mensagem /></div>
    </div>
  );
}

function Barras() {
  const semanas = useMemo(() => {
    const h = historiaDoAluno();
    const ate = Math.floor(h.alerta.indice / 7);
    return Array.from({ length: ate }, (_, s) => h.dias.filter((d) => d.semana === s && d.treinou).length);
  }, []);
  const max = Math.max(...semanas);
  return (
    <div className="flex h-full flex-col">
      <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--tinta-suave)]">Treinos por semana · Rafael</p>
      <div className="mt-6 flex min-h-0 flex-1 gap-2 sm:gap-3">
        {semanas.map((n, i) => {
          const recente = i >= semanas.length - 2;
          return (
            <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span className={`font-mono text-xs ${recente ? "text-[var(--sinal)]" : "text-[var(--tinta-suave)]"}`}>{n}</span>
              <div className="barra w-full rounded-t-lg" style={{ height: `${(n / max) * 100}%`, minHeight: 4, background: recente ? "var(--sinal)" : "var(--cobalto)", transitionDelay: `${i * 60}ms` }} />
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--tinta-suave)]">
        <span>4 semanas antes</span><span className="text-[var(--sinal)]">últimas 2</span>
      </div>
    </div>
  );
}

function Termometro() {
  const total = SINAIS.filter((s) => s.ativo).reduce((a, s) => a + s.pontos, 0);
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-baseline justify-between">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--tinta-suave)]">Termômetro de risco</p>
        <p className="font-mono text-3xl font-medium text-[var(--sinal)]">{total}<span className="text-sm text-[var(--tinta-suave)]">/100</span></p>
      </div>
      <div className="relative mt-4 h-2 rounded-full bg-[var(--cobalto-claro)]/50">
        <div className="regua absolute inset-y-0 left-0 rounded-full bg-[var(--sinal)]" style={{ width: `${total}%` }} />
        {[25, 50].map((m) => <span key={m} className="absolute -top-1 h-4 w-px bg-[var(--tinta)]/30" style={{ left: `${m}%` }} />)}
      </div>
      <div className="mt-1.5 flex font-mono text-[10px] uppercase tracking-wider text-[var(--tinta-suave)]">
        <span className="w-1/4">baixo</span><span className="w-1/4">atenção</span><span>alto</span>
      </div>
      <ul className="mt-5 flex-1 space-y-2">
        {SINAIS.map((s) => (
          <li key={s.nome} className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${s.ativo ? "bg-[var(--sinal-fundo)] font-medium" : "text-[var(--tinta-suave)]"}`}>
            <span className="flex items-center gap-2"><span className={`h-1.5 w-1.5 rounded-full ${s.ativo ? "bg-[var(--sinal)]" : "bg-[var(--linha)]"}`} />{s.nome}</span>
            <span className="font-mono text-xs">+{s.pontos}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Mensagem() {
  const texto = useMemo(() => {
    const h = historiaDoAluno();
    return mensagemSugerida("Rafael", h.alerta.risco);
  }, []);
  return (
    <div className="flex h-full flex-col">
      <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--tinta-suave)]">Lista do dia · Recepção</p>
      <div className="mt-4 flex items-center justify-between rounded-2xl border border-[var(--linha)] px-4 py-3">
        <div>
          <p className="text-sm font-semibold">Rafael Lima</p>
          <p className="text-xs text-[var(--tinta-suave)]">frequência caiu pela metade</p>
        </div>
        <span className="rounded-full bg-[var(--sinal-fundo)] px-2 py-0.5 font-mono text-[11px] text-[var(--sinal)]">25</span>
      </div>
      <div className="mt-4 flex flex-1 flex-col gap-3 rounded-2xl bg-[var(--papel)] p-4">
        <div className="balao ml-auto max-w-[88%] rounded-2xl rounded-br-md bg-[var(--cobalto)] px-4 py-3 text-sm leading-relaxed text-white">{texto}</div>
        <div className="resposta max-w-[70%] rounded-2xl rounded-bl-md border border-[var(--linha)] bg-white px-4 py-3 text-sm">Bora! Amanhã eu apareço.</div>
      </div>
      <div className="relative mt-4 flex justify-end">
        <span className="inline-flex items-center gap-2 rounded-full bg-[var(--tinta)] px-4 py-2 text-sm font-medium text-white">
          <Send size={14} /> Enviar no WhatsApp
        </span>
        <span className="cursor-demo" aria-hidden />
      </div>
    </div>
  );
}
