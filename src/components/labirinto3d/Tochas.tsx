"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PASSO } from "@/lib/planta";
import { ALTURA_MURO, PLANTA, mundo, type Movimento } from "./estado";
import { texturaBrilho } from "./texturas";

/**
 * As tochas presas nos muros: um suporte de ferro, a chama que dança e o brilho em volta.
 * Por desempenho, só as 4 tochas mais próximas do personagem acendem uma luz de verdade;
 * as outras brilham sem iluminar o entorno (de longe, ninguém percebe a diferença).
 */

const LUZES = 4;

type TochaMundo = { x: number; z: number; fase: number; rotY: number };

export function Tochas({ movimento }: { movimento: React.MutableRefObject<Movimento> }) {
  const tochas = useMemo<TochaMundo[]>(() => PLANTA.tochas.map((t, i) => {
    const [bx, bz] = mundo(t.bloco);
    const d = PASSO[t.virada];
    // na face do muro voltada para o chão livre, um pouco para fora
    return { x: bx + d.x * 0.56, z: bz + d.y * 0.56, fase: i * 1.37, rotY: Math.atan2(d.x, d.y) };
  }), []);
  const chamas = useRef<(THREE.Sprite | null)[]>([]);
  const halos = useRef<(THREE.Sprite | null)[]>([]);
  const luzes = useRef<(THREE.PointLight | null)[]>([]);
  const brilho = useMemo(() => texturaBrilho("255,150,60"), []);
  const nucleo = useMemo(() => texturaBrilho("255,220,150"), []);
  const espera = useRef(0);

  useFrame((estado, dt) => {
    const t = estado.clock.elapsedTime;
    tochas.forEach((tc, i) => {
      const f = 1 + Math.sin(t * 11 + tc.fase) * 0.08 + Math.sin(t * 27 + tc.fase * 2) * 0.05;
      const ch = chamas.current[i];
      if (ch) ch.scale.set(0.2 * f, 0.34 * f, 1);
      const ha = halos.current[i];
      if (ha) ha.material.opacity = 0.32 + Math.sin(t * 7 + tc.fase) * 0.05;
    });
    // de tempos em tempos, as luzes de verdade vão para as tochas mais próximas
    espera.current -= dt;
    const m = movimento.current;
    const [px, pz] = mundo(m.pos);
    if (espera.current <= 0) {
      espera.current = 0.25;
      const perto = tochas.map((tc, i) => ({ i, d: (tc.x - px) ** 2 + (tc.z - pz) ** 2 })).sort((a, b) => a.d - b.d).slice(0, LUZES);
      perto.forEach(({ i }, k) => {
        const l = luzes.current[k];
        if (l) l.position.set(tochas[i].x, ALTURA_MURO * 0.78, tochas[i].z);
      });
    }
    luzes.current.forEach((l, k) => { if (l) l.intensity = 3.2 + Math.sin(t * 9 + k * 2.1) * 0.5 + Math.sin(t * 21 + k) * 0.3; });
  });

  return (
    <group>
      {tochas.map((tc, i) => (
        <group key={i} position={[tc.x, ALTURA_MURO * 0.62, tc.z]} rotation-y={tc.rotY}>
          {/* suporte */}
          <mesh position={[0, 0, -0.04]} rotation-x={0.35}>
            <cylinderGeometry args={[0.035, 0.025, 0.32, 8]} />
            <meshStandardMaterial color="#2b2018" metalness={0.6} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.16, 0.02]}>
            <cylinderGeometry args={[0.06, 0.04, 0.08, 10]} />
            <meshStandardMaterial color="#3a2a1e" metalness={0.5} roughness={0.6} />
          </mesh>
          {/* chama e halo */}
          <sprite ref={(e) => { chamas.current[i] = e; }} position={[0, 0.3, 0.02]} scale={[0.2, 0.34, 1]}>
            <spriteMaterial map={nucleo} color="#ffd29a" blending={THREE.AdditiveBlending} depthWrite={false} transparent toneMapped={false} />
          </sprite>
          <sprite ref={(e) => { halos.current[i] = e; }} position={[0, 0.3, 0.05]} scale={[1.2, 1.2, 1]}>
            <spriteMaterial map={brilho} color="#ff8a33" blending={THREE.AdditiveBlending} depthWrite={false} transparent opacity={0.32} toneMapped={false} />
          </sprite>
        </group>
      ))}
      {Array.from({ length: LUZES }, (_, k) => (
        <pointLight key={k} ref={(e) => { luzes.current[k] = e; }} color="#ff7a26" intensity={3.2} distance={6.5} decay={1.7} />
      ))}
    </group>
  );
}
