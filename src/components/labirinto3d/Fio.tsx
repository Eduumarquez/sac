"use client";

import { useMemo } from "react";
import { Line } from "@react-three/drei";
import type { Bloco } from "@/lib/planta";
import { mundo } from "./estado";

/**
 * O fio dourado: guarda todo o caminho que o visitante fez, inclusive as idas e voltas
 * aos becos. É por ele que se volta, como Teseu.
 */
export function Fio({ trilha }: { trilha: Bloco[] }) {
  const pontos = useMemo(() => trilha.map((b) => { const [x, z] = mundo(b); return [x, 0.04, z] as [number, number, number]; }), [trilha]);
  if (pontos.length < 2) return null;
  return <Line points={pontos} color="#f2b544" lineWidth={3} transparent opacity={0.95} />;
}
