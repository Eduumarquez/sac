import { describe, expect, it } from "vitest";
import { caminhoSuave } from "@/components/landing/Fio";

describe("caminho do fio", () => {
  it("passa por todos os pontos, em ordem", () => {
    const d = caminhoSuave([{ x: 0, y: 0 }, { x: 100, y: 50 }, { x: 0, y: 100 }]);
    expect(d.startsWith("M0,0")).toBe(true);
    expect(d).toContain("100,50 C");
    expect(d.endsWith("0,100")).toBe(true);
  });

  it("não deixa a curva sair da página", () => {
    const d = caminhoSuave([{ x: 5, y: 0 }, { x: 395, y: 40 }, { x: 395, y: 300 }, { x: 5, y: 340 }], 400);
    const xs = [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => Number(m[1]));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(3);
    expect(Math.max(...xs)).toBeLessThanOrEqual(397);
  });

  it("não desenha nada com menos de dois pontos", () => {
    expect(caminhoSuave([{ x: 1, y: 1 }])).toBe("");
  });
});
