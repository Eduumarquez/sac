"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { hashBloco, type Bloco } from "@/lib/planta";
import { ALTURA_MURO, PLANTA, mundo } from "./estado";
import { texturaParede, texturaTopo, type VarianteParede } from "./texturas";

/**
 * Os muros do labirinto: blocos de pedra cor de barro, desenhados em lotes (InstancedMesh),
 * um lote por variação de parede: lisa A, lisa B, com friso de greca e com símbolo.
 * A variação de cada bloco é fixa (vem de um hash da posição), para o labirinto ser sempre o mesmo.
 */

const colunaEm = new Set(PLANTA.colunas.map((c) => `${c.x},${c.y}`));

function varianteDe(b: Bloco): VarianteParede {
  const h = hashBloco(b);
  if (h < 0.07) return "simbolo";
  if (h < 0.2) return "greca";
  return h < 0.6 ? "lisaA" : "lisaB";
}

function Lote({ variante, blocos, sombras }: { variante: VarianteParede; blocos: Bloco[]; sombras: boolean }) {
  const malha = useRef<THREE.InstancedMesh>(null);
  const materiais = useMemo(() => {
    const { cor, relevo } = texturaParede(variante);
    const topo = texturaTopo();
    const lado = new THREE.MeshStandardMaterial({ map: cor, bumpMap: relevo, bumpScale: 2.2, roughness: 0.95, color: "#ffffff" });
    const cima = new THREE.MeshStandardMaterial({ map: topo, roughness: 1, color: "#d9b08c" });
    // ordem das faces da caixa: +x, −x, +y (topo), −y, +z, −z
    return [lado, lado, cima, cima, lado, lado];
  }, [variante]);

  useLayoutEffect(() => {
    const m = malha.current;
    if (!m) return;
    const o = new THREE.Object3D();
    blocos.forEach((b, i) => {
      const [x, z] = mundo(b);
      o.position.set(x, ALTURA_MURO / 2, z);
      // um quarto de volta em alguns blocos: as fiadas não ficam todas iguais
      o.rotation.y = hashBloco({ x: b.y, y: b.x }) < 0.5 ? 0 : Math.PI;
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [blocos]);

  return (
    <instancedMesh ref={malha} args={[undefined, materiais, blocos.length]} castShadow={sombras} receiveShadow={sombras}>
      <boxGeometry args={[1, ALTURA_MURO, 1]} />
    </instancedMesh>
  );
}

export function Muros({ sombras }: { sombras: boolean }) {
  const lotes = useMemo(() => {
    const porVariante: Record<VarianteParede, Bloco[]> = { lisaA: [], lisaB: [], greca: [], simbolo: [] };
    for (let y = 0; y < PLANTA.lado; y++) for (let x = 0; x < PLANTA.lado; x++) {
      if (!PLANTA.parede[y][x] || colunaEm.has(`${x},${y}`)) continue;
      porVariante[varianteDe({ x, y })].push({ x, y });
    }
    return porVariante;
  }, []);
  return (
    <group>
      {(Object.keys(lotes) as VarianteParede[]).map((v) => lotes[v].length > 0 && <Lote key={v} variante={v} blocos={lotes[v]} sombras={sombras} />)}
    </group>
  );
}
