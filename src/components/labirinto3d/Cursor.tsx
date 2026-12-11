"use client";

import { forwardRef, useImperativeHandle, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { texturaBrilho } from "./texturas";

/**
 * O cursor do site, em duas partes:
 *
 * 1. `CursorBrasa` (HTML, por cima da tela): a seta do sistema some e entra uma brasa — um ponto
 *    dourado com um anel fino. Sobre chão onde dá para ir, o anel abre; sobre muro, encolhe e apaga.
 *    Ao clicar, dá um pulso.
 * 2. `MarcaNoChao` (3D, na cena): um círculo de luz no bloco apontado, uma luz laranja fraca que
 *    acompanha o mouse pelo chão e, ao clicar, ondas que se abrem a partir do destino.
 */

export type CursorControle = { mover: (x: number, y: number) => void; podeIr: (sim: boolean) => void; pulsar: () => void; mostrar: (sim: boolean) => void };

export const CursorBrasa = forwardRef<CursorControle>(function CursorBrasa(_, ref) {
  const el = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => ({
    mover: (x, y) => { if (el.current) el.current.style.transform = `translate3d(${x}px, ${y}px, 0)`; },
    podeIr: (sim) => { if (el.current) el.current.dataset.pode = sim ? "1" : "0"; },
    pulsar: () => {
      const e = el.current;
      if (!e) return;
      e.dataset.pulso = "0";
      void e.offsetWidth; // reinicia a animação
      e.dataset.pulso = "1";
    },
    mostrar: (sim) => { if (el.current) el.current.style.opacity = sim ? "1" : "0"; },
  }), []);
  return (
    <div ref={el} aria-hidden className="cursor-brasa pointer-events-none fixed left-0 top-0 z-50" data-pode="0" style={{ opacity: 0 }}>
      <span className="cursor-brasa-anel" />
      <span className="cursor-brasa-ponto" />
    </div>
  );
});

export type MarcaControle = { apontar: (x: number, z: number, pode: boolean) => void; sumir: () => void; marcar: (x: number, z: number) => void };

export const MarcaNoChao = forwardRef<MarcaControle>(function MarcaNoChao(_, ref) {
  const circulo = useRef<THREE.Mesh>(null);
  const luz = useRef<THREE.PointLight>(null);
  const ondas = useRef<(THREE.Mesh | null)[]>([]);
  const estado = useRef({ alvo: new THREE.Vector3(), visivel: false, pode: false, ondaT: 99, onda: new THREE.Vector3() });
  const brilho = useMemo(() => texturaBrilho("255,170,90"), []);

  useImperativeHandle(ref, () => ({
    apontar: (x, z, pode) => { estado.current.alvo.set(x, 0, z); estado.current.visivel = true; estado.current.pode = pode; },
    sumir: () => { estado.current.visivel = false; },
    marcar: (x, z) => { estado.current.onda.set(x, 0.02, z); estado.current.ondaT = 0; },
  }), []);

  useFrame((_, dt) => {
    const s = estado.current;
    const c = circulo.current;
    if (c) {
      c.position.lerp(new THREE.Vector3(Math.round(s.alvo.x), 0.015, Math.round(s.alvo.z)), Math.min(1, dt * 18));
      const mat = c.material as THREE.MeshBasicMaterial;
      mat.opacity += ((s.visivel && s.pode ? 0.55 : 0) - mat.opacity) * Math.min(1, dt * 10);
    }
    if (luz.current) {
      luz.current.position.lerp(new THREE.Vector3(s.alvo.x, 0.7, s.alvo.z), Math.min(1, dt * 12));
      luz.current.intensity += ((s.visivel ? (s.pode ? 1.3 : 0.4) : 0) - luz.current.intensity) * Math.min(1, dt * 8);
    }
    // ondas do clique: três anéis que se abrem e somem em ~0,9 s
    s.ondaT += dt;
    ondas.current.forEach((o, i) => {
      if (!o) return;
      const t = s.ondaT - i * 0.14;
      const mat = o.material as THREE.MeshBasicMaterial;
      if (t < 0 || t > 0.9) { mat.opacity = 0; return; }
      o.position.copy(s.onda);
      const esc = 0.25 + t * 1.3;
      o.scale.set(esc, esc, esc);
      mat.opacity = (1 - t / 0.9) * 0.9;
    });
  });

  return (
    <group>
      <mesh ref={circulo} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.42, 40]} />
        <meshBasicMaterial map={brilho} color="#ffb060" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <pointLight ref={luz} color="#ff9a4a" intensity={0} distance={3.2} decay={1.8} />
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(e) => { ondas.current[i] = e; }} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.5, 0.54, 48]} />
          <meshBasicMaterial color="#ffc477" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
});
