"use client";

import { useEffect, useRef } from "react";
import { emSvg, murosEmSvg, pontoNoCaminho } from "@/lib/labirinto";
import { ACUMULADO, LAB, enquadrar } from "./geometria";

/**
 * O mundo: o labirinto fixo no fundo da página, com a câmera e o fio comandados pela rolagem.
 *
 * A página é uma sequência de trechos ([data-trecho]):
 * - "descida": a câmera sai da visão do labirinto inteiro e desce até a entrada;
 * - "corredor": o fio avança de data-de até data-ate (distâncias no caminho) e a câmera acompanha a ponta;
 * - "sala": a câmera estaciona na sala e aproxima, enquanto o conteúdo passa por cima;
 * - "centro": o fio chega ao fim e a câmera sobe até mostrar o caminho inteiro.
 *
 * A cada quadro publica o avanço em --fio (0 a 1, usado pelo novelo) e no evento "mitos:percurso".
 */

type Trecho = { tipo: string; de: number; ate: number; topo: number; altura: number; ponto?: { x: number; y: number } };
type Camera = { l: number; cx: number; cy: number; z: number };

const suave = (t: number) => t * t * (3 - 2 * t);
const mistura = (a: number, b: number, t: number) => a + (b - a) * t;
const corte = (t: number) => Math.max(0, Math.min(1, t));

