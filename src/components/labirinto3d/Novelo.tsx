"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Bloco } from "@/lib/planta";
import { mundo, type Movimento } from "./estado";

/**
 * O novelo: o personagem do visitante. Anda de bloco em bloco pela fila de destinos,
 * acelerando e freando de leve, e rola de verdade na direção em que anda.
 * Na visão do personagem ele fica escondido, porque a câmera passa a ser os olhos dele.
 */

const RAIO = 0.22;
const VELOCIDADE = 4.2; // blocos por segundo

export function Novelo({ movimento, aoChegar, oculto }: { movimento: React.MutableRefObject<Movimento>; aoChegar: (b: Bloco) => void; oculto: boolean }) {
  const corpo = useRef<THREE.Mesh>(null);
  const vel = useRef(0);

  useFrame((_, dt) => {
    const m = movimento.current;
    const malha = corpo.current;
    if (!malha) return;
    const passo = Math.min(dt, 0.05);
    const prox = m.fila[0];
    if (prox) {
      const [tx, tz] = mundo(prox);
      const dx = tx - m.pos.x, dz = tz - m.pos.z;
      const dist = Math.hypot(dx, dz);
      // acelera até a velocidade de cruzeiro; freia só na última casa da fila
      const alvoVel = m.fila.length === 1 ? Math.min(VELOCIDADE, dist * 9 + 0.6) : VELOCIDADE;
      vel.current += (alvoVel - vel.current) * Math.min(1, passo * 10);
      const anda = Math.min(dist, vel.current * passo);
      if (dist > 1e-4) {
        m.pos.x += (dx / dist) * anda;
        m.pos.z += (dz / dist) * anda;
        // rola: gira em torno do eixo perpendicular ao movimento
        const eixo = new THREE.Vector3(dz, 0, -dx).normalize();
        malha.rotateOnWorldAxis(eixo, anda / RAIO);
      }
      if (dist - anda < 1e-3) {
        m.pos.x = tx; m.pos.z = tz;
        m.bloco = prox;
        m.fila.shift();
        aoChegar(prox);
      }
    } else {
      vel.current = 0;
    }
    malha.position.set(m.pos.x, RAIO, m.pos.z);
    // na visão do personagem, a câmera é os olhos dele: o novelo some
    malha.visible = !oculto;
  });

  return (
    <mesh ref={corpo} position={[movimento.current.pos.x, RAIO, movimento.current.pos.z]}>
      <sphereGeometry args={[RAIO, 32, 24]} />
      <meshStandardMaterial color="#f2b544" emissive="#7a4d05" emissiveIntensity={0.35} roughness={0.55} />
    </mesh>
  );
}
