import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import type { Sala as TipoSala } from "@/lib/labirinto";
import { alturaDoCorredor } from "./geometria";

/*
 * Os trechos da página. O motor (Mundo) lê data-trecho, data-de e data-ate de cada um.
 */

/** Onde a câmera sai da visão do labirinto inteiro e desce até a entrada. */
export function Descida() {
  return <div id="percurso" data-trecho="descida" aria-hidden className="h-[90vh]" />;
}

/** Um corredor: espaço vazio na página; ao rolar por ele, o fio avança de `de` até `ate`. */
export function Corredor({ de, ate }: { de: number; ate: number }) {
  return <div data-trecho="corredor" data-de={de} data-ate={ate} aria-hidden style={{ height: `${alturaDoCorredor(de, ate)}vh` }} />;
}

/** Uma sala: a câmera estaciona no medalhão e o conteúdo passa por cima, num cartão. */
export function Sala({ sala, titulo, children, proxima, escuro }: { sala: TipoSala; titulo: ReactNode; children: ReactNode; proxima: { href: string; rotulo: string }; escuro?: boolean }) {
  return (
    <section
      id={`sala-${sala.id}`}
      data-trecho="sala"
      data-de={sala.comprimento}
      data-ate={sala.comprimento}
      data-secao={sala.numeral}
      data-nome={sala.nome}
      className="relative z-10 scroll-mt-0 px-3 pb-[24vh] pt-[42vh] sm:px-6 lg:pt-[34vh]"
    >
      <div className={`cartao-sala relative rounded-[30px] p-6 shadow-[0_40px_80px_-30px_rgba(0,0,0,.65)] sm:p-10 lg:ml-auto lg:mr-[3vw] lg:w-[min(60vw,880px)] ${escuro ? "border border-linho/10 bg-tinta text-linho" : "bg-linho text-tinta"}`}>
        <div className="revelar">
          <p className={`flex items-baseline gap-3 text-xs uppercase tracking-[0.22em] ${escuro ? "text-linho/50" : "text-tinta-3"}`}>
            <span className="titulo-suave text-base normal-case tracking-normal text-fio">{sala.numeral}</span>
            {sala.nome} <span className="normal-case tracking-normal opacity-60">· {sala.volta}ª volta</span>
          </p>
          <h2 className={`titulo-suave mt-4 max-w-[22ch] text-[2rem] leading-[1.05] sm:text-5xl ${escuro ? "text-linho" : "text-tinta"}`}>{titulo}</h2>
        </div>
        <div className="mt-10">{children}</div>
        <a
          href={proxima.href}
          className={`mt-12 flex items-center justify-between gap-4 border-t pt-5 text-sm transition-colors ${escuro ? "border-linho/10 text-linho/70 hover:text-fio" : "border-linho-3 text-tinta-3 hover:text-fio"}`}
        >
          <span className="uppercase tracking-[0.2em]">Próxima sala</span>
          <span className="flex items-center gap-2"><span className="titulo-suave text-lg normal-case">{proxima.rotulo}</span> <ArrowRight size={16} /></span>
        </a>
      </div>
    </section>
  );
}
