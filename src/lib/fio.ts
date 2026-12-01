/** Geometria do fio da landing. */

export type P = { x: number; y: number };

/** Curva suave que passa por todos os pontos (Catmull-Rom convertida em Bézier). */
export function caminhoSuave(pts: P[], largura = Infinity): string {
  if (pts.length < 2) return "";
  // segura os pontos de controle dentro da página, para as curvas não fazerem laços fora da tela
  const x = (v: number) => Math.min(largura - 3, Math.max(3, v));
  const f = (n: number) => Math.round(n * 10) / 10;
  let d = `M${f(pts[0].x)},${f(pts[0].y)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = { x: x(p1.x + (p2.x - p0.x) / 6), y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: x(p2.x - (p3.x - p1.x) / 6), y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${f(c1.x)},${f(c1.y)} ${f(c2.x)},${f(c2.y)} ${f(p2.x)},${f(p2.y)}`;
  }
  return d;
}
