"use client";

/**
 * A luz do labirinto: escuro, como quem anda perdido com uma tocha na mão.
 * A luz principal vem do personagem (em Novelo.tsx) e das tochas (Tochas.tsx).
 * Aqui fica só o que vem de cima: um laranja bem fraco, e a névoa quente que engole o que está longe.
 */
export function Luz() {
  return (
    <>
      <color attach="background" args={["#0a0604"]} />
      <fogExp2 attach="fog" args={["#0a0604", 0.055]} />
      <hemisphereLight args={["#ff9a52", "#1a0d06", 0.16]} />
      <directionalLight position={[8, 20, 6]} intensity={0.12} color="#ffb070" />
    </>
  );
}
