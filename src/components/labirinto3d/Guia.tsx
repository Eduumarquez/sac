"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { caminho, type Bloco } from "@/lib/planta";
import { Percurso, suavizarCaminho } from "@/lib/movimento";
import { PLANTA, mundo, type Movimento } from "./estado";
import { texturaBrilho } from "./texturas";

/**
 * Brasas que guiam: fagulhas laranja nascem perto do personagem e flutuam devagar pelo caminho
 * até a próxima câmara ainda não visitada (depois de todas, até o centro).
 * São uma sugestão, não uma ordem: quem quiser, explora o resto do labirinto.
 */

const N = 26;

export function Guia({ movimento, destino, ativo }: { movimento: React.MutableRefObject<Movimento>; destino: Bloco | null; ativo: boolean }) {
  const pontos = useRef<THREE.Points>(null);
  const percurso = useRef<Percurso | null>(null);
  const ultimoBloco = useRef("");
  const fagulhas = useMemo(() => Array.from({ length: N }, (_, i) => ({ s: (i / N) * 7, fase: i * 2.17 })), []);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    return g;
  }, []);
  const mapa = useMemo(() => texturaBrilho("255,160,70"), []);
  const opacidade = useRef(0);

  useFrame((estado, dt) => {
    const m = movimento.current;
    // refaz o caminho até o destino quando o personagem muda de bloco
    const k = `${m.bloco.x},${m.bloco.y}|${destino?.x},${destino?.y}`;
    if (k !== ultimoBloco.current) {
      ultimoBloco.current = k;
      const rota = destino ? caminho(PLANTA, m.bloco, destino) : [];
      percurso.current = rota.length > 1 ? new Percurso(suavizarCaminho(rota.slice(0, 26))) : null;
    }
    const p = percurso.current;
    const alvoOpacidade = ativo && p ? 1 : 0;
    opacidade.current += (alvoOpacidade - opacidade.current) * Math.min(1, dt * 2);
    if (pontos.current) (pontos.current.material as THREE.PointsMaterial).opacity = opacidade.current * 0.95;
    if (!p) return;
    const posicoes = geo.getAttribute("position") as THREE.BufferAttribute;
    const t = estado.clock.elapsedTime;
    const alcance = Math.min(7, p.comprimento);
    fagulhas.forEach((f, i) => {
      f.s += dt * 0.9;
      if (f.s > alcance) f.s -= alcance;
      const { p: q, dx, dy } = p.em(f.s + 0.4);
      const [x, z] = mundo(q);
      // flutua: sobe e desce de leve e se afasta um pouco do centro do corredor
      const lado = Math.sin(t * 0.8 + f.fase) * 0.12;
      posicoes.setXYZ(i, x - dy * lado, 0.18 + Math.sin(t * 1.6 + f.fase) * 0.08 + (f.s / alcance) * 0.15, z + dx * lado);
    });
    posicoes.needsUpdate = true;
  });

  return (
    <points ref={pontos} geometry={geo}>
      <pointsMaterial map={mapa} size={0.13} sizeAttenuation color="#ffb46a" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
}
