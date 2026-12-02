import { describe, expect, it } from "vitest";
import { calcularMetricas, mesDe, reaisParaCentavos } from "../metricas-plataforma";

const hoje = new Date("2026-12-15T15:00:00Z");
const academia = (id: string, criado_em: string, valor = 0, cancelada_em: string | null = null) =>
  ({ id, criado_em, cancelada_em, valor_assinatura_centavos: valor });

describe("métricas da plataforma", () => {
  it("conta assinantes e faturamento mensal só de quem não cancelou", () => {
    const m = calcularMetricas([
      academia("a", "2026-10-01T12:00:00Z", 20000),
      academia("b", "2026-11-01T12:00:00Z", 30000),
      academia("c", "2026-09-01T12:00:00Z", 50000, "2026-11-20T12:00:00Z"),
    ], [], hoje);
    expect(m.assinantes).toBe(2);
    expect(m.mrrCentavos).toBe(50000);
    expect(m.ticketMedioCentavos).toBe(25000);
  });

  it("calcula churn do mês sobre a base do começo do mês, e o LTV a partir dele", () => {
    const m = calcularMetricas([
      academia("a", "2026-10-01T12:00:00Z", 20000),
      academia("b", "2026-10-01T12:00:00Z", 20000),
      academia("c", "2026-10-01T12:00:00Z", 20000),
      academia("d", "2026-10-01T12:00:00Z", 20000, "2026-12-05T12:00:00Z"),
      academia("e", "2026-12-02T12:00:00Z", 20000),
    ], [], hoje);
    expect(m.baseInicioMes).toBe(4);
    expect(m.canceladasNoMes).toBe(1);
    expect(m.churnMes).toBeCloseTo(0.25);
    expect(m.ltvCentavos).toBe(80000);
    expect(m.novasNoMes).toBe(1);
  });

  it("deixa churn, LTV e CAC vazios quando ainda não há dado para calcular", () => {
    const m = calcularMetricas([academia("a", "2026-12-01T12:00:00Z")], [], hoje);
    expect(m.churnMes).toBeNull();
    expect(m.ltvCentavos).toBeNull();
    expect(m.cacCentavos).toBe(0);
    expect(calcularMetricas([], [], hoje).cacCentavos).toBeNull();
  });

  it("CAC é o gasto de aquisição do mês dividido pelas academias novas no mês", () => {
    const m = calcularMetricas([
      academia("a", "2026-12-01T12:00:00Z"),
      academia("b", "2026-12-03T12:00:00Z"),
    ], [
      { mes: "2026-12-01", valor_centavos: 30000 },
      { mes: "2026-12-01", valor_centavos: 10000 },
      { mes: "2026-11-01", valor_centavos: 99999 },
    ], hoje);
    expect(m.gastoAquisicaoMesCentavos).toBe(40000);
    expect(m.cacCentavos).toBe(20000);
  });

  it("usa o fuso de São Paulo para decidir o mês", () => {
    expect(mesDe("2026-12-01T02:00:00Z")).toBe("2026-11");
    expect(mesDe("2026-12-01T04:00:00Z")).toBe("2026-12");
  });

  it("converte valores em reais para centavos", () => {
    expect(reaisParaCentavos("99")).toBe(9900);
    expect(reaisParaCentavos("R$ 1.234,56")).toBe(123456);
    expect(reaisParaCentavos("12,5")).toBe(1250);
    expect(reaisParaCentavos("abc")).toBeNull();
    expect(reaisParaCentavos("-3")).toBeNull();
  });
});
