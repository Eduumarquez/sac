"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { projetar, facesDosMuros, type Vista } from "@/lib/maquete";
import type { Muro, Ponto } from "@/lib/labirinto";
import { BotaoDemo } from "@/components/landing/BotaoDemo";
import { NOME } from "@/lib/marca";
import { LAB, enquadrar } from "./geometria";

/**
 * A entrada: o labirinto visto de fora.
 *
 * 1. Linhas entram pelas bordas da tela, de várias direções, e desenham os muros, de fora para dentro.
 * 2. A planta pronta se ergue em maquete. Arrastar gira, com inércia; a chave Planta/Maquete alterna.
 * 3. Etiquetas presas por linhas finas apontam para as salas e o centro.
 * 4. Ao rolar, a maquete volta a ser planta, de frente, e some: o percurso começa por baixo dela.
 */

const AGORA = [
  "segurando a outra ponta de 412 fios",
  "lembrando a recepção de dar oi pra Carla",
  "percebendo quem sumiu desde terça",
  "avisando o personal que o treino do Rafael venceu",
  "contando quem voltou depois da mensagem",
  "achando que ninguém desiste de uma vez",
];

const INCLINACAO_MAQUETE = 0.8;
const PLANTA = Math.PI / 2;
const COR_MURO = "rgba(214,228,255,0.85)";
const COR_FACE = "#0a2c80";
const N_RISCOS = 16; // quantas linhas entram desenhando
const DURACAO_DESENHO = 2600;

/** Os muros cortados em pedaços de uma célula, para a ordem de desenho da maquete não errar. */
const MUROS_3D: Muro[] = LAB.muros.flatMap(([a, b]) => {
  const L = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.max(1, Math.round(L / LAB.u));
  return Array.from({ length: n }, (_, i): Muro => [
    { x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n },
    { x: a.x + ((b.x - a.x) * (i + 1)) / n, y: a.y + ((b.y - a.y) * (i + 1)) / n },
  ]);
});

/**
 * Divide os muros entre as linhas que vão desenhá-los: cada linha cuida de uma fatia (pelo ângulo
 * em volta do centro) e desenha de fora para dentro. Cada uma entra da borda da tela na sua direção.
 */
function riscos(): { entrada: string; muros: string }[] {
  const fatias: { m: Muro; d: number }[][] = Array.from({ length: N_RISCOS }, () => []);
  for (const m of LAB.muros) {
    const mx = (m[0].x + m[1].x) / 2, my = (m[0].y + m[1].y) / 2;
    const ang = (Math.atan2(my, mx) + Math.PI * 2) % (Math.PI * 2);
    fatias[Math.floor((ang / (Math.PI * 2)) * N_RISCOS) % N_RISCOS].push({ m, d: Math.hypot(mx, my) });
  }
  return fatias.map((f, k) => {
    f.sort((a, b) => b.d - a.d);
    const ang = ((k + 0.5) / N_RISCOS) * Math.PI * 2;
    const longe = LAB.meia * 2.4;
    const de: Ponto = { x: Math.cos(ang) * longe, y: Math.sin(ang) * longe };
    // começa pela ponta do primeiro muro mais perto de onde a linha vem
    const primeiro = f[0]?.m;
    const ini = primeiro ? (Math.hypot(primeiro[0].x - de.x, primeiro[0].y - de.y) < Math.hypot(primeiro[1].x - de.x, primeiro[1].y - de.y) ? primeiro[0] : primeiro[1]) : { x: 0, y: 0 };
    const muros = f.map(({ m }) => {
      const [a, b] = m === primeiro && ini === m[1] ? [m[1], m[0]] : m;
      return `M${a.x},${a.y}L${b.x},${b.y}`;
    }).join("");
    return { entrada: `M${de.x},${de.y}L${ini.x},${ini.y}`, muros };
  });
}
const RISCOS = riscos();

