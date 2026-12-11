"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { Bloco, SalaPlanta } from "@/lib/planta";
import { ALTURA_MURO, PLANTA, blocoDe, mundo } from "./estado";
import { Novelo } from "./Novelo";
import { Fio } from "./Fio";
import { Camera, type ModoCamera } from "./Camera";
import { Placa } from "./Placa";
import type { Movimento } from "./estado";

/**
 * A cena 3D: chão, muros, salas, o novelo, o fio e a câmera.
 * Fase 1 (protótipo para andar): formas simples, sem a arte final.
 */

function Muros() {
  const malha = useRef<THREE.InstancedMesh>(null);
  const blocos = useMemo(() => {
    const lista: Bloco[] = [];
    for (let y = 0; y < PLANTA.lado; y++) for (let x = 0; x < PLANTA.lado; x++) if (PLANTA.parede[y][x]) lista.push({ x, y });
    return lista;
  }, []);
  useLayoutEffect(() => {
    const m = malha.current;
    if (!m) return;
    const o = new THREE.Object3D();
    blocos.forEach((b, i) => {
      const [x, z] = mundo(b);
      o.position.set(x, ALTURA_MURO / 2, z);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [blocos]);
  return (
    <instancedMesh ref={malha} args={[undefined, undefined, blocos.length]}>
      <boxGeometry args={[1, ALTURA_MURO, 1]} />
      <meshStandardMaterial color="#dbe6ff" roughness={0.85} />
    </instancedMesh>
  );
}

function Chao({ aoTocar }: { aoTocar: (b: Bloco) => void }) {
  const tamanho = PLANTA.lado + 6;
  return (
    <mesh
      rotation-x={-Math.PI / 2}
      position-y={0}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        aoTocar(blocoDe(e.point.x, e.point.z));
      }}
    >
      <planeGeometry args={[tamanho, tamanho]} />
      <meshStandardMaterial color="#0d2f80" roughness={1} />
    </mesh>
  );
}

/** Marcas no chão: o piso das salas, o centro e a entrada. */
function Marcas() {
  return (
    <group>
      {PLANTA.salas.map((s) => {
        const [x, z] = mundo(s.meio);
        return (
          <mesh key={s.id} rotation-x={-Math.PI / 2} position={[x, 0.005, z]}>
            <planeGeometry args={[3, 3]} />
            <meshStandardMaterial color="#1a45a8" roughness={1} />
          </mesh>
        );
      })}
      {(() => {
        const [x, z] = mundo(PLANTA.centro);
        return (
          <mesh rotation-x={-Math.PI / 2} position={[x, 0.01, z]}>
            <ringGeometry args={[1.1, 1.3, 48]} />
            <meshBasicMaterial color="#f2b544" />
          </mesh>
        );
      })()}
    </group>
  );
}

export function Cena({
  movimento,
  trilha,
  modo,
  aoTocar,
  aoChegar,
  sala,
}: {
  movimento: React.MutableRefObject<Movimento>;
  trilha: Bloco[];
  modo: ModoCamera;
  aoTocar: (b: Bloco) => void;
  aoChegar: (b: Bloco) => void;
  sala: SalaPlanta | null;
}) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ fov: 50, near: 0.1, far: 100, position: [0, 12, 12] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => gl.setClearColor("#061b52")}
    >
      <fog attach="fog" args={["#061b52", 10, 30]} />
      <hemisphereLight args={["#cfe0ff", "#0a2a72", 1.1]} />
      <directionalLight position={[6, 12, 4]} intensity={1.2} />
      <Chao aoTocar={aoTocar} />
      <Marcas />
      <Muros />
      {PLANTA.salas.map((s) => <Placa key={s.id} sala={s} ativa={sala?.id === s.id} />)}
      <Fio trilha={trilha} />
      <Novelo movimento={movimento} aoChegar={aoChegar} oculto={modo.tipo === "olhar"} />
      <Camera movimento={movimento} modo={modo} />
    </Canvas>
  );
}
