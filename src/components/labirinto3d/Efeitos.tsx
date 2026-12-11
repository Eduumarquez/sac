"use client";

import { Bloom, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";

/**
 * O acabamento de imagem, para não parecer jogo: brilho suave nas chamas e no fio,
 * vinheta escurecendo as bordas e um granulado leve, como filme.
 */
export function Efeitos() {
  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.62} luminanceSmoothing={0.2} />
      {/* granulado somado de leve: "soft light" sobre a luz forte das chamas dava manchas verdes */}
      <Noise blendFunction={BlendFunction.ADD} opacity={0.018} />
      <Vignette eskil={false} offset={0.28} darkness={0.78} />
    </EffectComposer>
  );
}
