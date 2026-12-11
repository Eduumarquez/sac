"use client";

import { forwardRef } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import type { Bloco } from "@/lib/planta";
import { type Movimento } from "./estado";
import { Novelo } from "./Novelo";
import { Fio } from "./Fio";
import { Camera, type ModoCamera } from "./Camera";
import { Muros } from "./Muros";
import { Camaras, Chao } from "./Camaras";
import { Tochas } from "./Tochas";
import { Luz } from "./Luz";
import { Efeitos } from "./Efeitos";
import { Guia } from "./Guia";
import { MarcaNoChao, type MarcaControle } from "./Cursor";

/**
 * A cena 3D: o labirinto de pedra cor de barro, no escuro, iluminado pela tocha do personagem
 * e pelas tochas nas paredes. Junta muros, chão, câmaras, tochas, o novelo, o fio, as brasas
 * que guiam, a marca do cursor no chão, a câmera e o acabamento de imagem.
 */

type Props = {
  movimento: React.MutableRefObject<Movimento>;
  rastro: React.MutableRefObject<{ x: number; z: number }[]>;
  modo: ModoCamera;
  abertura: boolean;
  destinoGuia: Bloco | null;
  sombras: boolean;
  aoTerminarAbertura: () => void;
  aoApontar: (x: number, z: number) => void;
  aoSair: () => void;
  aoTocar: (x: number, z: number) => void;
  aoMudarDeBloco: (b: Bloco) => void;
  aoTerminarPercurso: () => void;
};

export const Cena = forwardRef<MarcaControle, Props>(function Cena(p, marca) {
  return (
    <Canvas
      dpr={[1, 1.6]}
      shadows={p.sombras ? { type: THREE.PCFSoftShadowMap } : false}
      camera={{ fov: 52, near: 0.1, far: 160, position: [0, 62, 38] }}
      gl={{ antialias: false, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}
    >
      <Luz />
      <Chao aoApontar={p.aoApontar} aoTocar={p.aoTocar} aoSair={p.aoSair} />
      <Muros sombras={p.sombras} />
      <Camaras />
      <Tochas movimento={p.movimento} />
      <Fio rastro={p.rastro} />
      <Guia movimento={p.movimento} destino={p.destinoGuia} ativo={!p.abertura && p.modo.tipo === "acima"} />
      <MarcaNoChao ref={marca} />
      <Novelo
        movimento={p.movimento}
        aoMudarDeBloco={p.aoMudarDeBloco}
        aoTerminarPercurso={p.aoTerminarPercurso}
        aoAndarRastro={(x, z) => { p.rastro.current.push({ x, z }); }}
        oculto={p.modo.tipo === "olhar"}
        sombras={p.sombras}
      />
      <Camera movimento={p.movimento} modo={p.modo} abertura={p.abertura} aoTerminarAbertura={p.aoTerminarAbertura} />
      <Efeitos />
    </Canvas>
  );
});
