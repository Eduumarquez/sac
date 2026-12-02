"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { emSvg, murosEmSvg, pontoNoCaminho } from "@/lib/labirinto";
import { ACUMULADO, LAB } from "./geometria";

/**
 * O mapa do cabeçalho: o labirinto em miniatura, com o ponto de quem está navegando.
 * Tocar abre o mapa grande; tocar numa sala leva até ela.
 */

const { x, y, largura, altura } = LAB.limites;
const caixa = `${x} ${y} ${largura} ${altura}`;
const d = emSvg(LAB.caminho);

function Desenho({ l, grande }: { l: number; grande?: boolean }) {
  const total = ACUMULADO[ACUMULADO.length - 1];
  const p = pontoNoCaminho(LAB.caminho, ACUMULADO, l).p;
  const salaAtual = [...LAB.salas].reverse().find((s) => l >= s.comprimento - 1);
  return (
    <svg viewBox={caixa} className="h-full w-full" aria-hidden>
      {grande ? (
        <path d={murosEmSvg(LAB.muros)} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={5} strokeLinecap="square" />
      ) : (
        <path d={d} fill="none" stroke="currentColor" strokeOpacity={0.75} strokeWidth={14} strokeLinejoin="round" />
      )}
      <path d={d} fill="none" stroke="var(--color-fio)" strokeWidth={grande ? 10 : 30} strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: `${l} ${total + 10}` }} />
      {LAB.salas.map((s) => (
        <circle key={s.id} cx={s.ponto.x} cy={s.ponto.y} r={grande ? 26 : 42} fill={salaAtual?.id === s.id ? "var(--color-fio)" : "var(--color-tinta)"} stroke="currentColor" strokeWidth={grande ? 4 : 10} />
      ))}
      <circle cx={p.x} cy={p.y} r={grande ? 22 : 70} fill="var(--color-fio-claro)" />
    </svg>
  );
}

export function MiniMapa() {
  const [l, setL] = useState(0);
  const [aberto, setAberto] = useState(false);
  const ultimo = useRef(0);

  useEffect(() => {
    const ouvir = (e: Event) => {
      const v = (e as CustomEvent<{ l: number }>).detail.l;
      // atualiza no máximo a cada 40 unidades, para não redesenhar o React a cada quadro
      if (Math.abs(v - ultimo.current) > 40 || v === 0) { ultimo.current = v; setL(v); }
    };
    window.addEventListener("mitos:percurso", ouvir);
    return () => window.removeEventListener("mitos:percurso", ouvir);
  }, []);

  useEffect(() => {
    if (!aberto) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [aberto]);

  function ir(alvo: string) {
    setAberto(false);
    document.querySelector(alvo)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-label="Abrir o mapa do labirinto"
        className="h-8 w-8 rounded-md p-0.5 text-linho/80 transition-colors hover:bg-linho/10"
      >
        <Desenho l={l} />
      </button>

      {aberto && (
        <div role="dialog" aria-modal="true" aria-label="Mapa do labirinto" className="animar-entrada fixed inset-0 z-[80] flex items-center justify-center bg-tinta/80 p-5 backdrop-blur-sm" onClick={() => setAberto(false)}>
          <div className="relative w-full max-w-md rounded-[28px] border border-linho/15 bg-tinta p-6 text-linho" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <p className="titulo-suave text-2xl">O mapa</p>
              <button type="button" onClick={() => setAberto(false)} aria-label="Fechar o mapa" className="rounded-full p-2 text-linho/60 hover:text-linho"><X size={18} /></button>
            </div>
            <div className="relative mx-auto mt-4 aspect-square w-full max-w-xs text-linho">
              <Desenho l={l} grande />
              {LAB.salas.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => ir(`#sala-${s.id}`)}
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2 py-1 text-xs text-linho hover:text-fio"
                  style={{ left: `${((s.ponto.x - x) / largura) * 100}%`, top: `${((s.ponto.y - y) / altura) * 100 - 6}%` }}
                >
                  <span className="titulo-suave">{s.numeral}</span>
                </button>
              ))}
            </div>
            <ul className="mt-5 grid grid-cols-2 gap-1 text-sm">
              <li><button type="button" onClick={() => ir("#topo")} className="w-full rounded-lg px-2 py-1.5 text-left text-linho/70 hover:bg-linho/5 hover:text-linho"><span className="titulo-suave text-fio">Α΄</span> A entrada</button></li>
              {LAB.salas.map((s) => (
                <li key={s.id}><button type="button" onClick={() => ir(`#sala-${s.id}`)} className="w-full rounded-lg px-2 py-1.5 text-left text-linho/70 hover:bg-linho/5 hover:text-linho"><span className="titulo-suave text-fio">{s.numeral}</span> {s.nome}</button></li>
              ))}
              <li className="col-span-2"><button type="button" onClick={() => ir("#centro")} className="w-full rounded-lg px-2 py-1.5 text-left text-linho/70 hover:bg-linho/5 hover:text-linho"><span className="titulo-suave text-fio">◉</span> O centro: a demonstração</button></li>
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
