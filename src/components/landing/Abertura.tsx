"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A abertura.
 *
 * Tela de verniz negro. Um fio de terracota entra pela borda de baixo e percorre um
 * labirinto quadrado até o centro, enquanto as letras correm de Alfa a Ômega (do começo ao fim).
 * No centro, o fio vira um ponto. O fio é puxado de volta, a tela se abre a partir do centro,
 * como uma íris, e o ponto voa até virar o ponto final do título.
 *
 * Roda só na primeira visita da sessão. Quem pede menos movimento não vê.
 * Um script no começo da página decide isso antes de pintar a tela (scriptAbertura).
 */

export const CHAVE_ABERTURA = "mitos-abertura-vista";

/** Roda antes de a página aparecer: decide se a abertura acontece e trava a rolagem. */
export const scriptAbertura = `(function(){var d=document.documentElement;d.setAttribute('data-js','');try{if(/[?&]abertura=/.test(location.search)){d.setAttribute('data-abertura','rodando');d.classList.add('travado')}else if(sessionStorage.getItem('${CHAVE_ABERTURA}')||matchMedia('(prefers-reduced-motion: reduce)').matches){d.setAttribute('data-abertura','feita')}else{d.setAttribute('data-abertura','rodando');d.classList.add('travado')}}catch(e){d.setAttribute('data-abertura','feita')}})();`;

const LETRAS = "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ";

const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const saida = (t: number) => 1 - Math.pow(1 - t, 4);

/** Posição de um elemento na página, ignorando transformações (o título ainda está escondido). */
function posicaoNaPagina(el: HTMLElement) {
  let x = el.offsetWidth / 2, y = el.offsetHeight / 2;
  let a: HTMLElement | null = el;
  while (a) { x += a.offsetLeft; y += a.offsetTop; a = a.offsetParent as HTMLElement | null; }
  return { x, y };
}

/** Espiral quadrada de fora para dentro, começando abaixo da tela. Devolve o caminho e o ponto final. */
function labirinto(w: number, h: number) {
  const lado = Math.min(w, h) * (w < 640 ? 0.78 : 0.56);
  const passo = Math.max(14, lado / 15);
  let x = w / 2 - lado / 2;
  let y = h / 2 + lado / 2;
  let d = `M${x},${h + 40} L${x},${y}`;
  const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  // para cima L, direita L, baixo L, esquerda L-p, cima L-p, direita L-2p, baixo L-2p...
  for (let i = 0; ; i++) {
    const comp = i === 0 ? lado : lado - passo * Math.floor((i - 1) / 2);
    if (comp < passo * 0.9) break;
    const [dx, dy] = dirs[i % 4];
    x += dx * comp; y += dy * comp;
    d += ` L${x.toFixed(1)},${y.toFixed(1)}`;
  }
  return { d, fim: { x, y } };
}

