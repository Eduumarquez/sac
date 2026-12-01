"use client";

import { useId, useState } from "react";

/**
 * Quanto vale um aluno que fica. Simulação simples, apresentada como conta, nunca como promessa.
 * Ao lado, uma ânfora panatenaica, o prêmio dos atletas em Atenas, que enche conforme o valor sobe.
 */

const real = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

function Controle({ rotulo, valor, min, max, passo, formato, aoMudar }: { rotulo: string; valor: number; min: number; max: number; passo: number; formato: (v: number) => string; aoMudar: (v: number) => void }) {
  const id = useId();
  const pct = ((valor - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm text-tinta-3">{rotulo}</label>
        <span className="numeros titulo-suave shrink-0 whitespace-nowrap text-2xl">{formato(valor)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={passo}
        value={valor}
        onChange={(e) => aoMudar(Number(e.target.value))}
        className="regua mt-2 w-full"
        style={{ ["--pct" as string]: `${pct}%` }}
      />
    </div>
  );
}

export function Calculadora() {
  const [alunos, setAlunos] = useState(400);
  const [mensalidade, setMensalidade] = useState(130);
  const [evasao, setEvasao] = useState(50);
  const [reducao, setReducao] = useState(10);

  const ficam = Math.round((alunos * Math.min(reducao, evasao)) / 100);
  const porMes = ficam * mensalidade;
  const porAno = porMes * 12;
  const cheio = Math.min(1, porAno / 150000); // a ânfora fica cheia a partir de R$ 150 mil por ano

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-16">
      <div className="revelar space-y-7">
        <Controle rotulo="Alunos ativos" valor={alunos} min={50} max={2000} passo={10} formato={(v) => v.toLocaleString("pt-BR")} aoMudar={setAlunos} />
        <Controle rotulo="Mensalidade média" valor={mensalidade} min={60} max={400} passo={5} formato={real} aoMudar={setMensalidade} />
        <Controle rotulo="Evasão por ano, hoje" valor={evasao} min={15} max={70} passo={1} formato={(v) => `${v}%`} aoMudar={setEvasao} />
        <Controle rotulo="Quanto a evasão cai com acompanhamento" valor={reducao} min={2} max={20} passo={1} formato={(v) => `${v} pontos`} aoMudar={setReducao} />
        <p className="text-xs leading-relaxed text-tinta-4">Simulação: alunos ativos × queda da evasão × mensalidade. Não é promessa, é conta. Os números reais aparecem na aba Resultados do painel.</p>
      </div>

      <div className="revelar flex flex-col items-center gap-6 sm:flex-row sm:items-end lg:flex-col lg:items-start xl:flex-row xl:items-end" style={{ ["--atraso" as string]: "120ms" }}>
        <Anfora cheio={cheio} />
        <div aria-live="polite">
          <p className="text-sm text-tinta-3">Alunos que ficam a mais, por ano</p>
          <p className="numeros titulo-suave text-6xl text-tinta">+{ficam.toLocaleString("pt-BR")}</p>
          <p className="mt-5 text-sm text-tinta-3">Receita mantida</p>
          <p className="numeros titulo-suave text-4xl text-fio">{real(porMes)}<span className="text-lg text-tinta-3"> /mês</span></p>
          <p className="numeros mt-1 text-tinta-2">{real(porAno)} por ano</p>
          <p className="mt-6 max-w-xs text-xs italic leading-relaxed text-tinta-4">
            Nas Panateneias, em Atenas, o vencedor levava para casa ânforas cheias de azeite. Aqui, o prêmio é o aluno que continua.
          </p>
        </div>
      </div>
    </div>
  );
}

/** Ânfora panatenaica em traço, que enche de "azeite" conforme o valor. */
function Anfora({ cheio }: { cheio: number }) {
  const corpo = "M42 30 C42 22 38 18 38 12 H62 C62 18 58 22 58 30 C80 40 86 70 80 100 C76 122 64 140 56 150 H44 C36 140 24 122 20 100 C14 70 20 40 42 30 Z";
  const topo = 30 + (150 - 30) * (1 - cheio);
  return (
    <svg viewBox="0 0 100 170" className="h-56 w-auto shrink-0" aria-hidden>
      <defs>
        <clipPath id="anfora-corpo"><path d={corpo} /></clipPath>
      </defs>
      <rect x="0" y={topo} width="100" height="170" fill="var(--color-fio)" opacity="0.9" clipPath="url(#anfora-corpo)" style={{ transition: "y .6s cubic-bezier(.2,.7,.2,1)" }} />
      <path d={corpo} fill="none" stroke="var(--color-tinta)" strokeWidth="1.4" />
      {/* alças */}
      <path d="M40 26 C26 26 24 46 34 52 M60 26 C74 26 76 46 66 52" fill="none" stroke="var(--color-tinta)" strokeWidth="1.4" />
      {/* pé */}
      <path d="M44 150 L40 162 H60 L56 150" fill="none" stroke="var(--color-tinta)" strokeWidth="1.4" />
      {/* faixa de greca no ombro */}
      <path d="M26 58 H74" stroke="var(--color-tinta)" strokeWidth="0.8" opacity="0.6" />
      <path d="M28 62 h4 v-3 h4 v3 h4 v-3 h4 v3 h4 v-3 h4 v3 h4 v-3 h4 v3 h4 v-3 h4 v3 h4" fill="none" stroke="var(--color-tinta)" strokeWidth="0.8" opacity="0.6" />
    </svg>
  );
}
