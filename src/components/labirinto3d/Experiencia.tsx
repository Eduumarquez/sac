"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { caminho, livre, type Bloco, type SalaPlanta } from "@/lib/planta";
import { Percurso, suavizarCaminho } from "@/lib/movimento";
import { entrar } from "@/lib/sessao";
import { Cena } from "./Cena";
import type { ModoCamera } from "./Camera";
import { MiniMapa } from "./MiniMapa";
import { SemTresD } from "./SemTresD";
import { useTeclado } from "./Controles";
import { CursorBrasa, type CursorControle, type MarcaControle } from "./Cursor";
import { PLANTA, blocoDe, criarMovimento, mundo, noCentro, salaDaLeitura } from "./estado";

/**
 * A experiência da página inicial (computador): o visitante é um novelo dourado com uma tocha,
 * perdido num labirinto enorme de pedra. Clicar no chão leva o novelo até lá, numa ida suave;
 * setas e WASD andam de forma contínua. Brasas no chão sugerem o caminho até a próxima câmara.
 * Ao entrar numa câmara pela primeira vez, ele para e a câmera desce aos olhos dele, para a parede.
 * No centro está a demonstração.
 */

const temWebGL = () => {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
};

/** Se o clique caiu num muro, usa o chão mais próximo em volta. */
function chaoMaisProximo(b: Bloco): Bloco | null {
  if (livre(PLANTA, b)) return b;
  for (let r = 1; r <= 2; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const v = { x: b.x + dx, y: b.y + dy };
    if (livre(PLANTA, v)) return v;
  }
  return null;
}

const camaraDe = (b: Bloco) => PLANTA.salas.find((s) => Math.abs(s.meio.x - b.x) <= 2 && Math.abs(s.meio.y - b.y) <= 2);

type Ambiente = "carregando" | "tresD" | "simples" | "celular";

