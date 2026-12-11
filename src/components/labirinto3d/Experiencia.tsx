"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { caminho, livre, vizinhos, type Bloco, type SalaPlanta } from "@/lib/planta";
import { entrar } from "@/lib/sessao";
import { Cena } from "./Cena";
import type { ModoCamera } from "./Camera";
import { MiniMapa } from "./MiniMapa";
import { SemTresD } from "./SemTresD";
import { useTeclado } from "./Controles";
import { PLANTA, criarMovimento, noCentro, salaDaLeitura } from "./estado";

/**
 * A experiência da página inicial: o visitante é um novelo dourado andando por um labirinto 3D.
 * Clicar ou tocar no chão leva o novelo até lá; setas e WASD andam um bloco.
 * Ao entrar numa sala pela primeira vez, ele para e a câmera desce para a visão do personagem,
 * olhando a parede com a informação. No centro está a demonstração.
 */

const temWebGL = () => {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
};

/** Se o toque caiu num muro, usa o chão mais próximo em volta. */
function chaoMaisProximo(b: Bloco): Bloco | null {
  if (livre(PLANTA, b)) return b;
  for (let r = 1; r <= 2; r++) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const v = { x: b.x + dx, y: b.y + dy };
      if (livre(PLANTA, v)) return v;
    }
  }
  return null;
}

export default function Experiencia() {
  const router = useRouter();
  const movimento = useRef(criarMovimento());
  const [trilha, setTrilha] = useState<Bloco[]>([{ ...PLANTA.entrada }]);
  const [modo, setModo] = useState<ModoCamera>({ tipo: "acima" });
  const [chegou, setChegou] = useState(false);
  const [tresD, setTresD] = useState<boolean | null>(null);
  const [andou, setAndou] = useState(false);
  const lidas = useRef(new Set<string>());

  useEffect(() => {
    const parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTresD(temWebGL() && !parado);
  }, []);

  const demonstrar = useCallback(() => {
    entrar({ papel: "demo", nome: "Demonstração" });
    router.push("/painel/");
  }, [router]);

  const sairDaLeitura = useCallback(() => setModo((m) => (m.tipo === "olhar" ? { tipo: "acima" } : m)), []);
  const aoAndar = useCallback(() => { setAndou(true); sairDaLeitura(); }, [sairDaLeitura]);

  const irPara = useCallback((alvo: Bloco) => {
    // tocar no meio de uma sala leva ao ponto de leitura dela
    const sala = PLANTA.salas.find((s) => Math.abs(s.meio.x - alvo.x) <= 1 && Math.abs(s.meio.y - alvo.y) <= 1);
    const destino = sala ? sala.leitura : chaoMaisProximo(alvo);
    if (!destino) return;
    const m = movimento.current;
    // se está andando, termina o passo atual antes de mudar de rumo
    const de = m.fila[0] ?? m.bloco;
    const rota = caminho(PLANTA, de, destino);
    if (!rota.length) return;
    m.fila = m.fila[0] ? [m.fila[0], ...rota.slice(1)] : rota.slice(1);
    if (sala) lidas.current.delete(sala.id); // pediu para ir à sala: mostra a parede de novo
    aoAndar();
  }, [aoAndar]);

  const aoChegar = useCallback((b: Bloco) => {
    setTrilha((t) => [...t, b]);
    if (noCentro(b)) setChegou(true);
    const sala: SalaPlanta | undefined = salaDaLeitura(b);
    // primeira vez numa sala: para e olha a parede
    if (sala && !lidas.current.has(sala.id)) {
      lidas.current.add(sala.id);
      movimento.current.fila = [];
      setModo({ tipo: "olhar", sala });
    }
  }, []);

  useTeclado({ movimento, aoAndar, aoSairDaLeitura: sairDaLeitura, ativo: !!tresD });

  if (tresD === null) return <div className="fixed inset-0 bg-[#061b52]" />;
  if (!tresD) return <SemTresD aoDemonstrar={demonstrar} aoVerTresD={temWebGL() ? () => setTresD(true) : undefined} />;

  const salaAberta = modo.tipo === "olhar" ? modo.sala : null;
  const passagens = vizinhos(PLANTA, movimento.current.bloco).length;

  return (
    <div className="fixed inset-0 select-none overflow-hidden bg-[#061b52] text-[#f2f5fc]">
      <div className="absolute inset-0">
        <Cena movimento={movimento} trilha={trilha} modo={modo} aoTocar={irPara} aoChegar={aoChegar} sala={salaAberta} />
      </div>

      {/* cabeçalho mínimo; o símbolo definitivo vem na fase 2 */}
      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="pointer-events-auto flex items-center gap-3">
          <span aria-label="Início" className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-[#04102e]/60 backdrop-blur">
            <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden>
              <path d="M16 28.5H3.5V3.5H28.5V28.5H22.5V9.5H9.5V22.5H16V16" fill="none" stroke="#f2f5fc" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="16" cy="16" r="2.6" fill="#f2b544" />
            </svg>
          </span>
          <Link href="/entrar/" className="hidden rounded-full px-3 py-2 text-sm text-white/75 hover:text-white sm:inline-flex">Entrar</Link>
          <button type="button" onClick={demonstrar} className="rounded-full bg-[#f2f5fc] px-4 py-2 text-sm font-medium text-[#06163d] hover:bg-[#f2b544]">Ver demonstração</button>
        </div>
        <div className="pointer-events-auto">
          <MiniMapa trilha={trilha} movimento={movimento} aoTocar={irPara} />
        </div>
      </header>

      {/* dica de como andar, até a primeira caminhada */}
      {!andou && (
        <p className="pointer-events-none absolute inset-x-0 bottom-6 mx-auto w-fit rounded-full bg-[#04102e]/70 px-4 py-2 text-center text-sm text-white/85 backdrop-blur">
          Toque no chão para andar <span className="hidden sm:inline">· ou use as setas</span>
        </p>
      )}

      {/* visão do personagem: o que está na parede e como seguir */}
      {salaAberta && (
        <div className="absolute inset-x-0 bottom-6 mx-auto flex w-fit items-center gap-3 rounded-full bg-[#04102e]/80 py-2 pl-5 pr-2 backdrop-blur">
          <span className="text-sm"><span className="mr-2 text-[#f2b544]">{salaAberta.numeral}</span>{salaAberta.nome}</span>
          <button type="button" onClick={sairDaLeitura} className="rounded-full bg-[#f2f5fc] px-4 py-1.5 text-sm font-medium text-[#06163d]">Continuar</button>
        </div>
      )}

      {/* no centro: a demonstração */}
      {chegou && !salaAberta && (
        <div className="absolute inset-x-0 bottom-6 mx-auto w-[min(92vw,420px)] rounded-3xl bg-[#04102e]/85 p-6 text-center backdrop-blur">
          <p className="text-xs uppercase tracking-[0.25em] text-white/60">Você chegou ao centro</p>
          <p className="mt-2 text-2xl font-semibold">Veja com os seus olhos.</p>
          <button type="button" onClick={demonstrar} className="mt-4 rounded-full bg-[#f2b544] px-6 py-3 font-medium text-[#06163d]">Ver demonstração</button>
        </div>
      )}

      {/* para leitores de tela: o conteúdo sem depender do 3D */}
      <div className="sr-only">
        <SemTresD aoDemonstrar={demonstrar} />
        <p aria-live="polite">{salaAberta ? `${salaAberta.numeral} ${salaAberta.nome}` : `${passagens} passagens a partir daqui`}</p>
      </div>
    </div>
  );
}
