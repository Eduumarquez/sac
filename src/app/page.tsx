"use client";

import dynamic from "next/dynamic";

/*
 * Página inicial: o labirinto em 3D.
 * A cena carrega só aqui (sem SSR), para o resto do app não levar o three.js junto.
 */
const Experiencia = dynamic(() => import("@/components/labirinto3d/Experiencia"), {
  ssr: false,
  loading: () => <div className="fixed inset-0 bg-[#061b52]" />,
});

export default function Inicio() {
  return <Experiencia />;
}
