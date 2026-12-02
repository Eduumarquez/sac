"use client";

import { useEffect, useRef, useState } from "react";
import { PONTO_LOGO, TRACO_LOGO } from "@/components/marca/Logo";
import { NOME } from "@/lib/marca";

/**
 * A abertura.
 *
 * Tela azul. Uma linha grossa e arredondada desenha o símbolo do Mítos (o fio entrando no
 * labirinto até o centro), o ponto dourado aparece no fim, e o nome sobe letra por letra.
 * Depois o símbolo voa até o cabeçalho e a tela azul se desfaz: começam a entrar as linhas
 * que desenham o labirinto.
 *
 * Roda só na primeira visita da sessão; quem pede menos movimento não vê.
 * Um script no começo da página decide isso antes de pintar a tela (scriptAbertura).
 * Para revisar um instante: ?abertura=1500 congela a abertura em 1,5 s.
 */

export const CHAVE_ABERTURA = "mitos-abertura-vista";

export const scriptAbertura = `(function(){var d=document.documentElement;d.setAttribute('data-js','');try{if(/[?&]abertura=/.test(location.search)){d.setAttribute('data-abertura','rodando');d.classList.add('travado')}else if(sessionStorage.getItem('${CHAVE_ABERTURA}')||matchMedia('(prefers-reduced-motion: reduce)').matches){d.setAttribute('data-abertura','feita')}else{d.setAttribute('data-abertura','rodando');d.classList.add('travado')}}catch(e){d.setAttribute('data-abertura','feita')}})();`;

const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const saida = (t: number) => 1 - Math.pow(1 - t, 3);
const fase = (t: number, de: number, dur: number) => Math.max(0, Math.min(1, (t - de) / dur));

const T = { traco: 1500, ponto: 1350, nome: 1650, saida: 2900, fim: 3700 };

