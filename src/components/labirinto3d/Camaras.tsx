"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { PASSO, type SalaPlanta } from "@/lib/planta";
import { ALTURA_MURO, PLANTA, mundo } from "./estado";
import { texturaChao, texturaMosaico, texturaTinta } from "./texturas";

/**
 * O chão de pedra do labirinto e o que faz uma câmara parecer câmara:
 * mosaico de terracota no piso, colunas minoicas (fuste vermelho, mais largo em cima, capitel escuro),
 * ânforas, um degrau no centro e, na parede de leitura, o texto pintado em tinta azul.
 */

export function Chao({ aoApontar, aoTocar, aoSair }: {
  aoApontar: (x: number, z: number) => void;
  aoTocar: (x: number, z: number) => void;
  aoSair: () => void;
}) {
  const tamanho = PLANTA.lado + 8;
  const mapa = useMemo(() => {
    const t = texturaChao().clone();
    t.needsUpdate = true;
    t.repeat.set(tamanho / 3, tamanho / 3);
    return t;
  }, [tamanho]);
  return (
    <mesh
      rotation-x={-Math.PI / 2}
      receiveShadow
      onPointerMove={(e) => aoApontar(e.point.x, e.point.z)}
      onPointerOut={aoSair}
      onClick={(e) => { e.stopPropagation(); aoTocar(e.point.x, e.point.z); }}
    >
      <planeGeometry args={[tamanho, tamanho]} />
      <meshStandardMaterial map={mapa} roughness={1} color="#c9a184" />
    </mesh>
  );
}

/** Coluna minoica: o fuste se alarga para cima, pintado de vermelho, com capitel e base escuros. */
function Coluna({ x, z }: { x: number; z: number }) {
  const h = ALTURA_MURO * 1.05;
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={0.06} castShadow receiveShadow>
        <cylinderGeometry args={[0.36, 0.4, 0.12, 20]} />
        <meshStandardMaterial color="#2a1a12" roughness={0.9} />
      </mesh>
      <mesh position-y={h / 2} castShadow receiveShadow>
        <cylinderGeometry args={[0.27, 0.19, h - 0.3, 20]} />
        <meshStandardMaterial color="#8a2a18" roughness={0.7} />
      </mesh>
      <mesh position-y={h - 0.12} castShadow>
        <cylinderGeometry args={[0.36, 0.3, 0.16, 20]} />
        <meshStandardMaterial color="#1e140e" roughness={0.8} />
      </mesh>
      <mesh position-y={h - 0.02} castShadow>
        <boxGeometry args={[0.72, 0.08, 0.72]} />
        <meshStandardMaterial color="#1e140e" roughness={0.8} />
      </mesh>
    </group>
  );
}

/** Ânfora de barro, torneada (LatheGeometry). */
function Anfora({ x, z, escala = 1 }: { x: number; z: number; escala?: number }) {
  const geo = useMemo(() => {
    const perfil = [[0, 0], [0.07, 0], [0.09, 0.05], [0.16, 0.22], [0.17, 0.32], [0.12, 0.46], [0.06, 0.52], [0.055, 0.6], [0.08, 0.62], [0, 0.62]].map(([a, b]) => new THREE.Vector2(a, b));
    return new THREE.LatheGeometry(perfil, 20);
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} position={[x, 0, z]} scale={escala} castShadow>
      <meshStandardMaterial color="#9a4f2a" roughness={0.85} />
    </mesh>
  );
}

/** O texto pintado em tinta azul na pedra da parede de leitura (provisório desta fase). */
function Tinta({ sala }: { sala: SalaPlanta }) {
  const mapa = useMemo(() => texturaTinta(sala.numeral, sala.nome), [sala]);
  useEffect(() => () => mapa.dispose(), [mapa]);
  const [lx, lz] = mundo(sala.leitura);
  const d = PASSO[sala.olhar];
  const rotY = Math.atan2(-d.x, -d.y);
  return (
    <mesh position={[lx + d.x * 0.495, 0.82, lz + d.y * 0.495]} rotation-y={rotY}>
      <planeGeometry args={[2.6, 1.07]} />
      <meshStandardMaterial map={mapa} transparent roughness={0.9} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}

function Piso({ x, z, tamanho, centro = false }: { x: number; z: number; tamanho: number; centro?: boolean }) {
  const mapa = useMemo(() => texturaMosaico(centro), [centro]);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[x, 0.004, z]} receiveShadow>
      <planeGeometry args={[tamanho, tamanho]} />
      <meshStandardMaterial map={mapa} roughness={0.95} color="#e0b89a" />
    </mesh>
  );
}

export function Camaras() {
  const [cx, cz] = mundo(PLANTA.centro);
  return (
    <group>
      {PLANTA.salas.map((s) => {
        const [x, z] = mundo(s.meio);
        const d = PASSO[s.olhar];
        const lat = d.x === 0 ? { x: 1, y: 0 } : { x: 0, y: 1 };
        return (
          <group key={s.id}>
            <Piso x={x} z={z} tamanho={5} />
            <Tinta sala={s} />
            {/* ânforas nos cantos de trás, junto à parede de leitura */}
            <Anfora x={x + d.x * 1.55 + lat.x * 1.7} z={z + d.y * 1.55 + lat.y * 1.7} escala={1.1} />
            <Anfora x={x + d.x * 1.6 - lat.x * 1.75} z={z + d.y * 1.6 - lat.y * 1.75} escala={0.9} />
          </group>
        );
      })}
      {PLANTA.colunas.map((c) => { const [x, z] = mundo(c); return <Coluna key={`${c.x},${c.y}`} x={x} z={z} />; })}
      {/* o centro: mosaico com o disco de chegada e um degrau */}
      <Piso x={cx} z={cz} tamanho={9} centro />
      <mesh position={[cx, 0.06, cz]} receiveShadow>
        <cylinderGeometry args={[1.25, 1.35, 0.12, 48]} />
        <meshStandardMaterial color="#5a3420" roughness={0.9} />
      </mesh>
    </group>
  );
}
