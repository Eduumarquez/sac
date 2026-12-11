/**
 * A planta do labirinto 3D da página inicial.
 *
 * O labirinto é uma grade de blocos: cada bloco é parede ou chão. Ele nasce de um labirinto
 * de verdade (com bifurcações e becos sem saída), gerado sempre igual a partir de uma semente fixa,
 * e depois recebe as salas: áreas abertas de 3×3 blocos espalhadas ao longo do caminho certo,
 * cada uma com uma parede escolhida para receber a informação (o "ponto de leitura").
 * No meio fica o centro, uma sala maior, onde está a demonstração.
 *
 * Coordenadas: bloco (x, y), com x para a direita e y para baixo. A entrada fica embaixo, no meio.
 */

export type Bloco = { x: number; y: number };
export type Direcao = "norte" | "leste" | "sul" | "oeste";

export const PASSO: Record<Direcao, Bloco> = {
  norte: { x: 0, y: -1 },
  leste: { x: 1, y: 0 },
  sul: { x: 0, y: 1 },
  oeste: { x: -1, y: 0 },
};
const DIRECOES = Object.keys(PASSO) as Direcao[];

export type SalaPlanta = {
  id: string;
  numeral: string;
  nome: string;
  /** o bloco do meio da sala */
  meio: Bloco;
  /** onde o personagem para para ler */
  leitura: Bloco;
  /** para que lado ele olha: a parede com a informação fica logo ali */
  olhar: Direcao;
};

export type Planta = {
  lado: number;
  /** parede[y][x] */
  parede: boolean[][];
  entrada: Bloco;
  centro: Bloco;
  salas: SalaPlanta[];
  /** blocos de chão com uma saída só (fora das salas): os becos */
  becos: Bloco[];
};

const SALAS: Omit<SalaPlanta, "meio" | "leitura" | "olhar">[] = [
  { id: "problema", numeral: "Β΄", nome: "O problema" },
  { id: "percebe", numeral: "Γ΄", nome: "Como percebe" },
  { id: "equipe", numeral: "Δ΄", nome: "A equipe" },
  { id: "jornada", numeral: "Ε΄", nome: "Os primeiros 90 dias" },
  { id: "aluno", numeral: "ΣΤ΄", nome: "O aluno" },
  { id: "resultado", numeral: "Ζ΄", nome: "O resultado" },
];