export function Abertura() {
  const [estado, setEstado] = useState<"espera" | "ativa" | "fim">("espera");
  const ativa = estado === "ativa";
  const capa = useRef<HTMLDivElement>(null);
  const simbolo = useRef<HTMLDivElement>(null);
  const traco = useRef<SVGPathElement>(null);
  const ponto = useRef<SVGCircleElement>(null);
  const nome = useRef<HTMLDivElement>(null);
  const pular = useRef<() => void>(() => {});

  useEffect(() => {
    setEstado(document.documentElement.getAttribute("data-abertura") === "rodando" ? "ativa" : "fim");
  }, []);

  useEffect(() => {
    if (!ativa) return;
    const raiz = document.documentElement;
    window.scrollTo(0, 0);
    const p = traco.current!, pt = ponto.current!, c = capa.current!, s = simbolo.current!, nm = nome.current!;
    const total = p.getTotalLength();
    p.style.strokeDasharray = `${total} ${total}`;
    const congelado = Number(new URLSearchParams(window.location.search).get("abertura") ?? NaN);
    const inicio = performance.now();
    let quadro = 0;
    let acabou = false;

    // para onde o símbolo voa: o símbolo do cabeçalho
    const destino = () => {
      const alvo = document.getElementById("logo-cabecalho")?.getBoundingClientRect();
      const meu = s.getBoundingClientRect();
      if (!alvo || !meu.width) return { dx: 0, dy: -window.innerHeight * 0.4, k: 0.2 };
      return {
        dx: alvo.left + alvo.width / 2 - (meu.left + meu.width / 2),
        dy: alvo.top + alvo.height / 2 - (meu.top + meu.height / 2),
        k: alvo.width / meu.width,
      };
    };
    let voo: { dx: number; dy: number; k: number } | null = null;

    function terminar() {
      if (acabou) return;
      acabou = true;
      cancelAnimationFrame(quadro);
      raiz.setAttribute("data-abertura", "feita");
      raiz.classList.remove("travado");
      try { sessionStorage.setItem(CHAVE_ABERTURA, "1"); } catch { /* ignora */ }
      window.dispatchEvent(new Event("mitos:medir"));
      setEstado("fim");
    }
    pular.current = terminar;

    function quadroAnim(agora: number) {
      const t = Number.isFinite(congelado) ? congelado : agora - inicio;
      // 1. a linha grossa desenha o símbolo
      p.style.strokeDashoffset = String(total * (1 - suave(fase(t, 150, T.traco))));
      // 2. o ponto dourado aparece no centro, com um pequeno salto
      const b = fase(t, T.ponto, 380);
      pt.setAttribute("r", String(2.5 * (b < 1 ? saida(b) * (1 + 0.45 * Math.sin(Math.PI * b)) : 1)));
      // 3. o nome sobe, letra por letra (no CSS); aqui só liga
      if (t >= T.nome) nm.dataset.visivel = "true";
      // 4. o símbolo voa para o cabeçalho, e a tela azul se desfaz
      const e = suave(fase(t, T.saida, T.fim - T.saida));
      if (e > 0) {
        if (!voo) voo = destino();
        if (raiz.getAttribute("data-abertura") === "rodando") raiz.setAttribute("data-abertura", "abrindo");
        s.style.transform = `translate(${voo.dx * e}px, ${voo.dy * e}px) scale(${1 + (voo.k - 1) * e})`;
        nm.style.opacity = String(1 - fase(t, T.saida, 350));
        c.style.opacity = String(1 - fase(t, T.saida + 250, T.fim - T.saida - 250));
      }
      if (Number.isFinite(congelado)) return;
      if (t >= T.fim) return terminar();
      quadro = requestAnimationFrame(quadroAnim);
    }
    quadro = requestAnimationFrame(quadroAnim);

    const tecla = (ev: KeyboardEvent) => { if (["Escape", "Enter", " "].includes(ev.key)) terminar(); };
    window.addEventListener("keydown", tecla);
    return () => { cancelAnimationFrame(quadro); window.removeEventListener("keydown", tecla); };
  }, [ativa]);

  if (estado === "fim") return null;
  return (
    <>
      <div ref={capa} aria-hidden className="abertura fundo-azul fixed inset-0 z-[100]" />
      <div aria-hidden className="abertura pointer-events-none fixed inset-0 z-[101]">
        <div className="flex h-full flex-col items-center justify-center">
          <div ref={simbolo} className="h-36 w-36 origin-center text-linho sm:h-44 sm:w-44">
            <svg viewBox="0 0 32 32" className="h-full w-full overflow-visible">
              {/* o rastro: o mesmo desenho, bem apagado, como um esboço por baixo */}
              <path d={TRACO_LOGO} fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              <path ref={traco} d={TRACO_LOGO} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ strokeDashoffset: 999 }} />
              <circle ref={ponto} cx={PONTO_LOGO.x} cy={PONTO_LOGO.y} r="0" fill="var(--color-fio)" />
            </svg>
          </div>
          <div ref={nome} className="nome-abertura mt-8 text-center">
            <p className="titulo-suave flex justify-center overflow-hidden text-5xl tracking-tight text-linho sm:text-6xl">
              {[...NOME].map((l, i) => <span key={i} style={{ ["--atraso" as string]: `${i * 70}ms` }}>{l}</span>)}
            </p>
            <p className="mt-3 text-xs uppercase tracking-[0.3em] text-linho/60">o sistema que faz o aluno ficar</p>
          </div>
        </div>
      </div>
      {/* enquanto o código carrega, um ponto pulsa no centro */}
      {!ativa && <span aria-hidden className="abertura pulsar fixed left-1/2 top-1/2 z-[102] h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fio" />}
      <button
        type="button"
        onClick={() => pular.current()}
        className="abertura fixed bottom-5 right-5 z-[103] rounded-full border border-linho/25 px-4 py-2 text-xs uppercase tracking-[0.2em] text-linho/70 hover:text-linho sm:bottom-8 sm:right-10"
      >
        Pular
      </button>
    </>
  );
}
