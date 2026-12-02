"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { projetar, facesDasParedes, linhaNoChao, type Vista } from "@/lib/maquete";
import { BotaoDemo } from "@/components/landing/BotaoDemo";
import { NOME } from "@/lib/marca";
import { LAB, PAREDES, enquadrar } from "./geometria";

/**
 * A entrada: o labirinto visto de fora, como uma planta de arquiteto que se ergue em maquete.
 *
 * Depois da abertura, a planta (vista de cima) levanta as paredes e inclina.
 * Arrastar gira a maquete, com inércia. A chave Planta/Maquete alterna as duas vistas.
 * Ao rolar, a maquete volta a ser planta, de frente, e some: o percurso começa por baixo dela.
 */

const AGORA = [
  "segurando a outra ponta de 412 fios",
  "lembrando a recepção de dar oi pra Carla",
  "percebendo quem sumiu desde terça",
  "avisando o personal que o treino do Rafael venceu",
  "contando quem voltou depois da mensagem",
  "achando que ninguém desiste de uma vez",
];

const INCLINACAO_MAQUETE = 0.78;
const PLANTA = Math.PI / 2;
const N_FACES = PAREDES[0].length + PAREDES[1].length;

export function Entrada() {
  const secao = useRef<HTMLElement>(null);
  const palco = useRef<HTMLDivElement>(null);
  const grupo = useRef<SVGGElement>(null);
  const faces = useRef<(SVGPathElement | null)[]>([]);
  const chao = useRef<SVGPathElement>(null);
  const linhas = useRef<(SVGPathElement | null)[]>([]);
  const etiquetas = useRef<(HTMLDivElement | null)[]>([]);
  const [maquete, setMaquete] = useState(true);
  const querMaquete = useRef(true);
  const [frase, setFrase] = useState(0);
  const acordarRef = useRef<() => void>(() => {});

  useEffect(() => { querMaquete.current = maquete; }, [maquete]);

  // a frase do rodapé muda sozinha
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setFrase((f) => (f + 1) % AGORA.length), 3600);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const raiz = document.documentElement;
    const parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = palco.current!, sec = secao.current!;
    let w = el.clientWidth, h = el.clientHeight;
    // estado da vista
    let erguida = 0; // 0 = planta, 1 = maquete
    let giro = -0.55;
    let velocidade = 0;
    let arrastando = false;
    let ultimoX = 0;
    let visivel = true;
    let quadro = 0;

    const pronta = () => raiz.getAttribute("data-abertura") !== "rodando" && raiz.getAttribute("data-abertura") !== "abrindo";

    function progressoDaRolagem() {
      const r = sec.getBoundingClientRect();
      const percurso = Math.max(1, r.height - window.innerHeight);
      return Math.max(0, Math.min(1, -r.top / percurso));
    }

    function desenhar() {
      const g = grupo.current;
      if (!g) return;
      const p = progressoDaRolagem();
      // a rolagem achata a maquete (de 35% a 75%) e apaga a entrada (de 78% a 95%)
      const achata = Math.max(0, Math.min(1, (p - 0.3) / 0.45));
      const e = erguida * (1 - achata);
      const v: Vista = {
        // a planta fica reta; o giro só aparece conforme as paredes sobem
        giro: giro * e,
        inclinacao: PLANTA + (INCLINACAO_MAQUETE - PLANTA) * e,
        altura: LAB.u * 1.05 * e,
      };
      // a maquete girada fica mais larga que a planta: no celular, encolhe conforme ergue
      const ajuste = enquadrar(w, h, w < 640 ? 0.94 - 0.24 * e : 0.8);
      // a maquete ocupa menos altura que a planta: sobe um pouco o centro
      const sobe = (1 - Math.sin(v.inclinacao)) * LAB.limites.altura * 0.12;
      g.setAttribute("transform", `translate(${w / 2},${h / 2 + 8}) scale(${ajuste.escala}) translate(${-ajuste.cx},${-ajuste.cy + sobe})`);

      // as faces, já ordenadas do fundo para a frente, vão ocupando os mesmos elementos
      const lista = facesDasParedes(PAREDES, v);
      for (let i = 0; i < N_FACES; i++) faces.current[i]?.setAttribute("d", lista[i]?.d ?? "");
      // o chão: o quadrado da muralha
      const b = LAB.raio(1) + LAB.u * 0.62;
      chao.current?.setAttribute("d", linhaNoChao([{ x: -b, y: -b }, { x: b, y: -b }, { x: b, y: b }, { x: -b, y: b }, { x: -b, y: -b }], v));

      // etiquetas presas por uma linha fina ao ponto de cada sala
      const pontos = [...LAB.salas.map((s) => s.ponto), LAB.centro];
      const telas = pontos.map((pt) => {
        const q = projetar(pt, v.altura * 0.02, v);
        return { x: w / 2 + (q.x - ajuste.cx) * ajuste.escala, y: h / 2 + 8 + (q.y - ajuste.cy + sobe) * ajuste.escala };
      });
      const estreito = w < 760;
      // em tela larga, as etiquetas vão para colunas laterais, sem se sobrepor
      const lados = telas.map((t, i) => ({ i, t, esq: t.x < w / 2 }));
      for (const col of [true, false]) {
        const grupoCol = lados.filter((l) => l.esq === col).sort((a, c) => a.t.y - c.t.y);
        let ultimoY = -Infinity;
        for (const l of grupoCol) {
          // as etiquetas ficam abaixo do título e acima do rodapé
          const y = Math.min(h - 110, Math.max(l.t.y, ultimoY + 62, h * 0.3));
          ultimoY = y;
          const et = etiquetas.current[l.i];
          const ln = linhas.current[l.i];
          if (!et || !ln) continue;
          if (estreito) {
            et.style.transform = `translate(${l.t.x}px, ${l.t.y}px) translate(-50%, 10px)`;
            et.dataset.lado = "centro";
            ln.setAttribute("d", "");
          } else {
            const xEt = col ? Math.min(w * 0.2, l.t.x - 80) : Math.max(w * 0.8, l.t.x + 80);
            et.style.transform = `translate(${xEt}px, ${y}px) translate(${col ? "-100%" : "0"}, -50%)`;
            et.dataset.lado = col ? "esquerda" : "direita";
            ln.setAttribute("d", `M${l.t.x},${l.t.y} L${xEt + (col ? 8 : -8)},${y}`);
          }
          et.style.opacity = String(Math.max(0, 1 - achata * 2.2));
          ln.style.opacity = String(Math.max(0, 0.6 - achata * 1.6));
        }
      }
      el.style.opacity = String(1 - Math.max(0, Math.min(1, (p - 0.78) / 0.17)));
    }

    function animar() {
      quadro = 0;
      if (!visivel) return;
      const alvoErguida = pronta() && querMaquete.current ? 1 : 0;
      let mexeu = false;
      if (Math.abs(alvoErguida - erguida) > 0.001) { erguida += (alvoErguida - erguida) * (parado ? 1 : 0.06); mexeu = true; } else erguida = alvoErguida;
      if (!arrastando && !parado) {
        // inércia do arrasto e um giro lento quando ninguém mexe
        velocidade *= 0.94;
        giro += velocidade + (erguida > 0.5 ? 0.0012 : 0);
        mexeu = true;
      }
      desenhar();
      if (mexeu || arrastando) quadro = requestAnimationFrame(animar);
    }
    const acordar = () => { if (!quadro) quadro = requestAnimationFrame(animar); };
    acordarRef.current = acordar;

    const aoApertar = (e: PointerEvent) => { arrastando = true; ultimoX = e.clientX; velocidade = 0; el.setPointerCapture(e.pointerId); acordar(); };
    const aoMover = (e: PointerEvent) => {
      if (!arrastando) return;
      const dx = e.clientX - ultimoX;
      ultimoX = e.clientX;
      giro += dx * 0.006;
      velocidade = dx * 0.006;
      acordar();
    };
    const aoSoltar = () => { arrastando = false; acordar(); };
    const aoRedimensionar = () => { w = el.clientWidth; h = el.clientHeight; desenhar(); };
    const obs = new IntersectionObserver(([i]) => { visivel = i.isIntersecting; if (visivel) acordar(); });
    obs.observe(sec);

    el.addEventListener("pointerdown", aoApertar);
    el.addEventListener("pointermove", aoMover);
    el.addEventListener("pointerup", aoSoltar);
    el.addEventListener("pointercancel", aoSoltar);
    window.addEventListener("scroll", desenhar, { passive: true });
    window.addEventListener("resize", aoRedimensionar);
    // quando a abertura termina, a planta se ergue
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

  // ao trocar entre planta e maquete, acorda a animação
  useEffect(() => { acordarRef.current(); }, [maquete]);

  const rotulos = [...LAB.salas.map((s) => ({ id: s.id, numeral: s.numeral, nome: s.nome, frase: s.frase })), { id: "centro", numeral: "◉", nome: "O centro", frase: "Ver a demonstração." }];

  return (
    <section ref={secao} data-secao="Α΄" data-nome="A entrada" className="relative h-[260vh]">
      <div ref={palco} className="sticky top-0 h-[100svh] w-full touch-pan-y select-none overflow-hidden bg-tinta text-linho" style={{ cursor: "grab" }}>
        {/* luz suave vinda de cima, como num estúdio */}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,#3a2a20_0%,#1b1612_62%)]" />

        <svg aria-hidden className="absolute inset-0 h-full w-full">
          <g ref={grupo}>
            <path ref={chao} fill="#221b16" stroke="var(--color-fio)" strokeOpacity="0.5" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            {Array.from({ length: N_FACES }, (_, i) => (
              <path
                key={i}
                ref={(e) => { faces.current[i] = e; }}
                fill="#201914"
                stroke="var(--color-linho)"
                strokeOpacity="0.62"
                strokeWidth="0.9"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
          {rotulos.map((r, i) => (
            <path key={r.id} ref={(e) => { linhas.current[i] = e; }} fill="none" stroke="var(--color-linho)" strokeOpacity="0.6" strokeWidth="0.8" />
          ))}
        </svg>

        {/* etiquetas das salas */}
        {rotulos.map((r, i) => (
          <div
            key={r.id}
            ref={(e) => { etiquetas.current[i] = e; }}
            className="etiqueta pointer-events-auto absolute left-0 top-0 max-w-[14rem]"
          >
            <a href={`#sala-${r.id}`} className="group block">
              <span className="flex items-baseline gap-2 text-[13px] font-medium uppercase tracking-[0.14em] text-linho group-hover:text-fio">
                <span className="titulo-suave text-base normal-case tracking-normal text-fio">{r.numeral}</span>
                <span className="etiqueta-nome">{r.nome}</span>
              </span>
              <span className="etiqueta-frase mt-0.5 block text-[13px] leading-snug text-linho/55">{r.frase}</span>
            </a>
          </div>
        ))}

        {/* textos fixos da entrada */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-4 px-5 pt-20 sm:px-10 sm:pt-24">
          <h1 className="titulo-suave max-w-[15ch] text-[clamp(2.1rem,4.6vw,4rem)] leading-[1] tracking-[-0.03em] text-linho">
            <span className="linha-titulo"><span>Ninguém desiste</span></span>
            <span className="linha-titulo"><span style={{ ["--atraso" as string]: "110ms" }}>de uma <em className="italic">vez</em><span className="text-fio" data-fio="0">.</span></span></span>
          </h1>
          <p className="surgir hidden text-right text-sm leading-relaxed text-linho/60 sm:block" style={{ ["--atraso" as string]: "300ms" }}>
            <span className="text-linho">Para academias</span><br />O sistema que faz o aluno ficar
          </p>
        </div>

        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-3 px-5 pb-5 sm:px-10 sm:pb-8">
          <p className="surgir order-3 w-full truncate text-xs text-linho/55 sm:order-1 sm:w-auto sm:max-w-[40%]" style={{ ["--atraso" as string]: "500ms" }}>
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-fio align-middle" />
            agora: <span key={frase} className="animar-entrada inline-block text-linho/80">{AGORA[frase]}</span>
          </p>
          <div role="group" aria-label="Vista do labirinto" className="surgir order-1 flex rounded-full border border-linho/15 p-1 text-xs sm:order-2" style={{ ["--atraso" as string]: "560ms" }}>
            {[["Planta", false], ["Maquete", true]].map(([rotulo, m]) => (
              <button
                key={String(rotulo)}
                type="button"
                aria-pressed={maquete === m}
                onClick={() => setMaquete(m as boolean)}
                className={`rounded-full px-3.5 py-1.5 transition-colors ${maquete === m ? "bg-linho text-tinta" : "text-linho/60 hover:text-linho"}`}
              >
                {rotulo as string}
              </button>
            ))}
          </div>
          <div className="surgir order-2 flex items-center gap-4 sm:order-3" style={{ ["--atraso" as string]: "620ms" }}>
            <a href="#percurso" className="hidden items-center gap-2 text-xs uppercase tracking-[0.2em] text-linho/60 hover:text-fio md:flex">Entrar no labirinto <ArrowDown size={14} /></a>
            <BotaoDemo className="inline-flex items-center gap-2 rounded-full border border-linho/30 px-5 py-2.5 text-sm text-linho transition-colors hover:border-fio hover:bg-fio">
              Ver demonstração <ArrowRight size={15} />
            </BotaoDemo>
          </div>
        </div>
        <span className="sr-only">{NOME}: o labirinto do site. Arraste para girar a maquete; role para entrar.</span>
      </div>
    </section>
  );
}
