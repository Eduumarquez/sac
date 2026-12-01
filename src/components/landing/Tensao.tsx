"use client";

import { useEffect, useRef, useState } from "react";

/**
 * O termômetro de risco mostrado como um fio entre a equipe e o aluno.
 * Os pesos são os mesmos do produto (src/lib/risco.ts). Cada sinal ligado afrouxa o fio;
 * a partir de 50 pontos, ele começa a desfiar.
 */

const SINAIS = [
  { id: "dias", rotulo: "14 dias sem treinar", pontos: 40 },
  { id: "freq", rotulo: "Frequência caiu pela metade", pontos: 25 },
  { id: "pag", rotulo: "Mensalidade atrasada há 15 dias", pontos: 20 },
  { id: "novo", rotulo: "Menos de 90 dias de casa", pontos: 10 },
  { id: "treino", rotulo: "Treino com mais de 60 dias", pontos: 10 },
] as const;

const ESTADOS = {
  esticado: { nome: "Esticado", cor: "var(--color-esticado)", texto: "Tudo certo. O aluno está vindo e o fio está firme." },
  frouxo: { nome: "Frouxo", cor: "var(--color-frouxo)", texto: "Entra na lista do dia, com uma mensagem pronta para a equipe mandar." },
  desfiando: { nome: "Desfiando", cor: "var(--color-desfiando)", texto: "Vai para o topo da lista. É hora de chamar no WhatsApp, hoje." },
};

export function Tensao() {
  const [ligados, setLigados] = useState<Set<string>>(new Set(["freq", "novo"]));
  const pontos = SINAIS.reduce((s, x) => s + (ligados.has(x.id) ? x.pontos : 0), 0);
  const estado = pontos >= 50 ? "desfiando" : pontos >= 25 ? "frouxo" : "esticado";
  const e = ESTADOS[estado];

  // a curva do fio anima até a nova folga
  const folga = useRef(0);
  const [curva, setCurva] = useState(0);
  useEffect(() => {
    const alvo = Math.min(pontos, 100);
    let q = 0;
    const passo = () => {
      folga.current += (alvo - folga.current) * 0.12;
      setCurva(folga.current);
      if (Math.abs(alvo - folga.current) > 0.2) q = requestAnimationFrame(passo);
    };
    q = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(q);
  }, [pontos]);

  const W = 600, Y = 70;
  const queda = 4 + curva * 1.1; // quanto o fio cai no meio
  const rompe = curva >= 50;
  const abre = rompe ? Math.min(1, (curva - 50) / 30) * 28 : 0; // o vão no meio do fio desfiando

  return (
    <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
      <fieldset className="revelar">
        <legend className="mb-4 text-sm text-tinta-3">Ligue e desligue os sinais de uma aluna:</legend>
        <ul className="space-y-2">
          {SINAIS.map((s) => {
            const on = ligados.has(s.id);
            return (
              <li key={s.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setLigados((v) => { const n = new Set(v); if (n.has(s.id)) n.delete(s.id); else n.add(s.id); return n; })}
                  className={`group flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition-colors ${on ? "border-tinta bg-tinta text-linho" : "border-linho-3 bg-linho text-tinta-2 hover:border-tinta-4"}`}
                >
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${on ? "border-fio bg-fio" : "border-tinta-4"}`}>
                    {on && <span className="h-1.5 w-1.5 rounded-full bg-linho" />}
                  </span>
                  <span className="flex-1">{s.rotulo}</span>
                  <span className={`numeros text-sm ${on ? "text-fio-claro" : "text-tinta-4"}`}>+{s.pontos}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </fieldset>

      <div className="revelar relative overflow-hidden rounded-[28px] border border-linho-3 bg-linho-2/60 p-6 sm:p-8" style={{ ["--atraso" as string]: "120ms" }}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-tinta-3">Carla Mendes · 41 dias de casa</p>
            <p className="titulo-suave mt-2 text-5xl transition-colors duration-500 sm:text-6xl" style={{ color: e.cor }} aria-live="polite">{e.nome}</p>
          </div>
          <p className="numeros text-right text-tinta-3"><span className="titulo-suave text-3xl text-tinta">{pontos}</span><span className="text-sm"> / 100</span></p>
        </div>

        <svg viewBox={`0 0 ${W} 160`} className="mt-4 w-full" aria-hidden>
          {/* as duas pontas: a equipe e o aluno */}
          <circle cx="24" cy={Y} r="7" fill="var(--color-tinta)" />
          <circle cx={W - 24} cy={Y} r="7" fill="none" stroke="var(--color-tinta)" strokeWidth="1.5" />
          <text x="24" y={Y - 18} textAnchor="middle" className="fill-tinta-3 text-[13px]">equipe</text>
          <text x={W - 24} y={Y - 18} textAnchor="middle" className="fill-tinta-3 text-[13px]">aluna</text>
          {!rompe ? (
            <path d={`M24,${Y} Q${W / 2},${Y + queda * 2} ${W - 24},${Y}`} fill="none" stroke={e.cor} strokeWidth="2" strokeLinecap="round" />
          ) : (
            <g fill="none" stroke={e.cor} strokeWidth="2" strokeLinecap="round">
              <path d={`M24,${Y} Q${W / 2 - 60},${Y + queda * 1.6} ${W / 2 - abre},${Y + queda}`} />
              <path d={`M${W - 24},${Y} Q${W / 2 + 60},${Y + queda * 1.6} ${W / 2 + abre},${Y + queda}`} />
              {/* fibras soltas nas pontas rompidas */}
              {[-1, 1].map((lado) =>
                [0, 1, 2].map((k) => (
                  <path
                    key={`${lado}${k}`}
                    d={`M${W / 2 + lado * abre},${Y + queda} q${lado * (4 + k * 3)},${6 + k * 4} ${lado * (2 + k * 5)},${12 + k * 6}`}
                    strokeWidth="0.9"
                    opacity={0.7 - k * 0.15}
                  />
                )),
              )}
            </g>
          )}
        </svg>

        <p className="min-h-[3rem] text-tinta-2">{e.texto}</p>
        {estado !== "esticado" && (
          <div className="mt-5 rounded-2xl bg-linho p-4 text-sm text-tinta-2 shadow-[0_1px_0_var(--color-linho-3)]">
            <p className="text-xs uppercase tracking-[0.18em] text-tinta-4">Mensagem sugerida</p>
            <p className="mt-1.5">&ldquo;Oi, Carla! Sentimos sua falta essa semana. Quer que o Lucas ajuste seu treino para encaixar melhor na rotina?&rdquo;</p>
          </div>
        )}
      </div>
    </div>
  );
}
