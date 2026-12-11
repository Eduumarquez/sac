"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { PASSO, type SalaPlanta } from "@/lib/planta";
import { mundo, type Movimento } from "./estado";

/**
 * A câmera, sempre no mesmo ângulo (inclinada, olhando de cima), com peso:
 * - segue o novelo com amortecimento crítico (sem tranco nem balanço), olhando um pouco à frente;
 * - afasta de leve quando ele anda rápido e aproxima quando ele para;
 * - ao entrar numa câmara, faz uma ida suave (≈ 1,4 s, acelera e desacelera) até os olhos do
 *   personagem, olhando a parede da informação, e volta do mesmo jeito;
 * - na abertura, começa bem alta, mostrando o labirinto inteiro no escuro, e desce até a entrada.
 */

export type ModoCamera = { tipo: "acima" } | { tipo: "olhar"; sala: SalaPlanta };

const ALTURA_OLHO = 0.62;
const DURACAO_IDA = 1.4;
const DURACAO_ABERTURA = 3.6;

/** Amortecimento crítico (SmoothDamp): chega ao alvo sem passar dele. */
function amortecer(atual: THREE.Vector3, alvo: THREE.Vector3, vel: THREE.Vector3, tempo: number, dt: number) {
  const w = 2 / tempo, x = w * dt;
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const delta = atual.clone().sub(alvo);
  const temp = vel.clone().addScaledVector(delta, w).multiplyScalar(dt);
  vel.sub(temp.clone().multiplyScalar(w)).multiplyScalar(e);
  atual.copy(alvo.clone().add(delta.add(temp).multiplyScalar(e)));
}
const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function Camera({ movimento, modo, abertura, aoTerminarAbertura }: {
  movimento: React.MutableRefObject<Movimento>;
  modo: ModoCamera;
  abertura: boolean;
  aoTerminarAbertura: () => void;
}) {
  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const segue = useRef({ pos: new THREE.Vector3(), olhar: new THREE.Vector3(), velPos: new THREE.Vector3(), velOlhar: new THREE.Vector3(), iniciou: false });
  const ida = useRef({ t: 0, modoAnterior: "acima" as string, deP: new THREE.Vector3(), deO: new THREE.Vector3() });
  const atual = useRef({ pos: new THREE.Vector3(0, 60, 40), olhar: new THREE.Vector3(0, 0, 0) });
  const relogioAbertura = useRef(0);
  const zoom = useRef(1);

  useFrame((_, dtBruto) => {
    const dt = Math.min(dtBruto, 1 / 20);
    const m = movimento.current;
    const [x, z] = mundo(m.pos);
    const velocidade = Math.hypot(m.vel.x, m.vel.y);

    // 1. alvo de quem segue de cima
    zoom.current += ((1 + Math.min(velocidade, 4) * 0.06) - zoom.current) * Math.min(1, dt * 1.5);
    const alvoPos = new THREE.Vector3(x + m.vel.x * 0.35, 9.5 * zoom.current, z + 5.2 * zoom.current + m.vel.y * 0.35);
    const alvoOlhar = new THREE.Vector3(x + m.vel.x * 0.45, 0, z - 0.4 + m.vel.y * 0.45);
    const s = segue.current;
    if (!s.iniciou) { s.pos.copy(alvoPos); s.olhar.copy(alvoOlhar); s.iniciou = true; }
    amortecer(s.pos, alvoPos, s.velPos, 0.45, dt);
    amortecer(s.olhar, alvoOlhar, s.velOlhar, 0.35, dt);

    let pos = s.pos.clone(), olhar = s.olhar.clone(), fov = 48;

    // 2. abertura: de bem alto até a posição de seguir
    if (abertura) {
      relogioAbertura.current += dt;
      const t = suave(Math.min(1, relogioAbertura.current / DURACAO_ABERTURA));
      const altoP = new THREE.Vector3(0, 62, 38), altoO = new THREE.Vector3(0, 0, -2);
      pos = altoP.lerp(s.pos, t);
      olhar = altoO.lerp(s.olhar, t);
      fov = 52 - 4 * t;
      if (scene.fog instanceof THREE.FogExp2) scene.fog.density = 0.006 + (0.055 - 0.006) * t;
      if (relogioAbertura.current >= DURACAO_ABERTURA) aoTerminarAbertura();
    }

    // 3. ida e volta da visão do personagem
    const i = ida.current;
    if (modo.tipo !== i.modoAnterior) {
      i.modoAnterior = modo.tipo;
      i.t = 0;
      i.deP.copy(atual.current.pos);
      i.deO.copy(atual.current.olhar);
    }
    i.t = Math.min(1, i.t + dt / DURACAO_IDA);
    const k = suave(i.t);
    if (modo.tipo === "olhar") {
      const sala = modo.sala;
      const [lx, lz] = mundo(sala.leitura);
      const d = PASSO[sala.olhar];
      const olhoP = new THREE.Vector3(lx - d.x * 0.9, ALTURA_OLHO, lz - d.y * 0.9);
      const olhoO = new THREE.Vector3(lx + d.x * 0.55, ALTURA_MURO_OLHAR, lz + d.y * 0.55);
      pos = i.deP.clone().lerp(olhoP, k);
      olhar = i.deO.clone().lerp(olhoO, k);
      fov = 48 + 10 * k;
    } else if (i.t < 1) {
      pos = i.deP.clone().lerp(pos, k);
      olhar = i.deO.clone().lerp(olhar, k);
      fov = 58 - 10 * k;
    }

    atual.current.pos.copy(pos);
    atual.current.olhar.copy(olhar);
    cam.position.copy(pos);
    cam.lookAt(olhar);
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  });

  return null;
}

/** Altura do ponto da parede para onde os olhos se voltam (o meio do texto pintado). */
const ALTURA_MURO_OLHAR = 0.78;