export function Entrada() {
  const secao = useRef<HTMLElement>(null);
  const palco = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const grupoRiscos = useRef<SVGGElement>(null);
  const linhas = useRef<(SVGPathElement | null)[]>([]);
  const etiquetas = useRef<(HTMLDivElement | null)[]>([]);
  const [maquete, setMaquete] = useState(true);
  const querMaquete = useRef(true);
  const [frase, setFrase] = useState(0);
  const acordarRef = useRef<() => void>(() => {});

  useEffect(() => { querMaquete.current = maquete; acordarRef.current(); }, [maquete]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setFrase((f) => (f + 1) % AGORA.length), 3600);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const raiz = document.documentElement;
    const parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = palco.current!, sec = secao.current!, cv = tela.current!, gr = grupoRiscos.current!;
    const ctx = cv.getContext("2d")!;
    let w = 0, h = 0, dpr = 1;
    let erguida = 0;
    let giro = -0.6;
    let velocidade = 0;
    let arrastando = false;
    let ultimoX = 0;
    let visivel = true;
    let quadro = 0;
    let inicioDesenho = -1;
    let desenho = parado ? 1 : 0; // 0 a 1: as linhas desenhando o labirinto
    // para revisar: ?desenho=0.4 congela o desenho nesse ponto
    const congelado = Number(new URLSearchParams(window.location.search).get("desenho") ?? NaN);
    if (Number.isFinite(congelado)) desenho = congelado;

    // prepara o tracejado das linhas que desenham
    const caminhosRisco = [...gr.querySelectorAll<SVGPathElement>("path[data-risco]")];
    const tamanhos = caminhosRisco.map((p) => p.getTotalLength());
    caminhosRisco.forEach((p, i) => { p.style.strokeDasharray = `${tamanhos[i]} ${tamanhos[i] + 1}`; p.style.strokeDashoffset = String(tamanhos[i]); });

    const pronta = () => raiz.getAttribute("data-abertura") !== "rodando";

    function medir() {
      w = el.clientWidth; h = el.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = w * dpr; cv.height = h * dpr;
    }

    function progressoDaRolagem() {
      const r = sec.getBoundingClientRect();
      return Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - window.innerHeight)));
    }

    function desenhar() {
      const p = progressoDaRolagem();
      const achata = Math.max(0, Math.min(1, (p - 0.3) / 0.45));
      const e = erguida * (1 - achata);
      const v: Vista = { giro: giro * e, inclinacao: PLANTA + (INCLINACAO_MAQUETE - PLANTA) * e, altura: LAB.u * 0.95 * e };
      const ajuste = enquadrar(w, h, w < 640 ? 0.94 - 0.22 * e : 0.8);
      const sobe = (1 - Math.sin(v.inclinacao)) * LAB.limites.altura * 0.1;
      const ox = w / 2, oy = h / 2 + 10;
      const tx = (q: { x: number; y: number }) => ox + (q.x - ajuste.cx) * ajuste.escala;
      const ty = (q: { x: number; y: number }) => oy + (q.y - ajuste.cy + sobe) * ajuste.escala;

      // 1. as linhas desenhando (em planta, sem giro): mesma escala e lugar da maquete
      gr.setAttribute("transform", `translate(${ox},${oy}) scale(${ajuste.escala}) translate(${-ajuste.cx},${-ajuste.cy})`);
      gr.style.opacity = desenho < 1 ? "1" : "0";
      if (desenho < 1) {
        const larg = String(1.4 / ajuste.escala);
        caminhosRisco.forEach((c, i) => {
          const k = Math.floor(i / 2), entrada = i % 2 === 0;
          const atraso = (k % N_RISCOS) * 0.025;
          const t = Math.max(0, Math.min(1, (desenho - atraso) / (1 - N_RISCOS * 0.025)));
          c.setAttribute("stroke-width", entrada ? String(2 / ajuste.escala) : larg);
          if (entrada) {
            // a linha de entrada chega do lado de fora e depois se recolhe, como um cometa
            const chega = Math.min(1, t / 0.22), some = Math.max(0, (t - 0.22) / 0.25);
            c.style.strokeDashoffset = String(tamanhos[i] * (1 - chega) - tamanhos[i] * Math.min(1, some));
          } else {
            const traca = Math.max(0, Math.min(1, (t - 0.18) / 0.82));
            c.style.strokeDashoffset = String(tamanhos[i] * (1 - traca));
          }
        });
      }

      // 2. a maquete, em canvas
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      cv.style.opacity = desenho >= 1 ? "1" : "0";
      if (desenho >= 1) {
        const b = LAB.meia + LAB.u * 0.35;
        const chao = [{ x: -b, y: -b }, { x: b, y: -b }, { x: b, y: b }, { x: -b, y: b }].map((q) => projetar(q, 0, v));
        ctx.beginPath();
        chao.forEach((q, i) => (i ? ctx.lineTo(tx(q), ty(q)) : ctx.moveTo(tx(q), ty(q))));
        ctx.closePath();
        ctx.fillStyle = "rgba(8,36,110,0.55)";
        ctx.fill();
        ctx.strokeStyle = "rgba(214,228,255,0.25)";
        ctx.lineWidth = 1;
        ctx.stroke();
        // o caminho certo, bem apagado no chão
        ctx.beginPath();
        LAB.caminho.forEach((pt, i) => { const q = projetar(pt, 0, v); if (i) ctx.lineTo(tx(q), ty(q)); else ctx.moveTo(tx(q), ty(q)); });
        ctx.strokeStyle = "rgba(242,181,68,0.18)";
        ctx.lineWidth = 2;
        ctx.stroke();
        // os muros, do fundo para a frente
        ctx.lineJoin = "round";
        ctx.lineWidth = 1;
        for (const f of facesDosMuros(MUROS_3D, v)) {
          ctx.beginPath();
          f.pontos.forEach((q, i) => (i ? ctx.lineTo(tx(q), ty(q)) : ctx.moveTo(tx(q), ty(q))));
          ctx.closePath();
          if (v.altura > 0.5) { ctx.fillStyle = COR_FACE; ctx.fill(); }
          ctx.strokeStyle = COR_MURO;
          ctx.stroke();
        }
      }

      // 3. etiquetas presas por uma linha fina ao ponto de cada sala
      const pontos = [...LAB.salas.map((s) => s.ponto), LAB.centro];
      const telas = pontos.map((pt) => { const q = projetar(pt, v.altura * 0.6, v); return { x: tx(q), y: ty(q) }; });
      const estreito = w < 760;
      const lados = telas.map((t, i) => ({ i, t, esq: t.x < w / 2 }));
      const mostra = Math.max(0, Math.min(1, (desenho - 0.85) / 0.15)) * Math.max(0, 1 - achata * 2.2);
      for (const col of [true, false]) {
        const doLado = lados.filter((l) => l.esq === col).sort((a, c) => a.t.y - c.t.y);
        let ultimoY = -Infinity;
        for (const l of doLado) {
          const y = Math.min(h - 110, Math.max(l.t.y, ultimoY + 62, h * 0.3));
          ultimoY = y;
          const et = etiquetas.current[l.i], ln = linhas.current[l.i];
          if (!et || !ln) continue;
          if (estreito) {
            et.style.transform = `translate(${l.t.x}px, ${l.t.y}px) translate(-50%, 8px)`;
            et.dataset.lado = "centro";
            ln.setAttribute("d", "");
          } else {
            const xEt = col ? Math.min(w * 0.2, l.t.x - 80) : Math.max(w * 0.8, l.t.x + 80);
            et.style.transform = `translate(${xEt}px, ${y}px) translate(${col ? "-100%" : "0"}, -50%)`;
            et.dataset.lado = col ? "esquerda" : "direita";
            ln.setAttribute("d", `M${l.t.x},${l.t.y} L${xEt + (col ? 8 : -8)},${y}`);
          }
          et.style.opacity = String(mostra);
          ln.style.opacity = String(mostra * 0.65);
        }
      }
      el.style.opacity = String(1 - Math.max(0, Math.min(1, (p - 0.78) / 0.17)));
    }

    function animar(agora: number) {
      quadro = 0;
      if (!visivel) return;
      let mexeu = false;
      if (desenho < 1 && pronta() && !Number.isFinite(congelado)) {
        if (inicioDesenho < 0) inicioDesenho = agora;
        desenho = Math.min(1, (agora - inicioDesenho) / DURACAO_DESENHO);
        mexeu = true;
      }
      const alvo = desenho >= 1 && querMaquete.current ? 1 : 0;
      if (Math.abs(alvo - erguida) > 0.001) { erguida += (alvo - erguida) * (parado ? 1 : 0.05); mexeu = true; } else erguida = alvo;
      if (!arrastando && !parado && erguida > 0.02) {
        velocidade *= 0.94;
        giro += velocidade + 0.0012 * erguida;
        mexeu = true;
      }
      desenhar();
      if ((mexeu || arrastando || !pronta()) && !(Number.isFinite(congelado) && congelado < 1)) quadro = requestAnimationFrame(animar);
    }
    const acordar = () => { if (!quadro) quadro = requestAnimationFrame(animar); };
    acordarRef.current = acordar;

    const aoApertar = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("a,button")) return;
      arrastando = true; ultimoX = e.clientX; velocidade = 0; el.setPointerCapture(e.pointerId); acordar();
    };
    const aoMover = (e: PointerEvent) => {
      if (!arrastando) return;
      const dx = e.clientX - ultimoX;
      ultimoX = e.clientX;
      giro += dx * 0.006; velocidade = dx * 0.006;
      acordar();
    };
    const aoSoltar = () => { arrastando = false; acordar(); };
    const aoRedimensionar = () => { medir(); desenhar(); };
    const obs = new IntersectionObserver(([i]) => { visivel = i.isIntersecting; if (visivel) acordar(); });
    obs.observe(sec);

    medir();
    el.addEventListener("pointerdown", aoApertar);
    el.addEventListener("pointermove", aoMover);
    el.addEventListener("pointerup", aoSoltar);
    el.addEventListener("pointercancel", aoSoltar);
    window.addEventListener("scroll", desenhar, { passive: true });
    window.addEventListener("resize", aoRedimensionar);
    const mo = new MutationObserver(acordar);
    mo.observe(raiz, { attributes: true, attributeFilter: ["data-abertura"] });
    desenhar();
    acordar();
    return () => {
      cancelAnimationFrame(quadro);
      obs.disconnect(); mo.disconnect();
      el.removeEventListener("pointerdown", aoApertar);
      el.removeEventListener("pointermove", aoMover);
      el.removeEventListener("pointerup", aoSoltar);
      el.removeEventListener("pointercancel", aoSoltar);
      window.removeEventListener("scroll", desenhar);
      window.removeEventListener("resize", aoRedimensionar);
    };
  }, []);

  const rotulos = [...LAB.salas.map((s) => ({ id: s.id, numeral: s.numeral, nome: s.nome, frase: s.frase })), { id: "centro", numeral: "◉", nome: "O centro", frase: "Ver a demonstração." }];

  return (
    <section ref={secao} data-secao="Α΄" data-nome="A entrada" className="relative h-[260vh]">
      <div ref={palco} className="fundo-azul sticky top-0 h-[100svh] w-full touch-pan-y select-none overflow-hidden text-linho" style={{ cursor: "grab" }}>
        <canvas ref={tela} aria-hidden className="absolute inset-0 h-full w-full transition-opacity duration-300" />

        <svg aria-hidden className="absolute inset-0 h-full w-full overflow-visible">
          {/* as linhas que entram desenhando o labirinto: uma de chegada e uma de muros por fatia */}
          <g ref={grupoRiscos} fill="none" strokeLinecap="round" className="transition-opacity duration-500">
            {RISCOS.map((r, k) => [
              <path key={`e${k}`} data-risco d={r.entrada} stroke="var(--color-azul-claro)" />,
              <path key={`m${k}`} data-risco d={r.muros} stroke="rgba(214,228,255,0.85)" />,
            ])}
          </g>
          {rotulos.map((r, i) => (
            <path key={r.id} ref={(e) => { linhas.current[i] = e; }} fill="none" stroke="var(--color-linho)" strokeOpacity="0.7" strokeWidth="0.8" style={{ opacity: 0 }} />
          ))}
        </svg>

        {rotulos.map((r, i) => (
          <div key={r.id} ref={(e) => { etiquetas.current[i] = e; }} className="etiqueta pointer-events-auto absolute left-0 top-0 max-w-[14rem]" style={{ opacity: 0 }}>
            <a href={r.id === "centro" ? "#centro" : `#sala-${r.id}`} className="group block">
              <span className="flex items-baseline gap-2 text-[13px] font-medium uppercase tracking-[0.14em] text-linho group-hover:text-fio">
                <span className="titulo-suave text-base normal-case tracking-normal text-fio">{r.numeral}</span>
                <span className="etiqueta-nome">{r.nome}</span>
              </span>
              <span className="etiqueta-frase mt-0.5 block text-[13px] leading-snug text-linho/60">{r.frase}</span>
            </a>
          </div>
        ))}

        <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-4 px-5 pt-20 sm:px-10 sm:pt-24">
          <h1 className="titulo-suave max-w-[15ch] text-[clamp(2.1rem,4.6vw,4rem)] leading-[1] tracking-[-0.03em] text-linho">
            <span className="linha-titulo"><span>Ninguém desiste</span></span>
            <span className="linha-titulo"><span style={{ ["--atraso" as string]: "110ms" }}>de uma <em className="italic">vez</em><span className="text-fio">.</span></span></span>
          </h1>
          <p className="surgir hidden text-right text-sm leading-relaxed text-linho/70 sm:block" style={{ ["--atraso" as string]: "300ms" }}>
            <span className="text-linho">Para academias</span><br />O sistema que faz o aluno ficar
          </p>
        </div>

        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-3 px-5 pb-5 sm:px-10 sm:pb-8">
          <p className="surgir order-3 w-full truncate text-xs text-linho/60 sm:order-1 sm:w-auto sm:max-w-[40%]" style={{ ["--atraso" as string]: "500ms" }}>
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-fio align-middle" />
            agora: <span key={frase} className="animar-entrada inline-block text-linho/90">{AGORA[frase]}</span>
          </p>
          <div role="group" aria-label="Vista do labirinto" className="surgir order-1 flex rounded-full border border-linho/20 p-1 text-xs sm:order-2" style={{ ["--atraso" as string]: "560ms" }}>
            {([["Planta", false], ["Maquete", true]] as const).map(([rotulo, m]) => (
              <button
                key={rotulo}
                type="button"
                aria-pressed={maquete === m}
                onClick={() => setMaquete(m)}
                className={`rounded-full px-3.5 py-1.5 transition-colors ${maquete === m ? "bg-linho text-tinta" : "text-linho/70 hover:text-linho"}`}
              >
                {rotulo}
              </button>
            ))}
          </div>
          <div className="surgir order-2 flex items-center gap-4 sm:order-3" style={{ ["--atraso" as string]: "620ms" }}>
            <a href="#percurso" className="hidden items-center gap-2 text-xs uppercase tracking-[0.2em] text-linho/70 hover:text-fio md:flex">Entrar no labirinto <ArrowDown size={14} /></a>
            <BotaoDemo className="inline-flex items-center gap-2 rounded-full border border-linho/35 px-5 py-2.5 text-sm text-linho transition-colors hover:border-fio hover:bg-fio hover:text-tinta">
              Ver demonstração <ArrowRight size={15} />
            </BotaoDemo>
          </div>
        </div>
        <span className="sr-only">{NOME}: o labirinto do site, com muitos caminhos e becos sem saída. Arraste para girar a maquete; role para entrar e seguir o fio até o centro.</span>
      </div>
    </section>
  );
}
