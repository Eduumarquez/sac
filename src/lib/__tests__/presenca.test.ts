import { describe, expect, it } from "vitest";
import { historiaDoAluno } from "../presenca";

describe("história de presença da página inicial", () => {
  const h = historiaDoAluno();

  it("forma uma grade completa de semanas de 7 dias, em ordem", () => {
    expect(h.dias.length % 7).toBe(0);
    h.dias.forEach((d, i) => expect(d.indice).toBe(i));
  });

  it("o alerta vem do termômetro de risco do sistema, por queda de frequência", () => {
    expect(h.alerta.risco.nivel).not.toBe("baixo");
    expect(h.alerta.risco.motivos.join(" ")).toMatch(/frequência caiu/);
  });

  it("antes do alerta o aluno vai rareando; depois dele, volta", () => {
    const semana = (n: number) => h.dias.filter((d) => d.semana === n && d.treinou).length;
    const sAlerta = Math.floor(h.alerta.indice / 7);
    expect(semana(0)).toBeGreaterThanOrEqual(3);
    expect(semana(sAlerta - 1)).toBeLessThanOrEqual(1);
    const depois = h.dias.filter((d) => d.fase === "depois");
    expect(depois.length).toBeGreaterThan(0);
    expect(depois.filter((d) => d.treinou).length).toBeGreaterThanOrEqual(6);
  });

  it("nenhum treino entre o alerta e a volta", () => {
    const entre = h.dias.filter((d) => d.indice > h.alerta.indice && d.fase === "antes");
    expect(entre.every((d) => !d.treinou)).toBe(true);
  });
});
