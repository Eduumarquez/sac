/**
 * O labirinto do site: o clássico de sete voltas (o de Creta), em versão retangular.
 *
 * Como o original, ele é unicursal: um caminho só, sem bifurcação. Quem entra percorre as voltas
 * na ordem 3, 2, 1, 4, 7, 6, 5 (a 1ª é a mais externa) e chega ao centro.
 * Todas as passagens entre voltas ficam no lado de baixo, perto da entrada, como no original,
 * onde as viradas se concentram num eixo.
 *
 * Coordenadas: o centro do labirinto é (0, 0); y cresce para baixo; a entrada fica embaixo.
 */

export type Ponto = { x: number; y: number };

export type Sala = {
  id: string;
  numeral: string;
  nome: string;
  frase: string;
  volta: number;
  ponto: Ponto;
  /** distância percorrida no caminho até a sala */
  comprimento: number;
  /** para que lado a etiqueta da sala aponta, na maquete */
  lado: "esquerda" | "direita" | "cima";
};

export type Labirinto = {
  /** distância entre duas voltas vizinhas */
  u: number;
  /** largura do corredor (menor que u: sobra a espessura da parede) */
  corredor: number;
  /** o caminho, ponto a ponto (só segmentos retos), da entrada ao centro */
  caminho: Ponto[];
  comprimento: number;
  entrada: Ponto;
  centro: Ponto;
  salas: Sala[];
  /** metade do lado do quadrado de cada volta (índice 1 a 7) */
  raio: (volta: number) => number;
  /** limites do desenho, já com a muralha */
  limites: { x: number; y: number; largura: number; altura: number };
};

/** Ordem em que o caminho percorre as voltas: a do labirinto clássico. */
export const ORDEM_DAS_VOLTAS = [3, 2, 1, 4, 7, 6, 5] as const;

const SALAS_BASE: Omit<Sala, "ponto" | "comprimento">[] = [
  { id: "problema", numeral: "Β΄", nome: "O problema", frase: "Ninguém cai de repente.", volta: 3, lado: "esquerda" },
  { id: "percebe", numeral: "Γ΄", nome: "Como percebe", frase: "Os sinais, antes da saída.", volta: 2, lado: "cima" },
  { id: "equipe", numeral: "Δ΄", nome: "A equipe", frase: "Todos seguram a outra ponta.", volta: 1, lado: "direita" },
  { id: "jornada", numeral: "Ε΄", nome: "90 dias", frase: "O começo decide.", volta: 4, lado: "cima" },
  { id: "aluno", numeral: "ΣΤ΄", nome: "O aluno", frase: "O check-in vira sinal.", volta: 7, lado: "esquerda" },
  { id: "resultado", numeral: "Ζ΄", nome: "O resultado", frase: "Quanto vale quem fica.", volta: 6, lado: "direita" },
];

/** Em que ponto de cada volta fica a sala: no meio de um dos lados, alternando. */
function pontoDaSala(volta: number, r: number): Ponto {
  switch (volta) {
    case 3: return { x: -r, y: 0 };
    case 2: return { x: 0, y: -r };
    case 1: return { x: r, y: 0 };
    case 4: return { x: 0, y: -r };
    case 7: return { x: -r, y: 0 };
    case 6: return { x: r, y: 0 };
    default: return { x: 0, y: -r };
  }
}

export function gerarLabirinto(u = 60): Labirinto {
  const raio = (volta: number) => (5 + (7 - volta)) * u;
  const r = raio;

  /**
   * Percorre uma volta inteira pelo lado de baixo: começa em x = de, sai pela esquerda (sentido horário)
   * ou pela direita (anti-horário), dá a volta e termina em x = ate, ainda embaixo.
   */
  const volta = (v: number, de: number, ate: number, sentido: "horario" | "anti"): Ponto[] => {
    const R = r(v);
    const lados =
      sentido === "horario"
        ? [{ x: -R, y: R }, { x: -R, y: -R }, { x: R, y: -R }, { x: R, y: R }]
        : [{ x: R, y: R }, { x: R, y: -R }, { x: -R, y: -R }, { x: -R, y: R }];
    return [{ x: de, y: R }, ...lados, { x: ate, y: R }];
  };

  const entrada = { x: 0, y: r(1) + 1.6 * u };
  const centro = { x: 0, y: 0 };
  const bruto: Ponto[] = [
    entrada,
    ...volta(3, 0, 2 * u, "horario"),
    ...volta(2, 2 * u, -2 * u, "anti"),
    ...volta(1, -2 * u, u, "horario"),
    ...volta(4, u, 2 * u, "horario"),
    ...volta(7, 2 * u, 4 * u, "horario"),
    ...volta(6, 4 * u, u, "anti"),
    ...volta(5, u, 3 * u, "horario"),
    { x: 3 * u, y: 0 },
    centro,
  ];

  // tira pontos repetidos e pontos no meio de uma reta
  const caminho: Ponto[] = [];
  for (const p of bruto) {
    const ult = caminho[caminho.length - 1];
    if (ult && ult.x === p.x && ult.y === p.y) continue;
    const pen = caminho[caminho.length - 2];
    if (pen && ult && ((pen.x === ult.x && ult.x === p.x) || (pen.y === ult.y && ult.y === p.y))) {
      // continua na mesma direção? então o ponto do meio sobra
      const mesmoSentido = Math.sign(ult.x - pen.x) === Math.sign(p.x - ult.x) && Math.sign(ult.y - pen.y) === Math.sign(p.y - ult.y);
      if (mesmoSentido) caminho.pop();
    }
    caminho.push(p);
  }

  const acumulado = comprimentos(caminho);
  const comprimento = acumulado[acumulado.length - 1];

  // cada sala fica na primeira passagem do caminho pelo ponto escolhido daquela volta
  const salas: Sala[] = SALAS_BASE.map((s) => {
    const ponto = pontoDaSala(s.volta, r(s.volta));
    return { ...s, ponto, comprimento: comprimentoAte(caminho, acumulado, ponto) };
  });

  const borda = r(1) + 1.1 * u;
  return {
    u,
    corredor: u * 0.78,
    caminho,
    comprimento,
    entrada,
    centro,
    salas,
    raio,
    limites: { x: -borda, y: -borda, largura: borda * 2, altura: borda * 2 + 0.6 * u },
  };
}

