"use client";

import { useEffect, useRef, useState } from "react";
import { Check, MapPin, RotateCcw } from "lucide-react";

/**
 * O lado do aluno. Ao tocar em "Cheguei na academia" no celular, um nó percorre o fio
 * até o painel do dono, e a aluna passa de "frouxo" para "esticado".
 */

export function CheckIn() {
  const [fase, setFase] = useState<"antes" | "viajando" | "depois">("antes");
  const fio = useRef<SVGPathElement>(null);
  const no = useRef<SVGCircleElement>(null);
  const [vertical, setVertical] = useState(false);

  useEffect(() => {
    const m = window.matchMedia("(min-width: 1024px)");
    const f = () => setVertical(!m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);

  function chegar() {
    if (fase !== "antes") return;
    const p = fio.current, c = no.current;
    if (!p || !c || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setFase("depois");
    setFase("viajando");
    const total = p.getTotalLength();
    const inicio = performance.now();
    const dur = 1100;
    const passo = (agora: number) => {
      const t = Math.min(1, (agora - inicio) / dur);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const pt = p.getPointAtLength(total * e);
      c.setAttribute("cx", String(pt.x)); c.setAttribute("cy", String(pt.y));
      if (t < 1) requestAnimationFrame(passo); else setFase("depois");
    };
    requestAnimationFrame(passo);
  }

  const feito = fase !== "antes";
  const caminho = vertical ? "M50,0 C50,30 50,70 50,100" : "M0,50 C30,20 70,80 100,50";

  return (
    <div className="grid items-center gap-2 lg:grid-cols-[minmax(0,300px)_1fr_minmax(0,420px)] lg:gap-0">
      {/* o celular */}
      <div className="revelar mx-auto w-full max-w-[300px] rounded-[42px] border border-tinta/15 bg-tinta p-2.5 shadow-[0_30px_60px_-30px_rgba(27,22,18,.5)]">
        <div className="rounded-[34px] bg-linho px-5 pb-6 pt-8">
          <p className="text-xs text-tinta-3">Terça-feira</p>
          <p className="titulo-suave mt-1 text-3xl">Oi, Carla</p>
          <div className="mt-5 rounded-2xl bg-tinta p-4 text-linho">
            <p className="text-xs uppercase tracking-[0.18em] text-linho/50">Sequência</p>
            <p className="titulo-suave mt-1 text-4xl"><span className="numeros">{feito ? 4 : 3}</span> <span className="text-lg text-linho/70">semanas seguidas</span></p>
            <div className="mt-3 flex gap-1.5" aria-hidden>
              {Array.from({ length: 8 }, (_, i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-700 ${i < (feito ? 4 : 3) ? "bg-fio" : "bg-linho/15"}`} />
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={chegar}
            disabled={feito}
            className={`mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-4 font-medium transition-colors ${feito ? "bg-esticado text-linho" : "bg-fio text-linho hover:bg-fio-escuro"}`}
          >
            {feito ? <><Check size={18} /> Check-in feito</> : <><MapPin size={18} /> Cheguei na academia</>}
          </button>
          <div className="mt-4 space-y-2 text-sm">
            <p className="text-xs uppercase tracking-[0.18em] text-tinta-4">Treino de hoje · A</p>
            {["Agachamento livre · 3×12", "Supino reto · 3×10", "Remada baixa · 3×12"].map((t) => (
              <p key={t} className="rounded-xl bg-linho-2 px-3 py-2.5 text-tinta-2">{t}</p>
            ))}
          </div>
        </div>
      </div>

      {/* o fio entre o aluno e o dono */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mx-auto h-24 w-10 overflow-visible lg:h-24 lg:w-full" aria-hidden>
        <path ref={fio} d={caminho} fill="none" stroke="var(--color-fio)" strokeWidth="1.4" vectorEffect="non-scaling-stroke" strokeDasharray="2 5" />
        <circle ref={no} cx={vertical ? 50 : 0} cy={vertical ? 0 : 50} r="5" fill="var(--color-fio)" style={{ opacity: fase === "viajando" ? 1 : 0, transition: "opacity .2s" }} vectorEffect="non-scaling-stroke" />
      </svg>

      {/* o painel do dono */}
      <div className="revelar rounded-[28px] border border-linho-3 bg-linho-2/60 p-6" style={{ ["--atraso" as string]: "150ms" }}>
        <div className="flex items-center justify-between">
          <p className="text-xs uppercase tracking-[0.2em] text-tinta-3">Painel do dono · Lista do dia</p>
          <p className="numeros text-sm text-tinta-3">{feito ? 2 : 3} para chamar</p>
        </div>
        <div className={`mt-4 flex items-center gap-4 rounded-2xl p-4 transition-colors duration-700 ${feito ? "bg-esticado/10" : "bg-linho"}`}>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-tinta text-sm text-linho">CM</span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">Carla Mendes</p>
            <p className="text-sm text-tinta-3">{feito ? "Treinou hoje, às 7h12" : "9 dias sem treinar"}</p>
          </div>
          <span
            className="rounded-full px-3 py-1 text-xs font-medium text-linho transition-colors duration-700"
            style={{ background: feito ? "var(--color-esticado)" : "var(--color-frouxo)" }}
          >
            {feito ? "Esticado" : "Frouxo"}
          </span>
        </div>
        <div className="mt-3 space-y-2 opacity-60">
          {[["Rafael Souza", "Treino vencido há 120 dias"], ["Marcos Lima", "Mensalidade atrasada"]].map(([n, m]) => (
            <div key={n} className="flex items-center gap-4 rounded-2xl bg-linho p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linho-3 text-xs">{n.split(" ").map((x) => x[0]).join("")}</span>
              <div className="flex-1"><p className="text-sm font-medium">{n}</p><p className="text-xs text-tinta-3">{m}</p></div>
            </div>
          ))}
        </div>
        {fase === "depois" && (
          <button type="button" onClick={() => setFase("antes")} className="animar-entrada mt-4 inline-flex items-center gap-1.5 text-sm text-tinta-3 hover:text-tinta">
            <RotateCcw size={14} /> Ver de novo
          </button>
        )}
      </div>
    </div>
  );
}
