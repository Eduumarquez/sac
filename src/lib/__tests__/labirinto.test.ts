import { describe, expect, it } from "vitest";
import { ORDEM_DAS_VOLTAS, comprimentos, gerarLabirinto, paredes, pontoNoCaminho, voltaDoPonto, type Ponto } from "../labirinto";

const lab = gerarLabirinto(60);

/** Dois segmentos retos (horizontais ou verticais) se tocam fora das pontas compartilhadas? */
function cruzam(a1: Ponto, a2: Ponto, b1: Ponto, b2: Ponto): boolean {
  const ax = [Math.min(a1.x, a2.x), Math.max(a1.x, a2.x)], ay = [Math.min(a1.y, a2.y), Math.max(a1.y, a2.y)];
  const bx = [Math.min(b1.x, b2.x), Math.max(b1.x, b2.x)], by = [Math.min(b1.y, b2.y), Math.max(b1.y, b2.y)];
  return ax[0] <= bx[1] && bx[0] <= ax[1] && ay[0] <= by[1] && by[0] <= ay[1];
}

describe("labirinto de sete voltas", () => {
  it("só tem segmentos retos, horizontais ou verticais", () => {
    for (let i = 1; i < lab.caminho.length; i++) {
      const a = lab.caminho[i - 1], b = lab.caminho[i];
      expect(a.x === b.x || a.y === b.y).toBe(true);
    }
  });

  it("é um caminho só: nenhum trecho encosta em outro que não seja o vizinho", () => {
    const c = lab.caminho;
    for (let i = 1; i < c.length; i++) {
      for (let j = i + 2; j < c.length; j++) {
        expect(cruzam(c[i - 1], c[i], c[j - 1], c[j]), `trechos ${i} e ${j}`).toBe(false);
      }
    }
  });

  it("percorre as voltas na ordem do labirinto clássico: 3, 2, 1, 4, 7, 6, 5 e o centro", () => {
    const ordem: number[] = [];
    for (let i = 1; i < lab.caminho.length; i++) {
      const a = lab.caminho[i - 1], b = lab.caminho[i];
      if (a.y !== b.y) continue; // só os trechos horizontais ficam "dentro" de uma volta
      const v = voltaDoPonto({ x: (a.x + b.x) / 2, y: a.y }, lab.raio);
      if (v && ordem[ordem.length - 1] !== v) ordem.push(v);
    }
    expect(ordem).toEqual([...ORDEM_DAS_VOLTAS]);
    expect(lab.caminho[lab.caminho.length - 1]).toEqual(lab.centro);
  });

  it("as salas estão em ordem ao longo do caminho, cada uma na sua volta", () => {
    const voltas = lab.salas.map((s) => s.volta);
    expect(voltas).toEqual([3, 2, 1, 4, 7, 6]);
    for (let i = 1; i < lab.salas.length; i++) expect(lab.salas[i].comprimento).toBeGreaterThan(lab.salas[i - 1].comprimento);
    for (const s of lab.salas) expect(pontoNoCaminho(lab.caminho, comprimentos(lab.caminho), s.comprimento).p).toEqual(s.ponto);
  });

  it("as paredes ficam a meia largura do corredor, dos dois lados", () => {
    const [esq, dir] = paredes(lab.caminho, 40);
    expect(esq).toHaveLength(lab.caminho.length);
    // primeiro trecho sobe: as paredes ficam 20 para cada lado em x
    expect(Math.abs(esq[0].x - lab.caminho[0].x)).toBe(20);
    expect(Math.abs(dir[0].x - lab.caminho[0].x)).toBe(20);
  });
});
