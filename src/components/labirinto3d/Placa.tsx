"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { PASSO, type SalaPlanta } from "@/lib/planta";
import { ALTURA_MURO, mundo } from "./estado";

/**
 * Provisório da fase 1: uma placa simples na parede de leitura de cada sala, com o numeral e o nome.
 * Na fase 2 ela dá lugar ao texto pintado a tinta na parede ou à cortina animada.
 * O texto é desenhado num canvas (sem baixar fontes de fora).
 */
export function Placa({ sala, ativa }: { sala: SalaPlanta; ativa: boolean }) {
  const textura = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 288;
    const g = c.getContext("2d")!;
    g.fillStyle = "#f2f5fc";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#0c3aa8";
    g.font = "600 96px Georgia, serif";
    g.textAlign = "center";
    g.fillText(sala.numeral, c.width / 2, 130);
    g.fillStyle = "#06163d";
    g.font = "500 44px system-ui, sans-serif";
    g.fillText(sala.nome, c.width / 2, 210);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [sala]);
  useEffect(() => () => textura.dispose(), [textura]);

  const [lx, lz] = mundo(sala.leitura);
  const d = PASSO[sala.olhar];
  // na face do muro, virada para dentro da sala
  const pos: [number, number, number] = [lx + d.x * 0.49, ALTURA_MURO * 0.5, lz + d.y * 0.49];
  const rotY = Math.atan2(-d.x, -d.y);

  return (
    <mesh position={pos} rotation-y={rotY}>
      <planeGeometry args={[0.9, 0.5]} />
      <meshBasicMaterial map={textura} toneMapped={false} color={ativa ? "#ffffff" : "#c9d6f2"} />
    </mesh>
  );
}