/** Sorteio com semente (mulberry32): a planta sai sempre igual. */
function sorteio(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const chave = (b: Bloco) => `${b.x},${b.y}`;

export function livre(p: Planta, b: Bloco): boolean {
  return b.y >= 0 && b.y < p.lado && b.x >= 0 && b.x < p.lado && !p.parede[b.y][b.x];
}

export function vizinhos(p: Planta, b: Bloco): Bloco[] {
  return DIRECOES.map((d) => ({ x: b.x + PASSO[d].x, y: b.y + PASSO[d].y })).filter((v) => livre(p, v));
}

/** Caminho mais curto entre dois blocos de chão (busca em largura; todos os passos custam igual). */
export function caminho(p: Planta, de: Bloco, ate: Bloco): Bloco[] {
  if (!livre(p, de) || !livre(p, ate)) return [];
  const veio = new Map<string, string>([[chave(de), ""]]);
  const fila: Bloco[] = [de];
  while (fila.length) {
    const b = fila.shift()!;
    if (b.x === ate.x && b.y === ate.y) break;
    for (const v of vizinhos(p, b)) {
      const k = chave(v);
      if (!veio.has(k)) { veio.set(k, chave(b)); fila.push(v); }
    }
  }
  if (!veio.has(chave(ate))) return [];
  const trilha: Bloco[] = [];
  let k = chave(ate);
  while (k) {
    const [x, y] = k.split(",").map(Number);
    trilha.push({ x, y });
    k = veio.get(k)!;
  }
  return trilha.reverse();
}

/** Monta a planta. `celulas` é o tamanho do labirinto em células (o lado em blocos é 2n+1). */
export function gerarPlanta(celulas = 9, semente = 7): Planta {
  const n = celulas;
  const lado = 2 * n + 1;
  const r = sorteio(semente);
  const parede = Array.from({ length: lado }, () => new Array<boolean>(lado).fill(true));
  const abrir = (x: number, y: number) => { if (x > 0 && y > 0 && x < lado - 1 && y < lado - 1) parede[y][x] = false; };

  // 1. labirinto de verdade: anda ao acaso e volta quando fica sem saída (cria muitos becos)
  const meio = Math.floor(n / 2);
  const visto = new Set<string>();
  const pilha: Bloco[] = [{ x: meio, y: meio }];
  visto.add(chave(pilha[0]));
  abrir(2 * meio + 1, 2 * meio + 1);
  while (pilha.length) {
    const c = pilha[pilha.length - 1];
    const opcoes = DIRECOES.filter((d) => {
      const v = { x: c.x + PASSO[d].x, y: c.y + PASSO[d].y };
      return v.x >= 0 && v.y >= 0 && v.x < n && v.y < n && !visto.has(chave(v));
    });
    if (!opcoes.length) { pilha.pop(); continue; }
    const d = opcoes[Math.floor(r() * opcoes.length)];
    const v = { x: c.x + PASSO[d].x, y: c.y + PASSO[d].y };
    abrir(2 * c.x + 1 + PASSO[d].x, 2 * c.y + 1 + PASSO[d].y);
    abrir(2 * v.x + 1, 2 * v.y + 1);
    visto.add(chave(v));
    pilha.push(v);
  }

  // 2. o centro: uma sala de 5×5 blocos no meio
  const cb = 2 * meio + 1;
  for (let y = cb - 2; y <= cb + 2; y++) for (let x = cb - 2; x <= cb + 2; x++) abrir(x, y);
  const centro = { x: cb, y: cb };

  // 3. a entrada: abre a borda de baixo, no meio
  const entrada = { x: cb, y: lado - 1 };
  parede[lado - 1][cb] = false;

  // 4. menos becos: um labirinto compacto, com becos suficientes para errar, mas sem cansar.
  //    Abre a parede de alguns becos (escolhidos ao acaso) até sobrarem poucos.
  const p0: Planta = { lado, parede, entrada, centro, salas: [], becos: [] };
  const ehBeco = (b: Bloco) => vizinhos(p0, b).length === 1 && !(b.x === entrada.x && b.y === entrada.y);
  for (let volta = 0; volta < 200; volta++) {
    const becos: Bloco[] = [];
    for (let y = 1; y < lado - 1; y += 2) for (let x = 1; x < lado - 1; x += 2) if (!parede[y][x] && ehBeco({ x, y })) becos.push({ x, y });
    if (becos.length <= 8) break;
    const b = becos[Math.floor(r() * becos.length)];
    const paredes = DIRECOES.filter((d) => {
      const m = { x: b.x + PASSO[d].x, y: b.y + PASSO[d].y };
      const alem = { x: b.x + 2 * PASSO[d].x, y: b.y + 2 * PASSO[d].y };
      return parede[m.y]?.[m.x] && alem.x > 0 && alem.y > 0 && alem.x < lado - 1 && alem.y < lado - 1;
    });
    if (paredes.length) {
      const d = paredes[Math.floor(r() * paredes.length)];
      abrir(b.x + PASSO[d].x, b.y + PASSO[d].y);
    }
  }

  // 5. as salas: áreas abertas espalhadas pelo labirinto.
  //    Cada sala tem 3×3 blocos, menos um lado, que fica fechado: é a parede onde a informação é pintada.
  //    O lado escolhido é um em que a célula já não tinha passagem, para não cortar o labirinto.
  // todas as células, da mais perto à mais longe da entrada (andando): as salas se espalham pelo labirinto,
  // não só pelo caminho até o centro, porque a exploração é livre
  const distancia = new Map<string, number>([[chave(entrada), 0]]);
  const fila: Bloco[] = [entrada];
  while (fila.length) {
    const b = fila.shift()!;
    for (const v of vizinhos(p0, b)) if (!distancia.has(chave(v))) { distancia.set(chave(v), distancia.get(chave(b))! + 1); fila.push(v); }
  }
  const trilha = [...distancia.keys()]
    .map((k) => { const [x, y] = k.split(",").map(Number); return { x, y }; })
    .filter((b) => b.x % 2 === 1 && b.y % 2 === 1)
    .sort((a, b) => distancia.get(chave(a))! - distancia.get(chave(b))!);
  const ladoFechado = (m: Bloco): Direcao | undefined =>
    (["norte", "leste", "oeste", "sul"] as Direcao[]).find((d) => parede[m.y + PASSO[d].y][m.x + PASSO[d].x]);
  const usadas: Bloco[] = [];
  const salas: SalaPlanta[] = [];
  SALAS.forEach((s, i) => {
    // longe da borda, do centro e das outras salas, e com um lado fechado para a parede de leitura
    const cabe = (b: Bloco) =>
      b.x >= 3 && b.y >= 3 && b.x <= lado - 4 && b.y <= lado - 4 &&
      Math.max(Math.abs(b.x - centro.x), Math.abs(b.y - centro.y)) > 4 &&
      usadas.every((u) => Math.max(Math.abs(u.x - b.x), Math.abs(u.y - b.y)) > 4) &&
      ladoFechado(b) !== undefined;
    // procura a partir do ponto ideal do caminho; se não couber, segue adiante e depois volta ao início
    const ideal = Math.round((i * trilha.length) / SALAS.length);
    const ordem = [...trilha.slice(ideal), ...trilha.slice(0, ideal)];
    const m = ordem.find(cabe);
    if (!m) return;
    const d = ladoFechado(m)!;
    usadas.push(m);
    for (let y = m.y - 1; y <= m.y + 1; y++) {
      for (let x = m.x - 1; x <= m.x + 1; x++) {
        const doLadoFechado = (PASSO[d].x !== 0 && x === m.x + PASSO[d].x) || (PASSO[d].y !== 0 && y === m.y + PASSO[d].y);
        if (!doLadoFechado) abrir(x, y);
      }
    }
    salas.push({ ...s, meio: m, leitura: m, olhar: d });
  });
  // a ordem das salas segue a distância a partir da entrada
  const posicao = (b: Bloco) => trilha.findIndex((t) => t.x === b.x && t.y === b.y);
  const ordemFinal = [...salas].sort((a, b) => posicao(a.meio) - posicao(b.meio));
  salas.splice(0, salas.length, ...ordemFinal.map((sala, i) => ({ ...sala, ...SALAS[i] })));

  const planta: Planta = { lado, parede, entrada, centro, salas, becos: [] };
  const naSala = (b: Bloco) =>
    salas.some((s) => Math.abs(b.x - s.meio.x) <= 1 && Math.abs(b.y - s.meio.y) <= 1) ||
    (Math.abs(b.x - centro.x) <= 2 && Math.abs(b.y - centro.y) <= 2);
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    const b = { x, y };
    if (livre(planta, b) && !naSala(b) && vizinhos(planta, b).length === 1 && !(x === entrada.x && y === entrada.y)) planta.becos.push(b);
  }
  return planta;
}
