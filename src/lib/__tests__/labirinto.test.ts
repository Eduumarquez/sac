import { describe, expect, it } from "vitest";
import { comprimentos, gerarLabirinto, pontoNoCaminho, type Muro, type Ponto } from "../labirinto";

const lab = gerarLabirinto(60, 21);

/** O segmento a→b (um passo do caminho) atravessa algum muro? */
function atravessaMuro(a: Ponto, b: Ponto, muros: Muro[]): boolean {
  return muros.some(([m1, m2]) => {
    if (m1.y === m2.y && a.x === b.x) {
      // muro horizontal, passo vertical
      const [y0, y1] = [Math.min(a.y, b.y), Math.max(a.y, b.y)];
      return m1.y > y0 && m1.y < y1 && a.x > Math.min(m1.x, m2.x) && a.x < Math.max(m1.x, m2.x);
    }
    if (m1.x === m2.x && a.y === b.y) {
      const [x0, x1] = [Math.min(a.x, b.x), Math.max(a.x, b.x)];
      return m1.x > x0 && m1.x < x1 && a.y > Math.min(m1.y, m2.y) && a.y < Math.max(m1.y, m2.y);
    }
    return false;
  });
}

describe("labirinto", () => {
  it("é sempre o mesmo (semente fixa)", () => {
    const outro = gerarLabirinto(60, 21);
    expect(outro.caminho).toEqual(lab.caminho);
    expect(outro.muros.length).toBe(lab.muros.length);
  });

  it("tem bifurcações e muitos becos sem saída", () => {
    expect(lab.becos).toBeGreaterThan(30);
  });

  it("o caminho vai da entrada ao centro sem atravessar nenhum muro", () => {
    expect(lab.caminho[0]).toEqual(lab.entrada);
    expect(lab.caminho[lab.caminho.length - 1]).toEqual(lab.centro);
    for (let i = 1; i < lab.caminho.length; i++) {
      const a = lab.caminho[i - 1], b = lab.caminho[i];
      expect(a.x === b.x || a.y === b.y).toBe(true);
      expect(atravessaMuro(a, b, lab.muros), `passo ${i}`).toBe(false);
    }
  });

  it("o caminho até o centro é longo e cheio de curvas", () => {
    expect(lab.comprimento).toBeGreaterThan(lab.u * lab.n * 3);
    expect(lab.caminho.length).toBeGreaterThan(40);
  });

  it("as salas ficam em ordem ao longo do caminho, cada uma no meio de uma célula", () => {
    expect(lab.salas).toHaveLength(6);
    for (let i = 1; i < lab.salas.length; i++) expect(lab.salas[i].comprimento).toBeGreaterThan(lab.salas[i - 1].comprimento);
    const acc = comprimentos(lab.caminho);
    for (const s of lab.salas) expect(pontoNoCaminho(lab.caminho, acc, s.comprimento).p).toEqual(s.ponto);
  });
});
