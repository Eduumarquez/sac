"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { PASSO, type SalaPlanta } from "@/lib/planta";
import { mundo, type Movimento } from "./estado";

/**
 * A câmera tem dois modos:
 * - terceira pessoa: atrás e acima do novelo, seguindo com suavidade;
 * - visão do personagem: desce à altura dos olhos, dentro da sala, e olha para a parede da informação.
 * A troca entre os dois é uma transição suave (amortecimento exponencial), nunca um corte.
 */

export type ModoCamera = { tipo: "acima" } | { tipo: "olhar"; sala: SalaPlanta };

const ALTURA_OLHO = 0.55;

export function Camera({ movimento, modo }: { movimento: React.MutableRefObject<Movimento>; modo: ModoCamera }) {
  const { camera, size } = useThree();
  const alvoPos = useRef(new THREE.Vector3());
  const alvoOlhar = useRef(new THREE.Vector3());
  const olhar = useRef(new THREE.Vector3(0, 0, 0));
  const iniciou = useRef(false);

  useFrame((_, dt) => {
    const m = movimento.current;
    const estreito = size.width < size.height; // celular em pé: câmera mais alta, para ver mais
    if (modo.tipo === "olhar") {
      const s = modo.sala;
      const [lx, lz] = mundo(s.leitura);
      const d = PASSO[s.olhar];
      // nos olhos do personagem, um pouco atrás do ponto de leitura, olhando o meio da parede
      alvoPos.current.set(lx - d.x * 0.6, ALTURA_OLHO, lz - d.y * 0.6);
      alvoOlhar.current.set(lx + d.x * 0.5, ALTURA_OLHO, lz + d.y * 0.5);
    } else {
      const alto = estreito ? 11 : 8.5;
      const atras = estreito ? 6 : 6.5;
      alvoPos.current.set(m.pos.x, alto, m.pos.z + atras);
      alvoOlhar.current.set(m.pos.x, 0, m.pos.z - 0.6);
    }
    if (!iniciou.current) {
      camera.position.copy(alvoPos.current);
      olhar.current.copy(alvoOlhar.current);
      iniciou.current = true;
    }
    // amortecimento: rápido o bastante para seguir, lento o bastante para não dar tranco
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * (modo.tipo === "olhar" ? 2.6 : 4.5));
    camera.position.lerp(alvoPos.current, k);
    olhar.current.lerp(alvoOlhar.current, k);
    camera.lookAt(olhar.current);
  });

  return null;
}