export default function Experiencia() {
  const router = useRouter();
  const movimento = useRef(criarMovimento());
  const rastro = useRef<{ x: number; z: number }[]>([{ x: mundo(movimento.current.pos)[0], z: mundo(movimento.current.pos)[1] }]);
  const marca = useRef<MarcaControle>(null);
  const cursor = useRef<CursorControle>(null);
  const [modo, setModo] = useState<ModoCamera>({ tipo: "acima" });
  const [abertura, setAbertura] = useState(true);
  const [chegou, setChegou] = useState(false);
  const [ambiente, setAmbiente] = useState<Ambiente>("carregando");
  const [andou, setAndou] = useState(false);
  const [lidas, setLidas] = useState<string[]>([]);
  const lidasRef = useRef(new Set<string>());

  useEffect(() => {
    const parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const toque = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 900;
    setAmbiente(!temWebGL() || parado ? "simples" : toque ? "celular" : "tresD");
  }, []);

  const demonstrar = useCallback(() => {
    entrar({ papel: "demo", nome: "Demonstração" });
    router.push("/painel/");
  }, [router]);

  const sairDaLeitura = useCallback(() => setModo((m) => (m.tipo === "olhar" ? { tipo: "acima" } : m)), []);
  const aoAndar = useCallback(() => { setAndou(true); sairDaLeitura(); }, [sairDaLeitura]);

  /** Faz o novelo ir suavemente até um bloco, conservando a velocidade que ele já tinha. */
  const deslizarAte = useCallback((destino: Bloco, paraLer: SalaPlanta | null) => {
    const m = movimento.current;
    const rota = caminho(PLANTA, m.bloco, destino);
    if (!rota.length) return false;
    const pontos = [m.pos, ...rota.slice(1)];
    m.percurso = new Percurso(suavizarCaminho(pontos.length > 1 ? pontos : [m.pos, destino]));
    m.s = 0;
    m.v = Math.hypot(m.vel.x, m.vel.y);
    m.paraLer = paraLer;
    return true;
  }, []);

  const irPara = useCallback((alvo: Bloco) => {
    const camara = camaraDe(alvo);
    const destino = camara ? camara.leitura : chaoMaisProximo(alvo);
    if (!destino) return;
    // pediu para ir a uma câmara: mostra a parede de novo
    if (camara) lidasRef.current.delete(camara.id);
    if (!deslizarAte(destino, camara && !lidasRef.current.has(camara.id) ? camara : null)) return;
    const [x, z] = mundo(destino);
    marca.current?.marcar(x, z);
    cursor.current?.pulsar();
    aoAndar();
  }, [aoAndar, deslizarAte]);

  const aoMudarDeBloco = useCallback((b: Bloco) => {
    if (noCentro(b)) setChegou(true);
    const sala = salaDaLeitura(b) ?? null;
    const m = movimento.current;
    // primeira vez numa câmara: termina o passo com calma no ponto de leitura e olha a parede
    if (sala && !lidasRef.current.has(sala.id) && m.paraLer?.id !== sala.id) deslizarAte(sala.leitura, sala);
  }, [deslizarAte]);

  const aoTerminarPercurso = useCallback(() => {
    const m = movimento.current;
    const sala = m.paraLer;
    m.paraLer = null;
    if (!sala) return;
    lidasRef.current.add(sala.id);
    setLidas([...lidasRef.current]);
    setModo({ tipo: "olhar", sala });
  }, []);

  const destinoGuia = useMemo<Bloco | null>(() => {
    const proxima = PLANTA.salas.find((s) => !lidas.includes(s.id));
    return proxima ? proxima.leitura : PLANTA.centro;
  }, [lidas]);

  useTeclado({ movimento, aoAndar, aoSairDaLeitura: sairDaLeitura, ativo: ambiente === "tresD" && !abertura });

  if (ambiente === "carregando") return <div className="fixed inset-0 bg-[#0a0604]" />;
  if (ambiente !== "tresD") {
    return <SemTresD aoDemonstrar={demonstrar} aviso={ambiente === "celular" ? "A experiência completa, um passeio pelo labirinto, é no computador." : undefined} />;
  }

  const salaAberta = modo.tipo === "olhar" ? modo.sala : null;

  return (
    <div
      className="fixed inset-0 select-none overflow-hidden bg-[#0a0604] text-[#f4e6d4]"
      style={{ cursor: "none" }}
      onPointerMove={(e) => {
        cursor.current?.mover(e.clientX, e.clientY);
        // sobre os botões e o mapa, volta a seta normal
        const sobreInterface = !!(e.target as HTMLElement).closest("header a, header button, canvas[role=img], .painel");
        cursor.current?.mostrar(!sobreInterface);
      }}
      onPointerLeave={() => cursor.current?.mostrar(false)}
      onClick={() => { if (abertura) setAbertura(false); }}
    >
      <div className="absolute inset-0">
        <Cena
          ref={marca}
          movimento={movimento}
          rastro={rastro}
          modo={modo}
          abertura={abertura}
          destinoGuia={destinoGuia}
          sombras
          aoTerminarAbertura={() => setAbertura(false)}
          aoApontar={(x, z) => {
            const b = blocoDe(x, z);
            const pode = !abertura && (livre(PLANTA, b) || !!camaraDe(b));
            marca.current?.apontar(x, z, pode);
            cursor.current?.podeIr(pode);
          }}
          aoSair={() => { marca.current?.sumir(); cursor.current?.podeIr(false); }}
          aoTocar={(x, z) => { if (!abertura) irPara(blocoDe(x, z)); }}
          aoMudarDeBloco={aoMudarDeBloco}
          aoTerminarPercurso={aoTerminarPercurso}
        />
      </div>

      {/* cabeçalho mínimo; o símbolo definitivo vem na próxima entrega */}
      <header className={`pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-5 transition-opacity duration-1000 ${abertura ? "opacity-0" : "opacity-100"}`}>
        <div className="pointer-events-auto flex items-center gap-3">
          <span aria-label="Início" className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#b0805a]/30 bg-[#120a06]/70">
            <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden>
              <path d="M16 28.5H3.5V3.5H28.5V28.5H22.5V9.5H9.5V22.5H16V16" fill="none" stroke="#e9cfae" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="16" cy="16" r="2.6" fill="#f2b544" />
            </svg>
          </span>
          <Link href="/entrar/" className="rounded-full px-3 py-2 text-sm text-[#e9cfae]/70 hover:text-[#f4e6d4]">Entrar</Link>
          <button type="button" onClick={demonstrar} className="rounded-full border border-[#f2b544]/50 px-4 py-2 text-sm text-[#f4e6d4] transition-colors hover:bg-[#f2b544] hover:text-[#1a0f08]">Ver demonstração</button>
        </div>
        <div className="pointer-events-auto">
          <MiniMapa rastro={rastro} movimento={movimento} aoTocar={irPara} />
        </div>
      </header>

      {/* dica de como andar, até a primeira caminhada */}
      {!andou && !abertura && (
        <p className="painel pointer-events-none absolute inset-x-0 bottom-8 mx-auto w-fit text-center text-sm tracking-wide text-[#e9cfae]/80 [text-shadow:0_0_12px_rgba(0,0,0,.9)]">
          Clique no chão para andar · ou use as setas · siga as brasas
        </p>
      )}
      {abertura && (
        <p className="pointer-events-none absolute inset-x-0 bottom-8 mx-auto w-fit text-xs uppercase tracking-[0.3em] text-[#e9cfae]/50">clique para pular</p>
      )}

      {/* visão do personagem: o nome da câmara e como seguir */}
      {salaAberta && (
        <div className="painel absolute inset-x-0 bottom-8 mx-auto flex w-fit items-center gap-4 rounded-full border border-[#b0805a]/30 bg-[#120a06]/80 py-2 pl-5 pr-2">
          <span className="text-sm text-[#e9cfae]"><span className="mr-2 text-[#f2b544]">{salaAberta.numeral}</span>{salaAberta.nome}</span>
          <button type="button" onClick={sairDaLeitura} className="rounded-full bg-[#e9cfae] px-4 py-1.5 text-sm font-medium text-[#1a0f08] hover:bg-[#f2b544]">Continuar</button>
        </div>
      )}

      {/* no centro: a demonstração */}
      {chegou && !salaAberta && (
        <div className="painel absolute inset-x-0 bottom-8 mx-auto w-[min(92vw,420px)] rounded-2xl border border-[#b0805a]/30 bg-[#120a06]/85 p-6 text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-[#e9cfae]/60">Você chegou ao centro</p>
          <p className="mt-2 text-2xl font-semibold text-[#f4e6d4]">Veja com os seus olhos.</p>
          <button type="button" onClick={demonstrar} className="mt-4 rounded-full bg-[#f2b544] px-6 py-3 font-medium text-[#1a0f08]">Ver demonstração</button>
        </div>
      )}

      <CursorBrasa ref={cursor} />

      {/* para leitores de tela: o conteúdo sem depender do 3D */}
      <div className="sr-only">
        <SemTresD aoDemonstrar={demonstrar} />
        <p aria-live="polite">{salaAberta ? `${salaAberta.numeral} ${salaAberta.nome}` : ""}</p>
      </div>
    </div>
  );
}
