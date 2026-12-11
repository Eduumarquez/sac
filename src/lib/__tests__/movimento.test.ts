import { describe, expect, it } from "vitest";
import { AJUSTE, Percurso, moverComColisao, proximaVelocidade, suavizarCaminho, velocidadeTeclado } from "../movimento";
import { caminho, gerarPlanta, livre } from "../planta";

const planta = gerarPlanta();

describe("movimento", () => {
  it("a curva suave nunca sai dos blocos de chão", () => {
    const rota = caminho(planta, planta.entrada, planta.centro);
    const curva = suavizarCaminho(rota);
    for (const p of curva) expect(livre(planta, { x: Math.round(p.x), y: Math.round(p.y) }), `${p.x},${p.y}`).toBe(true);
    expect(curva[0]).toEqual(rota[0]);
    expect(curva[curva.length - 1]).toEqual(rota[rota.length - 1]);
  });

  it("a curva troca os cantos retos por arcos (fica mais curta que o caminho em blocos)", () => {
    const blocos = [{ x: 0, y: 0 }, { x: 0, y: 3 }, { x: 3, y: 3 }];
    const reta = new Percurso(blocos).comprimento;
    const curva = new Percurso(suavizarCaminho(blocos)).comprimento;
    expect(curva).toBeLessThan(reta);
    expect(curva).toBeGreaterThan(reta - 0.5);
  });

  it("o perfil de velocidade começa devagar, chega à máxima e para no destino", () => {
    const percurso = 20;
    let s = 0, v = 0, t = 0, maxima = 0;
    const primeiras: number[] = [];
    while (s < percurso - 1e-3 && t < 30) {
      v = proximaVelocidade(v, percurso - s, 1 / 60);
      s = Math.min(percurso, s + v / 60);
      t += 1 / 60;
      maxima = Math.max(maxima, v);
      if (primeiras.length < 10) primeiras.push(v);
    }
    expect(primeiras[0]).toBeLessThan(0.1);
    expect(maxima).toBeCloseTo(AJUSTE.velocidadeMaxima, 1);
    expect(s).toBeCloseTo(percurso, 2);
    expect(v).toBeLessThan(0.6);
  });

  it("a colisão não deixa entrar no muro e desliza ao longo dele", () => {
    // um bloco de chão com muro à esquerda
    let de = { x: 0, y: 0 };
    for (let y = 1; y < planta.lado - 1 && !de.x; y++) for (let x = 1; x < planta.lado - 1; x++) {
      if (livre(planta, { x, y }) && !livre(planta, { x: x - 1, y })) { de = { x, y }; break; }
    }
    // tenta andar muito para a esquerda: o muro segura
    const depois = moverComColisao(planta, de, { x: -3, y: 0 });
    expect(depois.x).toBeGreaterThanOrEqual(de.x - 0.5 + AJUSTE.raioPersonagem - 1e-6);
    // e na diagonal contra o muro, continua andando na direção livre (desliza)
    const diagonal = moverComColisao(planta, de, { x: -1, y: livre(planta, { x: de.x, y: de.y + 1 }) ? 0.6 : -0.6 });
    expect(Math.abs(diagonal.y - de.y)).toBeGreaterThan(0.3);
  });

  it("no teclado, a diagonal não é mais rápida", () => {
    let v = { x: 0, y: 0 };
    for (let i = 0; i < 300; i++) v = velocidadeTeclado(v, { x: 1, y: 1 }, 1 / 60);
    expect(Math.hypot(v.x, v.y)).toBeCloseTo(AJUSTE.velocidadeMaxima, 1);
  });
});
