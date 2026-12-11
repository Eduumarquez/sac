import { describe, expect, it } from "vitest";
import { PASSO, caminho, distancias, gerarPlanta, livre, vizinhos, chave } from "../planta";

const p = gerarPlanta();

describe("planta do labirinto 3D", () => {
  it("é sempre a mesma (semente fixa)", () => {
    expect(gerarPlanta().parede).toEqual(p.parede);
  });

  it("é enorme: 63×63 blocos", () => {
    expect(p.lado).toBe(63);
  });

  it("a entrada e o centro são chão e se ligam por um caminho longo", () => {
    expect(livre(p, p.entrada)).toBe(true);
    expect(livre(p, p.centro)).toBe(true);
    expect(caminho(p, p.entrada, p.centro).length).toBeGreaterThan(60);
  });

  it("tem as 6 câmaras, todas alcançáveis a partir da entrada", () => {
    expect(p.salas).toHaveLength(6);
    for (const s of p.salas) expect(caminho(p, p.entrada, s.leitura).length, s.id).toBeGreaterThan(0);
  });

  it("todo chão do labirinto é alcançável (nenhum pedaço isolado)", () => {
    const alcance = distancias(p, p.entrada);
    for (let y = 0; y < p.lado; y++) for (let x = 0; x < p.lado; x++) if (livre(p, { x, y })) expect(alcance.has(chave({ x, y })), `${x},${y}`).toBe(true);
  });

  it("tem muitos becos sem saída", () => {
    expect(p.becos.length).toBeGreaterThanOrEqual(30);
  });

  it("o caminho só anda por chão, um bloco por vez", () => {
    const c = caminho(p, p.entrada, p.centro);
    for (let i = 1; i < c.length; i++) {
      expect(livre(p, c[i])).toBe(true);
      expect(Math.abs(c[i].x - c[i - 1].x) + Math.abs(c[i].y - c[i - 1].y)).toBe(1);
    }
  });

  it("cada câmara tem uma parede de leitura inteira (5 blocos) à frente do ponto de leitura", () => {
    for (const s of p.salas) {
      expect(livre(p, s.leitura), s.id).toBe(true);
      const d = PASSO[s.olhar];
      const lat = d.x === 0 ? { x: 1, y: 0 } : { x: 0, y: 1 };
      for (let t = -2; t <= 2; t++) {
        expect(livre(p, { x: s.leitura.x + d.x + lat.x * t, y: s.leitura.y + d.y + lat.y * t }), `${s.id} parede ${t}`).toBe(false);
      }
    }
  });

  it("as tochas ficam em muros e viradas para o chão livre", () => {
    expect(p.tochas.length).toBeGreaterThan(20);
    for (const t of p.tochas) {
      expect(livre(p, t.bloco)).toBe(false);
      expect(livre(p, { x: t.bloco.x + PASSO[t.virada].x, y: t.bloco.y + PASSO[t.virada].y })).toBe(true);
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
