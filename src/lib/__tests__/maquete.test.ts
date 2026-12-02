import { describe, expect, it } from "vitest";
import { facesDasParedes, projetar } from "../maquete";

const planta = { giro: 0, inclinacao: Math.PI / 2, altura: 50 };

describe("maquete", () => {
  it("vista de cima, sem giro, é a própria planta: a altura some", () => {
    const p = projetar({ x: 10, y: 20 }, 50, planta);
    expect(p.x).toBeCloseTo(10);
    expect(p.y).toBeCloseTo(20);
  });

  it("inclinada, o topo da parede sobe na tela", () => {
    const v = { giro: 0, inclinacao: Math.PI / 5, altura: 50 };
    expect(projetar({ x: 0, y: 0 }, 50, v).y).toBeLessThan(projetar({ x: 0, y: 0 }, 0, v).y);
  });

  it("girar 90° leva o leste para o sul", () => {
    const p = projetar({ x: 10, y: 0 }, 0, { giro: Math.PI / 2, inclinacao: Math.PI / 2, altura: 0 });
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(10);
  });

  it("desenha primeiro as faces do fundo", () => {
    const faces = facesDasParedes([[{ x: 0, y: 100 }, { x: 10, y: 100 }], [{ x: 0, y: -100 }, { x: 10, y: -100 }]], { giro: 0, inclinacao: 0.6, altura: 20 });
    expect(faces[0].fundo).toBeLessThan(faces[1].fundo);
  });
});
