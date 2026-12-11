"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * O fio dourado: um fio de verdade (tubo fino), deitado no chão, que guarda todo o caminho
 * que o visitante fez, inclusive as idas e voltas aos becos. É por ele que se volta, como Teseu.
 * O rastro é lido de uma lista atualizada pelo novelo; a malha é refeita no máximo 5 vezes por segundo.
 */
export function Fio({ rastro }: { rastro: React.MutableRefObject<{ x: number; z: number }[]> }) {
  const malha = useRef<THREE.Mesh>(null);
  const contado = useRef(0);
  const espera = useRef(0);

  useEffect(() => () => { malha.current?.geometry.dispose(); }, []);

  useFrame((_, dt) => {
    espera.current -= dt;
    const pts = rastro.current;
    if (espera.current > 0 || pts.length === contado.current || pts.length < 2 || !malha.current) return;
    espera.current = 0.2;
    contado.current = pts.length;
    const curva = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, 0.035, p.z)), false, "centripetal");
    const nova = new THREE.TubeGeometry(curva, Math.min(4000, pts.length * 3), 0.022, 6, false);
    malha.current.geometry.dispose();
    malha.current.geometry = nova;
  });

  return (
    <mesh ref={malha}>
      <bufferGeometry />
      <meshStandardMaterial color="#f2b544" emissive="#f2a530" emissiveIntensity={1.6} roughness={0.5} toneMapped={false} />
    </mesh>
  );
}