export function Mundo() {
  const svg = useRef<SVGSVGElement>(null);
  const grupo = useRef<SVGGElement>(null);
  const fio = useRef<SVGPathElement>(null);
  const brilho = useRef<SVGPathElement>(null);
  const ponta = useRef<SVGCircleElement>(null);
  const halo = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const raiz = document.documentElement;
    const parado = window.matchMedia("(prefers-reduced-motion: reduce)");
    const total = ACUMULADO[ACUMULADO.length - 1];
    let trechos: Trecho[] = [];
    let w = window.innerWidth, h = window.innerHeight;
    const atual: Camera = { l: 0, cx: 0, cy: 0, z: 1 };
    let alvo: Camera = { ...atual };
    let quadro = 0;
    let primeiro = true;

    function medir() {
      w = window.innerWidth; h = window.innerHeight;
      trechos = [...document.querySelectorAll<HTMLElement>("[data-trecho]")].map((el) => {
        const r = el.getBoundingClientRect();
        return { tipo: el.dataset.trecho!, de: Number(el.dataset.de ?? 0), ate: Number(el.dataset.ate ?? 0), topo: r.top + window.scrollY, altura: r.height };
      });
      calcular();
      if (primeiro) { Object.assign(atual, alvo); primeiro = false; }
      desenhar();
    }

    /** Quanto a câmera aproxima e para onde desloca a sala, conforme o tamanho da tela. */
    function zooms() {
      const largo = w >= 1024;
      const base = Math.min(w, h) / 900;
      return {
        corredor: (largo ? 1.25 : 1.05) * Math.max(0.75, base),
        sala: (largo ? 1.7 : 1.4) * Math.max(0.75, base),
        // na sala, o ponto da sala fica à esquerda (computador) ou no alto (celular), fora do conteúdo
        desvio: largo ? { x: 0.24 * w, y: 0 } : { x: 0, y: 0.3 * h },
      };
    }

    function calcular() {
      const foco = window.scrollY + h * 0.5;
      const geral = enquadrar(w, h);
      const z = zooms();
      const inicio = LAB.entrada;
      const t = trechos.find((x) => foco >= x.topo && foco < x.topo + x.altura);
      const antes = !t && trechos.length > 0 && foco < trechos[0].topo;
      const depois = !t && !antes;

      const emSala = (l: number, peso: number, zbase: number): Camera => {
        const { p, dx, dy } = pontoNoCaminho(LAB.caminho, ACUMULADO, l);
        const zz = mistura(zbase, z.sala, peso);
        // olha um pouco à frente no corredor; na sala, desloca para o conteúdo não cobrir
        const frente = (1 - peso) * 90;
        return { l, z: zz, cx: p.x + dx * frente + (z.desvio.x * peso) / zz, cy: p.y + dy * frente + (z.desvio.y * peso) / zz };
      };

      if (antes || !t) {
        if (depois) {
          alvo = { l: total, z: geral.escala, cx: geral.cx, cy: geral.cy };
        } else {
          alvo = { l: 0, z: geral.escala, cx: geral.cx, cy: geral.cy };
        }
        return;
      }
      const k = corte((foco - t.topo) / Math.max(1, t.altura));
      if (t.tipo === "descida") {
        const e = suave(k);
        alvo = { l: 0, z: mistura(geral.escala, z.corredor, e), cx: mistura(geral.cx, inicio.x, e), cy: mistura(geral.cy, inicio.y - 120, e) };
      } else if (t.tipo === "corredor") {
        const l = mistura(t.de, t.ate, k);
        // aproxima ao sair de uma sala e ao chegar na próxima
        const chegando = suave(corte((k - 0.78) / 0.22));
        const saindo = t.de > 0 ? suave(corte(1 - k / 0.18)) : 0;
        alvo = emSala(l, Math.max(chegando, saindo), z.corredor);
      } else if (t.tipo === "sala") {
        alvo = emSala(t.ate, 1, z.corredor);
      } else if (t.tipo === "centro") {
        const e = suave(corte(k * 1.6));
        const fim = pontoNoCaminho(LAB.caminho, ACUMULADO, total).p;
        const zFim = geral.escala * 0.68;
        // o labirinto inteiro sobe para a parte de cima da tela; embaixo fica o texto
        const cyFim = geral.cy + (h * 0.2) / zFim;
        alvo = { l: total, z: mistura(z.corredor, zFim, e), cx: mistura(fim.x, geral.cx, e), cy: mistura(fim.y, cyFim, e) };
      }
    }

    function desenhar() {
      const g = grupo.current, f = fio.current, b = brilho.current, p = ponta.current, hl = halo.current;
      if (!g || !f || !b || !p || !hl) return;
      g.setAttribute("transform", `translate(${w / 2},${h / 2}) scale(${atual.z}) translate(${-atual.cx},${-atual.cy})`);
      const l = Math.max(0, atual.l);
      // o traço é medido em unidades do mundo; a espessura é corrigida pela escala para parecer constante
      f.style.strokeDasharray = `${l} ${total + 10}`;
      b.style.strokeDasharray = `${l} ${total + 10}`;
      f.setAttribute("stroke-width", String(2.4 / atual.z));
      b.setAttribute("stroke-width", String(10 / atual.z));
      const q = pontoNoCaminho(LAB.caminho, ACUMULADO, l).p;
      p.setAttribute("cx", String(q.x)); p.setAttribute("cy", String(q.y));
      p.setAttribute("r", String(4.5 / atual.z));
      hl.setAttribute("cx", String(q.x)); hl.setAttribute("cy", String(q.y));
      hl.setAttribute("r", String(16 / atual.z));
      raiz.style.setProperty("--fio", (l / total).toFixed(4));
      window.dispatchEvent(new CustomEvent("mitos:percurso", { detail: { l, total } }));
    }

    function animar() {
      const s = parado.matches ? 1 : 0.11;
      let mexeu = false;
      for (const k of ["l", "cx", "cy", "z"] as const) {
        const d = alvo[k] - atual[k];
        const limiar = k === "z" ? 0.0005 : 0.05;
        if (Math.abs(d) > limiar) { atual[k] += d * s; mexeu = true; } else atual[k] = alvo[k];
      }
      desenhar();
      quadro = mexeu ? requestAnimationFrame(animar) : 0;
    }

    function aoRolar() {
      calcular();
      if (!quadro) quadro = requestAnimationFrame(animar);
    }

    medir();
    const obs = new ResizeObserver(() => medir());
    obs.observe(document.body);
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", medir);
    window.addEventListener("mitos:medir", medir);
    return () => {
      obs.disconnect();
      cancelAnimationFrame(quadro);
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", medir);
      window.removeEventListener("mitos:medir", medir);
      raiz.style.removeProperty("--fio");
    };
  }, []);

  const d = emSvg(LAB.caminho);
  const { x, y, largura, altura } = LAB.limites;
  const borda = LAB.meia + LAB.u * 0.35;

  return (
    <div aria-hidden className="mundo fundo-azul fixed inset-0 z-0 overflow-hidden">
      <svg ref={svg} className="absolute inset-0 h-full w-full">
        <defs>
          <pattern id="greca-mundo" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M0 22.5H21V1.5H3V18H17V6H8V13.5H12.5" fill="none" stroke="#d6e4ff" strokeWidth="1.5" opacity="0.35" />
          </pattern>
          {/* papel quadriculado bem leve no chão, como uma prancheta de arquiteto */}
          <pattern id="quadricula" width={LAB.u} height={LAB.u} patternUnits="userSpaceOnUse" x={-LAB.meia} y={-LAB.meia}>
            <path d={`M${LAB.u} 0H0V${LAB.u}`} fill="none" stroke="#d6e4ff" strokeOpacity="0.06" strokeWidth="1" />
          </pattern>
        </defs>
        <g ref={grupo}>
          {/* o chão, a quadrícula e a muralha com a greca */}
          <rect x={x} y={y} width={largura} height={altura} fill="rgba(6,30,96,0.55)" />
          <rect x={-LAB.meia} y={-LAB.meia} width={LAB.meia * 2} height={LAB.meia * 2} fill="url(#quadricula)" />
          <path
            d={`M${-borda - 26},${-borda - 26}H${borda + 26}V${borda + 26}H${-borda - 26}Z M${-borda},${-borda}V${borda}H${borda}V${-borda}Z`}
            fill="url(#greca-mundo)"
            fillRule="evenodd"
          />
          {/* os muros, com os becos sem saída */}
          <path d={murosEmSvg(LAB.muros)} fill="none" stroke="#d6e4ff" strokeOpacity="0.8" strokeWidth="1.3" strokeLinecap="square" vectorEffect="non-scaling-stroke" />
          {/* as salas: um medalhão gravado no chão */}
          {LAB.salas.map((s) => (
            <g key={s.id} transform={`translate(${s.ponto.x},${s.ponto.y})`}>
              <circle r={LAB.u * 0.3} fill="#071d5c" stroke="var(--color-fio)" strokeOpacity="0.8" strokeWidth="1" vectorEffect="non-scaling-stroke" />
              <text textAnchor="middle" dominantBaseline="central" className="titulo-suave" fill="var(--color-linho)" fontSize={LAB.u * 0.26}>{s.numeral.replace("΄", "")}</text>
            </g>
          ))}
          {/* o centro */}
          <g transform={`translate(${LAB.centro.x},${LAB.centro.y})`}>
            <circle r={LAB.u * 1.2} fill="none" stroke="var(--color-fio)" strokeOpacity="0.55" strokeWidth="1" vectorEffect="non-scaling-stroke" strokeDasharray="3 5" />
          </g>
          {/* o fio: um brilho largo e suave por baixo, o traço por cima */}
          <path ref={brilho} d={d} fill="none" stroke="var(--color-fio)" strokeOpacity="0.22" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: "0 99999" }} />
          <path ref={fio} d={d} fill="none" stroke="var(--color-fio)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: "0 99999" }} />
          <circle ref={halo} r="16" fill="var(--color-fio)" opacity="0.2" className="pulsar-halo" />
          <circle ref={ponta} r="4" fill="var(--color-fio-claro)" />
        </g>
      </svg>
      {/* vinheta: escurece as bordas para o centro da tela ganhar luz */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(2,8,26,.7)_100%)]" />
    </div>
  );
}
