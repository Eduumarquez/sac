import { describe, expect, it } from "vitest";
import { PASSO, caminho, gerarPlanta, livre, vizinhos } from "../planta";

const p = gerarPlanta();

describe("planta do labirinto 3D", () => {
  it("é sempre a mesma (semente fixa)", () => {
    expect(gerarPlanta().parede).toEqual(p.parede);
  });

  it("a entrada e o centro são chão e se ligam", () => {
    expect(livre(p, p.entrada)).toBe(true);
    expect(livre(p, p.centro)).toBe(true);
    expect(caminho(p, p.entrada, p.centro).length).toBeGreaterThan(10);
  });

  it("tem as 6 salas, todas alcançáveis a partir da entrada", () => {
    expect(p.salas).toHaveLength(6);
    for (const s of p.salas) expect(caminho(p, p.entrada, s.leitura).length, s.id).toBeGreaterThan(0);
  });

  it("tem becos sem saída para errar, mas não demais (passeio compacto)", () => {
    expect(p.becos.length).toBeGreaterThanOrEqual(5);
    expect(p.becos.length).toBeLessThanOrEqual(14);
  });

  it("o caminho só anda por chão, um bloco por vez", () => {
    const c = caminho(p, p.entrada, p.centro);
    for (let i = 1; i < c.length; i++) {
      expect(livre(p, c[i])).toBe(true);
      expect(Math.abs(c[i].x - c[i - 1].x) + Math.abs(c[i].y - c[i - 1].y)).toBe(1);
    }
  });

  it("cada ponto de leitura é chão e olha para um muro", () => {
    for (const s of p.salas) {
      expect(livre(p, s.leitura), s.id).toBe(true);
      const alvo = { x: s.leitura.x + PASSO[s.olhar].x, y: s.leitura.y + PASSO[s.olhar].y };
      expect(livre(p, alvo), `${s.id} olha para o muro`).toBe(false);
    }
  });

  it("a borda é fechada, menos a entrada", () => {
    const L = p.lado - 1;
    for (let i = 0; i <= L; i++) {
      for (const b of [{ x: i, y: 0 }, { x: 0, y: i }, { x: L, y: i }, { x: i, y: L }]) {
        if (b.x === p.entrada.x && b.y === p.entrada.y) continue;
        expect(livre(p, b)).toBe(false);
      }
    }
    expect(vizinhos(p, p.entrada)).toHaveLength(1);
  });
});