export function Abertura() {
  // a capa já vem no HTML (o CSS só mostra quando a abertura vai rodar), para cobrir a tela desde a primeira pintura
  const [estado, setEstado] = useState<"espera" | "ativa" | "fim">("espera");
  const ativa = estado === "ativa";
  const capa = useRef<HTMLDivElement>(null);
  const traco = useRef<SVGPathElement>(null);
  const ponto = useRef<HTMLSpanElement>(null);
  const letra = useRef<HTMLSpanElement>(null);
  const textos = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const pular = useRef<() => void>(() => {});

  useEffect(() => {
    setEstado(document.documentElement.getAttribute("data-abertura") === "rodando" ? "ativa" : "fim");
  }, []);

  useEffect(() => {
    if (!ativa) return;
    const raiz = document.documentElement;
    const w = window.innerWidth, h = window.innerHeight;
    window.scrollTo(0, 0);
    const { d, fim } = labirinto(w, h);
    const p = traco.current!, s = svg.current!, c = capa.current!, pt = ponto.current!, l = letra.current!, tx = textos.current!;
    s.setAttribute("viewBox", `0 0 ${w} ${h}`);
    p.setAttribute("d", d);
    const total = p.getTotalLength();
    p.style.strokeDasharray = `${total} ${total}`;
    p.style.strokeDashoffset = String(total);
    pt.style.transform = `translate(${fim.x}px, ${fim.y}px) translate(-50%, -50%) scale(0)`;

    const alvoEl = document.querySelector<HTMLElement>('[data-fio="0"]');
    const alvo = alvoEl ? posicaoNaPagina(alvoEl) : { x: w / 2, y: h / 2 };
    const tamFinal = alvoEl ? Math.max(8, parseFloat(getComputedStyle(alvoEl.parentElement!).fontSize) * 0.15) : 10;
    const raio = Math.hypot(Math.max(fim.x, w - fim.x), Math.max(fim.y, h - fim.y));

    const T = { desenho: 1750, pausa: 350, puxar: 500, iris: 1000 };
    const inicio = performance.now();
    // para revisar: ?abertura=1500 congela a abertura nesse instante (em milissegundos)
    const congelado = Number(new URLSearchParams(window.location.search).get("abertura") ?? NaN);
    let quadro = 0;
    let acabou = false;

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
      // 1. o fio percorre o labirinto até o centro
      const a = Math.min(1, t / T.desenho);
      p.style.strokeDashoffset = String(total * (1 - suave(a)));
      l.textContent = LETRAS[Math.min(LETRAS.length - 1, Math.floor(suave(a) * LETRAS.length))];
      // 2. no centro, o fio vira um ponto
      const b = Math.min(1, Math.max(0, (t - T.desenho) / T.pausa));
      // 3. o fio é puxado de volta e some pelo começo
      const e = Math.min(1, Math.max(0, (t - T.desenho - T.pausa * 0.6) / T.puxar));
      if (e > 0) p.style.strokeDashoffset = String(-total * suave(e));
      tx.style.opacity = String(1 - e);
      // 4. a tela se abre a partir do centro e o ponto voa para o título
      const f = Math.min(1, Math.max(0, (t - T.desenho - T.pausa - T.puxar * 0.5) / T.iris));
      const r = raio * saida(f);
      c.style.setProperty("--iris", `${r}px`);
      if (f > 0 && raiz.getAttribute("data-abertura") === "rodando") raiz.setAttribute("data-abertura", "abrindo");
      const g = saida(f);
      const px = fim.x + (alvo.x - fim.x) * g, py = fim.y + (alvo.y - fim.y) * g;
      const escala = b * (1 + 0.35 * Math.sin(Math.PI * b)) * (1 - g) + (tamFinal / 14) * g;
      pt.style.transform = `translate(${px}px, ${py}px) translate(-50%, -50%) scale(${f > 0 ? escala : b * (1 + 0.35 * Math.sin(Math.PI * b))})`;
      pt.style.opacity = f > 0.92 ? String(1 - (f - 0.92) / 0.08) : "1";
      if (Number.isFinite(congelado)) return;
      if (f >= 1) return terminar();
      quadro = requestAnimationFrame(quadroAnim);
    }
    c.style.setProperty("--cx", `${fim.x}px`);
    c.style.setProperty("--cy", `${fim.y}px`);
    quadro = requestAnimationFrame(quadroAnim);

    const tecla = (ev: KeyboardEvent) => { if (["Escape", "Enter", " "].includes(ev.key)) terminar(); };
    window.addEventListener("keydown", tecla);
    return () => { cancelAnimationFrame(quadro); window.removeEventListener("keydown", tecla); };
  }, [ativa]);

  if (estado === "fim") return null;
  return (
    <>
      <div
        ref={capa}
        aria-hidden
        className="abertura fixed inset-0 z-[100] bg-tinta"
        style={{
          WebkitMaskImage: "radial-gradient(circle at var(--cx) var(--cy), transparent var(--iris, 0px), #000 calc(var(--iris, 0px) + 1px))",
          maskImage: "radial-gradient(circle at var(--cx) var(--cy), transparent var(--iris, 0px), #000 calc(var(--iris, 0px) + 1px))",
        }}
      >
        <svg ref={svg} className="absolute inset-0 h-full w-full">
          <path ref={traco} fill="none" stroke="var(--color-fio)" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div ref={textos} className="absolute inset-0 text-linho/70">
          <span className="titulo-suave absolute left-5 top-5 text-sm italic sm:left-10 sm:top-8">μίτος</span>
          <span ref={letra} className="titulo-suave absolute bottom-5 left-5 text-5xl text-fio sm:bottom-8 sm:left-10 sm:text-7xl">Α</span>
          <span className="absolute bottom-6 left-20 text-[11px] uppercase tracking-[0.25em] text-linho/40 sm:bottom-10 sm:left-32">do começo ao fim</span>
        </div>
      </div>
      {/* enquanto o código carrega, um ponto pulsa no centro: a ponta do fio esperando */}
      {!ativa && <span aria-hidden className="abertura pulsar fixed left-1/2 top-1/2 z-[101] h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fio" />}
      <span ref={ponto} aria-hidden className="abertura pointer-events-none fixed left-0 top-0 z-[101] h-[14px] w-[14px] rounded-full bg-fio" style={{ transform: "scale(0)" }} />
      <button
        type="button"
        onClick={() => pular.current()}
        className="abertura fixed bottom-5 right-5 z-[102] rounded-full border border-linho/20 px-4 py-2 text-xs uppercase tracking-[0.2em] text-linho/60 hover:text-linho sm:bottom-8 sm:right-10"
      >
        Pular
      </button>
    </>
  );
}
