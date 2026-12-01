"use client";

import { useEffect, useState } from "react";

/**
 * Quatro pessoas da equipe, um aluno no centro. De cada uma sai um fio até ele.
 * O destaque passa de um papel para o outro sozinho; o visitante também pode escolher.
 * Visual em "figura vermelha": terracota sobre o verniz negro.
 */

const PAPEIS = [
  { id: "recepcao", nome: "Recepção", ve: "Vê no check-in quem não aparecia há uma semana e dá as boas-vindas de volta, com o recado da equipe.", x: 14, y: 22 },
  { id: "personal", nome: "Personal", ve: "Recebe o aviso de treino vencido e de quem não gostou do último treino, antes de virar desistência.", x: 86, y: 22 },
  { id: "nutri", nome: "Nutricionista", ve: "Controla os retornos e percebe quem parou de vir às consultas.", x: 14, y: 78 },
  { id: "dono", nome: "Dono", ve: "Acompanha quem está em risco e quanto a equipe manteve de receita no mês.", x: 86, y: 78 },
];

export function Equipe() {
  const [ativo, setAtivo] = useState(0);
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    if (pausado || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setAtivo((a) => (a + 1) % PAPEIS.length), 3200);
    return () => clearInterval(t);
  }, [pausado]);

  return (
    <div onMouseEnter={() => setPausado(true)} onMouseLeave={() => setPausado(false)}>
      {/* computador: o diagrama com os fios convergindo */}
      <div className="relative hidden aspect-[16/8] md:block">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {PAPEIS.map((p, i) => (
            <path
              key={p.id}
              d={`M${p.x},${p.y} Q${(p.x + 50) / 2},${p.y < 50 ? 50 : 50} 50,50`}
              fill="none"
              stroke="var(--color-fio)"
              vectorEffect="non-scaling-stroke"
              strokeWidth={i === ativo ? 2.2 : 1}
              strokeDasharray={i === ativo ? "6 6" : undefined}
              opacity={i === ativo ? 1 : 0.35}
              className={i === ativo ? "fio-correndo" : ""}
              style={{ transition: "opacity .5s, stroke-width .5s" }}
            />
          ))}
        </svg>
        {/* o aluno no centro */}
        <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center">
          <span className="flex h-24 w-24 items-center justify-center rounded-full border border-fio/60 bg-tinta">
            <span className="titulo-suave text-3xl text-linho">CM</span>
          </span>
          <span className="mt-3 text-sm text-linho">Carla Mendes</span>
          <span className="text-xs text-linho/50">aluna há 41 dias</span>
        </div>
        {PAPEIS.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setAtivo(i)}
            onFocus={() => { setAtivo(i); setPausado(true); }}
            className={`absolute w-[30%] -translate-y-1/2 rounded-2xl border p-4 text-left transition-all duration-500 ${p.x < 50 ? "left-0" : "right-0"} ${i === ativo ? "border-fio/70 bg-[#2a221c]" : "border-linho/10 bg-tinta"}`}
            style={{ top: `${p.y}%` }}
            aria-pressed={i === ativo}
          >
            <span className={`titulo-suave text-2xl ${i === ativo ? "text-fio" : "text-linho"}`}>{p.nome}</span>
            <span className={`mt-1 block text-sm leading-relaxed transition-colors ${i === ativo ? "text-linho/85" : "text-linho/40"}`}>{p.ve}</span>
          </button>
        ))}
      </div>

      {/* celular: a lista, com o fio descendo pela lateral */}
      <ul className="space-y-3 md:hidden">
        {PAPEIS.map((p) => (
          <li key={p.id} className="rounded-2xl border border-linho/10 p-4">
            <span className="titulo-suave text-2xl text-fio">{p.nome}</span>
            <span className="mt-1 block text-sm leading-relaxed text-linho/75">{p.ve}</span>
          </li>
        ))}
        <li className="pt-2 text-center text-sm text-linho/60">Todos olhando para a mesma aluna: Carla, 41 dias de casa.</li>
      </ul>
    </div>
  );
}
