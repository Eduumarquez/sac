"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Bloco } from "@/lib/planta";
import { moverComColisao, proximaVelocidade, velocidadeTeclado } from "@/lib/movimento";
import { PLANTA, mundo, type Movimento } from "./estado";
import { texturaNovelo } from "./texturas";

/**
 * O novelo: o personagem do visitante. É ele quem leva a tocha (a luz laranja que cintila).
 *
 * Por clique, percorre a curva suave com o perfil de velocidade (acelera, cruza, freia).
 * Pelo teclado, anda de forma contínua, com aceleração, atrito e colisão que desliza nos muros.
 * Rola de verdade conforme anda e inclina de leve nas curvas.
 * Na visão do personagem ele some, porque a câmera passa a ser os olhos dele.
 */

const RAIO = 0.24;

export function Novelo({ movimento, aoMudarDeBloco, aoTerminarPercurso, aoAndarRastro, oculto, sombras }: {
  movimento: React.MutableRefObject<Movimento>;
  aoMudarDeBloco: (b: Bloco) => void;
  aoTerminarPercurso: () => void;
  aoAndarRastro: (x: number, z: number) => void;
  oculto: boolean;
  sombras: boolean;
}) {
  const corpo = useRef<THREE.Mesh>(null);
  const grupo = useRef<THREE.Group>(null);
  const tocha = useRef<THREE.PointLight>(null);
  const andado = useRef(0);
  const mapa = useMemo(() => texturaNovelo(), []);

  useFrame((estado, dt) => {
    const m = movimento.current;
    const passo = Math.min(dt, 1 / 30);
    const antes = { ...m.pos };
    // enquanto ele termina o passo até uma câmara para ler, o teclado espera
    const temTecla = (m.teclas.x !== 0 || m.teclas.y !== 0) && !m.paraLer;

    if (temTecla) {
      // teclado manda: cancela a ida por clique e anda com peso
      if (m.percurso) { m.percurso = null; m.paraLer = null; }
      m.vel = velocidadeTeclado(m.vel, m.teclas, passo);
      m.pos = moverComColisao(PLANTA, m.pos, { x: m.vel.x * passo, y: m.vel.y * passo });
    } else if (m.percurso) {
      const restante = m.percurso.comprimento - m.s;
      m.v = proximaVelocidade(m.v, restante, passo);
      m.s = Math.min(m.percurso.comprimento, m.s + m.v * passo);
      const { p, dx, dy } = m.percurso.em(m.s);
      m.pos = p;
      m.vel = { x: dx * m.v, y: dy * m.v };
      if (m.percurso.comprimento - m.s < 1e-3) {
        m.percurso = null; m.v = 0; m.vel = { x: 0, y: 0 };
        aoTerminarPercurso();
      }
    } else if (Math.hypot(m.vel.x, m.vel.y) > 1e-3) {
      // soltou as teclas: desliza até parar
      m.vel = velocidadeTeclado(m.vel, { x: 0, y: 0 }, passo);
      m.pos = moverComColisao(PLANTA, m.pos, { x: m.vel.x * passo, y: m.vel.y * passo });
    }

    // mudou de bloco?
    const b = { x: Math.round(m.pos.x), y: Math.round(m.pos.y) };
    if (b.x !== m.bloco.x || b.y !== m.bloco.y) { m.bloco = b; aoMudarDeBloco(b); }

    const [x, z] = mundo(m.pos);
    const dist = Math.hypot(m.pos.x - antes.x, m.pos.y - antes.y);
    if (grupo.current) grupo.current.position.set(x, 0, z);
    const malha = corpo.current;
    if (malha && dist > 1e-5) {
      // rola em torno do eixo perpendicular ao movimento
      const eixo = new THREE.Vector3(m.pos.y - antes.y, 0, -(m.pos.x - antes.x)).normalize();
      malha.rotateOnWorldAxis(eixo, dist / RAIO);
    }
    if (malha) malha.visible = !oculto;
    andado.current += dist;
    if (andado.current > 0.2) { andado.current = 0; aoAndarRastro(x, z); }

    // a tocha cintila: soma de senoides lentas, sem sorteio a cada quadro
    if (tocha.current) {
      const t = estado.clock.elapsedTime;
      tocha.current.intensity = 9 + Math.sin(t * 9.1) * 0.9 + Math.sin(t * 23.7) * 0.6 + Math.sin(t * 3.3) * 1.1;
    }
  });

  const [x0, z0] = mundo(movimento.current.pos);
  return (
    <group ref={grupo} position={[x0, 0, z0]}>
      <mesh ref={corpo} position-y={RAIO} castShadow={false}>
        <sphereGeometry args={[RAIO, 32, 24]} />
        <meshStandardMaterial map={mapa} color="#ffd98a" emissive="#c27a12" emissiveIntensity={0.55} roughness={0.75} />
      </mesh>
      {/* a tocha do personagem: a principal fonte de luz do labirinto */}
      <pointLight
        ref={tocha}
        position={[0, 1.05, 0]}
        color="#ff8a33"
        intensity={9}
        distance={8.5}
        decay={1.6}
        castShadow={sombras}
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-bias={-0.004}
        shadow-radius={4}
      />
    </group>
  );
}
