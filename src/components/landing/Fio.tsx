"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * O fio que atravessa a landing.
 *
 * É um único traço do começo ao fim da página, sem cortes. Os pontos por onde ele passa
 * são marcados no conteúdo com <Ponto n={...} /> e medidos no DOM, então o fio continua
 * inteiro em qualquer tamanho de tela. Ele se desenha conforme a pessoa desce e se recolhe
 * quando ela sobe. A ponta acompanha uma altura fixa da tela, para estar sempre à vista.
 *
 * O quanto já foi desenrolado vai para a variável CSS --fio no <html> (de 0 a 1),
 * que o novelo do cabeçalho usa para diminuir.
 */

const ALTURA_DA_PONTA = 0.62; // onde a ponta do fio fica, em fração da altura da tela
const PASSO = 4; // distância entre as amostras do caminho, em px
const SUAVIDADE = 0.14; // quanto a ponta anda por quadro em direção ao alvo (0 a 1)

type P = { x: number; y: number };

/** Curva suave que passa por todos os pontos (Catmull-Rom convertida em Bézier). */
export function caminhoSuave(pts: P[], largura = Infinity): string {
  if (pts.length < 2) return "";
  // segura os pontos de controle dentro da página, para as curvas não fazerem laços fora da tela
  const x = (v: number) => Math.min(largura - 3, Math.max(3, v));
  const f = (n: number) => Math.round(n * 10) / 10;
  let d = `M${f(pts[0].x)},${f(pts[0].y)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = { x: x(p1.x + (p2.x - p0.x) / 6), y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: x(p2.x - (p3.x - p1.x) / 6), y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${f(c1.x)},${f(c1.y)} ${f(c2.x)},${f(c2.y)} ${f(p2.x)},${f(p2.y)}`;
  }
  return d;
}

/** Marca um ponto por onde o fio passa. A ordem é dada por `n`. */
export function Ponto({ n, className = "" }: { n: number; className?: string }) {
  return <span aria-hidden data-fio={n} className={`pointer-events-none absolute h-px w-px ${className}`} />;
}

export function Fio({ children }: { children: ReactNode }) {
  const caixa = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const medida = useRef<SVGPathElement>(null);
  const revelado = useRef<SVGPathElement>(null);
  const ponta = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const el = caixa.current;
    if (!el || !svg.current || !medida.current || !revelado.current || !ponta.current) return;
    const s = svg.current, m = medida.current, r = revelado.current, pt = ponta.current;
    const raiz = document.documentElement;
    const parado = window.matchMedia("(prefers-reduced-motion: reduce)");

    let total = 0;
    let amostras: P[] = [];
    let alturaMax: number[] = []; // maior y já alcançado até cada amostra (deixa a busca sempre crescente)
    let atual = 0;
    let alvo = 0;
    let quadro = 0;

    function desenhar(comprimento: number) {
      r.style.strokeDashoffset = String(total - comprimento);
      const i = Math.min(amostras.length - 1, Math.max(0, Math.round(comprimento / PASSO)));
      const p = amostras[i];
      if (p) { pt.setAttribute("cx", String(p.x)); pt.setAttribute("cy", String(p.y)); }
      pt.style.opacity = comprimento > 2 && comprimento < total - 2 ? "1" : "0";
      raiz.style.setProperty("--fio", total ? (comprimento / total).toFixed(4) : "0");
    }

    /** Até onde o fio deve estar desenrolado para a ponta ficar na altura certa da tela. */
    function calcularAlvo() {
      if (!total) return 0;
      if (parado.matches) return total;
      const topo = el!.getBoundingClientRect().top + window.scrollY;
      const y = window.scrollY + window.innerHeight * ALTURA_DA_PONTA - topo;
      // no fim da página, desenrola até o fim mesmo que a ponta não alcance a altura
      const noFim = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      if (noFim) return total;
      let lo = 0, hi = alturaMax.length - 1;
      if (y <= alturaMax[0]) return 0;
      while (lo < hi) {
        const meio = (lo + hi) >> 1;
        if (alturaMax[meio] < y) lo = meio + 1; else hi = meio;
      }
      return Math.min(total, lo * PASSO);
    }

    function animar() {
      const dif = alvo - atual;
      if (Math.abs(dif) < 0.5) { atual = alvo; desenhar(atual); quadro = 0; return; }
      atual += dif * SUAVIDADE;
      desenhar(atual);
      quadro = requestAnimationFrame(animar);
    }

    function aoRolar() {
      alvo = calcularAlvo();
      if (parado.matches) { atual = alvo; desenhar(atual); return; }
      if (!quadro) quadro = requestAnimationFrame(animar);
    }

    function medir() {
      const base = el!.getBoundingClientRect();
      const pontos = [...el!.querySelectorAll<HTMLElement>("[data-fio]")]
        .filter((p) => p.offsetParent !== null) // ignora pontos escondidos naquele tamanho de tela
        .sort((a, b) => Number(a.dataset.fio) - Number(b.dataset.fio))
        .map((p) => {
          const q = p.getBoundingClientRect();
          return { x: q.left + q.width / 2 - base.left, y: q.top + q.height / 2 - base.top };
        });
      s.setAttribute("viewBox", `0 0 ${base.width} ${base.height}`);
      s.setAttribute("width", String(base.width));
      s.setAttribute("height", String(base.height));
      const d = caminhoSuave(pontos, base.width);
      for (const c of s.querySelectorAll("[data-traco]")) c.setAttribute("d", d);
      total = d ? m.getTotalLength() : 0;
      amostras = [];
      alturaMax = [];
      let max = -Infinity;
      for (let l = 0; l <= total; l += PASSO) {
        const p = m.getPointAtLength(l);
        amostras.push({ x: p.x, y: p.y });
        max = Math.max(max, p.y);
        alturaMax.push(max);
      }
      r.style.strokeDasharray = `${total} ${total}`;
      alvo = calcularAlvo();
      atual = Math.min(atual, total);
      if (parado.matches || !atual) atual = alvo; // na primeira medição, já começa no lugar certo
      desenhar(atual);
    }

    medir();
    const obs = new ResizeObserver(() => medir());
    obs.observe(el);
    document.fonts?.ready.then(medir);
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", aoRolar);
    parado.addEventListener("change", medir);
    return () => {
      obs.disconnect();
      cancelAnimationFrame(quadro);
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", aoRolar);
      parado.removeEventListener("change", medir);
      raiz.style.removeProperty("--fio");
    };
  }, []);

  return (
    <div ref={caixa} className="relative">
      <svg ref={svg} aria-hidden className="pointer-events-none absolute left-0 top-0 z-0 overflow-visible">
        <defs>
          {/* a máscara revela o fio aos poucos; por baixo dela, o fio tem duas camadas para parecer torcido */}
          <mask id="fio-revelado" maskUnits="userSpaceOnUse">
            <path ref={revelado} data-traco fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" />
          </mask>
        </defs>
        <path ref={medida} data-traco fill="none" stroke="none" />
        <g mask="url(#fio-revelado)" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path data-traco stroke="var(--color-fio)" strokeWidth={1.6} />
          {/* fibras: um traço mais claro e picotado por cima dá a textura de linha torcida */}
          <path data-traco stroke="var(--color-fio-claro)" strokeWidth={0.7} strokeDasharray="1.5 4.5" />
        </g>
        <circle ref={ponta} r={2.6} fill="var(--color-fio-escuro)" style={{ opacity: 0, transition: "opacity .3s" }} />
      </svg>
      <div className="relative z-10">{children}</div>
    </div>
  );
}