/** Comprimento acumulado do caminho em cada ponto. */
export function comprimentos(pts: Ponto[]): number[] {
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return acc;
}

/** Distância percorrida até o caminho passar por um ponto (que precisa estar sobre ele). */
export function comprimentoAte(pts: Ponto[], acc: number[], alvo: Ponto): number {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const dentroX = Math.min(a.x, b.x) - 1e-6 <= alvo.x && alvo.x <= Math.max(a.x, b.x) + 1e-6;
    const dentroY = Math.min(a.y, b.y) - 1e-6 <= alvo.y && alvo.y <= Math.max(a.y, b.y) + 1e-6;
    const naReta = (a.x === b.x && Math.abs(alvo.x - a.x) < 1e-6) || (a.y === b.y && Math.abs(alvo.y - a.y) < 1e-6);
    if (dentroX && dentroY && naReta) return acc[i - 1] + Math.hypot(alvo.x - a.x, alvo.y - a.y);
  }
  throw new Error(`O ponto (${alvo.x}, ${alvo.y}) não está no caminho`);
}

/** Ponto e direção do caminho a uma certa distância da entrada. */
export function pontoNoCaminho(pts: Ponto[], acc: number[], l: number): { p: Ponto; dx: number; dy: number } {
  const total = acc[acc.length - 1];
  const alvo = Math.max(0, Math.min(total, l));
  let i = 1;
  while (i < acc.length - 1 && acc[i] < alvo) i++;
  const a = pts[i - 1], b = pts[i];
  const seg = acc[i] - acc[i - 1] || 1;
  const t = (alvo - acc[i - 1]) / seg;
  return { p: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, dx: (b.x - a.x) / seg, dy: (b.y - a.y) / seg };
}

/** Caminho SVG a partir dos pontos. */
export function emSvg(pts: Ponto[]): string {
  return pts.map((p, i) => `${i ? "L" : "M"}${p.x},${p.y}`).join(" ");
}

/**
 * As duas paredes do corredor: o caminho deslocado para cada lado.
 * Como o caminho só tem ângulos retos, basta somar o deslocamento de cada segmento nos cantos.
 */
export function paredes(pts: Ponto[], largura: number): [Ponto[], Ponto[]] {
  const m = largura / 2;
  const normal = (a: Ponto, b: Ponto) => {
    const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: -(b.y - a.y) / L, y: (b.x - a.x) / L };
  };
  const lado = (s: 1 | -1): Ponto[] =>
    pts.map((p, i) => {
      const n1 = i > 0 ? normal(pts[i - 1], p) : normal(p, pts[i + 1]);
      const n2 = i < pts.length - 1 ? normal(p, pts[i + 1]) : n1;
      // no canto reto, o deslocamento é a soma das duas normais (o "miter")
      const iguais = Math.abs(n1.x - n2.x) < 1e-9 && Math.abs(n1.y - n2.y) < 1e-9;
      const nx = iguais ? n1.x : n1.x + n2.x;
      const ny = iguais ? n1.y : n1.y + n2.y;
      return { x: p.x + s * m * nx, y: p.y + s * m * ny };
    });
  return [lado(1), lado(-1)];
}

/** Volta (1 a 7) em que um ponto do caminho está, ou 0 fora delas. */
export function voltaDoPonto(p: Ponto, raio: (v: number) => number): number {
  const d = Math.max(Math.abs(p.x), Math.abs(p.y));
  for (let v = 1; v <= 7; v++) if (Math.abs(d - raio(v)) < 1e-6) return v;
  return 0;
}
