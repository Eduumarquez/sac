"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Pequenos detalhes da landing. Nenhum é necessário para entender a página;
 * todos recompensam quem presta atenção.
 */

/** Revela os elementos .revelar quando entram na tela (uma vez só). */
export function Revelador() {
  useEffect(() => {
    const obs = new IntersectionObserver(
      (itens) => {
        for (const i of itens) {
          if (i.isIntersecting) { (i.target as HTMLElement).dataset.visivel = "true"; obs.unobserve(i.target); }
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    document.querySelectorAll(".revelar").forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);
  return null;
}

/** A página que não te solta: ao trocar de aba, o título chama de volta. Mais um recado no console. */
export function Recados() {
  useEffect(() => {
    const original = document.title;
    const aoMudar = () => { document.title = document.hidden ? "O fio ainda está com você." : original; };
    document.addEventListener("visibilitychange", aoMudar);
    const w = window as unknown as { __mitos?: boolean };
    if (!w.__mitos) {
      w.__mitos = true;
      console.log(
        "%cμίτος%c\n\nO fio que Ariadne deu a Teseu.\nO labirinto de Creta tem um caminho só: não dá para errar, só dá para parar.\nQuem segue o fio sempre encontra a saída.",
        "font: 600 32px Georgia, serif; color: #d4562a",
        "font: 13px/1.6 Georgia, serif; color: #685e55",
      );
    }
    return () => { document.removeEventListener("visibilitychange", aoMudar); document.title = original; };
  }, []);
  return null;
}

/**
 * A ponta do fio no cursor: um fio curto segue o mouse com atraso de mola,
 * como se o visitante segurasse a outra ponta. Só em computador, nunca com movimento reduzido.
 */
export function FioDoCursor() {
  const traco = useRef<SVGPathElement>(null);
  const ponta = useRef<SVGCircleElement>(null);
  const [ligado, setLigado] = useState(false);

  useEffect(() => {
    const fino = window.matchMedia("(pointer: fine)").matches;
    const parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (fino && !parado) setLigado(true);
  }, []);

  useEffect(() => {
    if (!ligado) return;
    const N = 14;
    const pts = Array.from({ length: N }, () => ({ x: -100, y: -100 }));
    const mouse = { x: -100, y: -100 };
    let visivel = false;
    let quadro = 0;
    let parado = 0;

    function mover(e: PointerEvent) {
      mouse.x = e.clientX; mouse.y = e.clientY;
      if (!visivel) { pts.forEach((p) => { p.x = mouse.x; p.y = mouse.y; }); visivel = true; }
      parado = 0;
      if (!quadro) quadro = requestAnimationFrame(passo);
    }
    function sair() { visivel = false; if (traco.current) traco.current.style.opacity = "0"; if (ponta.current) ponta.current.style.opacity = "0"; }

    function passo() {
      pts[0].x += (mouse.x - pts[0].x) * 0.5;
      pts[0].y += (mouse.y - pts[0].y) * 0.5;
      for (let i = 1; i < N; i++) {
        pts[i].x += (pts[i - 1].x - pts[i].x) * 0.42;
        pts[i].y += (pts[i - 1].y - pts[i].y) * 0.42 + 0.35; // um pouco de peso: o fio cai
      }
      let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
      for (let i = 1; i < N - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
        d += ` Q${pts[i].x.toFixed(1)},${pts[i].y.toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`;
      }
      const t = traco.current, c = ponta.current;
      const aberto = document.documentElement.getAttribute("data-abertura") !== "rodando";
      if (t && c) {
        t.setAttribute("d", d);
        c.setAttribute("cx", pts[0].x.toFixed(1)); c.setAttribute("cy", pts[0].y.toFixed(1));
        t.style.opacity = visivel && aberto ? "0.85" : "0";
        c.style.opacity = visivel && aberto ? "1" : "0";
      }
      const espalhado = Math.hypot(pts[N - 1].x - pts[0].x, pts[N - 1].y - pts[0].y);
      parado++;
      if (espalhado < 1.5 && parado > 30) { quadro = 0; return; }
      quadro = requestAnimationFrame(passo);
    }

    window.addEventListener("pointermove", mover, { passive: true });
    document.addEventListener("pointerleave", sair);
    return () => { cancelAnimationFrame(quadro); window.removeEventListener("pointermove", mover); document.removeEventListener("pointerleave", sair); };
  }, [ligado]);

  if (!ligado) return null;
  return (
    <svg aria-hidden className="pointer-events-none fixed inset-0 z-[90] h-full w-full">
      <path ref={traco} fill="none" stroke="var(--color-fio)" strokeWidth={1.3} strokeLinecap="round" style={{ opacity: 0, transition: "opacity .3s" }} />
      <circle ref={ponta} r={2.5} fill="var(--color-fio)" style={{ opacity: 0, transition: "opacity .3s" }} />
    </svg>
  );
}

/** No cabeçalho: o numeral grego da seção que está na tela (Α΄, Β΄, Γ΄...). */
export function SecaoAtual() {
  const [atual, setAtual] = useState<{ n: string; nome: string } | null>(null);
  useEffect(() => {
    const secoes = [...document.querySelectorAll<HTMLElement>("[data-secao]")];
    const obs = new IntersectionObserver(
      (itens) => {
        for (const i of itens) {
          if (i.isIntersecting) {
            const el = i.target as HTMLElement;
            setAtual({ n: el.dataset.secao!, nome: el.dataset.nome ?? "" });
          }
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    secoes.forEach((s) => obs.observe(s));
    return () => obs.disconnect();
  }, []);
  return (
    <span aria-hidden className="hidden min-w-[9rem] items-baseline justify-end gap-2 text-sm md:flex">
      {atual && (
        <span key={atual.n} className="animar-entrada flex items-baseline gap-2">
          <span className="titulo-suave text-lg text-fio">{atual.n}</span>
          <span className="text-linho/60">{atual.nome}</span>
        </span>
      )}
    </span>
  );
}
