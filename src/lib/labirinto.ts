/**
 * O labirinto do site: um labirinto de verdade, com bifurcações e becos sem saída.
 *
 * No mito, Dédalo construiu o labirinto para que ninguém saísse dele, e Teseu só voltou
 * porque Ariadne lhe deu um fio. Aqui é igual: há muitos caminhos e muitos becos
 * (os pontos onde o aluno desiste), e o fio conhece o único caminho da entrada até o centro.
 *
 * É gerado numa grade, sempre do mesmo jeito (semente fixa), escolhendo entre algumas sementes
 * a que dá o caminho mais longo e sinuoso até o centro.
 * Coordenadas: o centro do labirinto é (0, 0); y cresce para baixo; a entrada fica embaixo.
 */

export type Ponto = { x: number; y: number };
export type Muro = [Ponto, Ponto];

export type Sala = {
  id: string;
  numeral: string;
  nome: string;
  frase: string;
  ponto: Ponto;
  /** distância percorrida no caminho até a sala */
  comprimento: number;
};

export type Labirinto = {
  /** lado de uma célula da grade (a largura do corredor) */
  u: number;
  /** células por lado */
  n: number;
  /** metade do lado do labirinto */
  meia: number;
  /** os muros, já juntados em segmentos retos */
  muros: Muro[];
  /** o caminho certo, ponto a ponto, da entrada ao centro */
  caminho: Ponto[];
  comprimento: number;
  entrada: Ponto;
  centro: Ponto;
  salas: Sala[];
  /** quantos becos sem saída o labirinto tem */
  becos: number;
  limites: { x: number; y: number; largura: number; altura: number };
};

const SALAS_BASE: Omit<Sala, "ponto" | "comprimento">[] = [
  { id: "problema", numeral: "Β΄", nome: "O problema", frase: "Ninguém cai de repente." },
  { id: "percebe", numeral: "Γ΄", nome: "Como percebe", frase: "Os sinais, antes da saída." },
  { id: "equipe", numeral: "Δ΄", nome: "A equipe", frase: "Todos seguram a outra ponta." },
  { id: "jornada", numeral: "Ε΄", nome: "90 dias", frase: "O começo decide." },
  { id: "aluno", numeral: "ΣΤ΄", nome: "O aluno", frase: "O check-in vira sinal." },
  { id: "resultado", numeral: "Ζ΄", nome: "O resultado", frase: "Quanto vale quem fica." },
];

/** Gerador de números pseudoaleatórios com semente (mulberry32): o labirinto sai sempre igual. */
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

type Grade = {
  n: number;
  /** aberto[c][d]: a célula c tem passagem na direção d (0 cima, 1 direita, 2 baixo, 3 esquerda) */
  aberto: boolean[][];
};

const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

/** Cava a grade com o "backtracker": anda ao acaso e volta quando fica sem saída. Gera muitos becos. */
function cavar(n: number, semente: number): Grade {
  const r = sorteio(semente);
  const aberto = Array.from({ length: n * n }, () => [false, false, false, false]);
  const visto = new Array(n * n).fill(false);
  const meio = Math.floor(n / 2);
  const pilha = [meio * n + meio];
  visto[pilha[0]] = true;
  while (pilha.length) {
    const c = pilha[pilha.length - 1];
    const x = c % n, y = Math.floor(c / n);
    const opcoes = [0, 1, 2, 3].filter((d) => {
      const nx = x + DX[d], ny = y + DY[d];
      return nx >= 0 && ny >= 0 && nx < n && ny < n && !visto[ny * n + nx];
    });
    if (!opcoes.length) { pilha.pop(); continue; }
    const d = opcoes[Math.floor(r() * opcoes.length)];
    const v = (y + DY[d]) * n + (x + DX[d]);
    aberto[c][d] = true;
    aberto[v][(d + 2) % 4] = true;
    visto[v] = true;
    pilha.push(v);
  }
  // o centro é uma sala de 3×3 células, sem muros por dentro
  for (let y = meio - 1; y <= meio + 1; y++) {
    for (let x = meio - 1; x <= meio + 1; x++) {
      const c = y * n + x;
      if (x < meio + 1) { aberto[c][1] = true; aberto[c + 1][3] = true; }
      if (y < meio + 1) { aberto[c][2] = true; aberto[c + n][0] = true; }
    }
  }
  // a entrada: abre o muro de baixo da célula do meio da última linha
  aberto[(n - 1) * n + meio][2] = true;
  return { n, aberto };
}

/** O caminho entre duas células (busca em largura). */
function resolver(g: Grade, de: number, ate: number): number[] {
  const { n, aberto } = g;
  const veio = new Array(n * n).fill(-1);
  veio[de] = de;
  const fila = [de];
  while (fila.length) {
    const c = fila.shift()!;
    if (c === ate) break;
    const x = c % n, y = Math.floor(c / n);
    for (let d = 0; d < 4; d++) {
      if (!aberto[c][d]) continue;
      const nx = x + DX[d], ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
      const v = ny * n + nx;
      if (veio[v] === -1) { veio[v] = c; fila.push(v); }
    }
  }
  const trilha = [ate];
  while (trilha[trilha.length - 1] !== de) trilha.push(veio[trilha[trilha.length - 1]]);
  return trilha.reverse();
}

export function gerarLabirinto(u = 60, n = 21): Labirinto {
  const meio = Math.floor(n / 2);
  const inicio = (n - 1) * n + meio;
  const alvo = meio * n + meio;

  // entre algumas sementes, fica a que dá o caminho mais longo: mais curvas até o centro
  let melhor: { g: Grade; trilha: number[] } | null = null;
  for (let s = 1; s <= 40; s++) {
    const g = cavar(n, s * 7919);
    const trilha = resolver(g, inicio, alvo);
    if (!melhor || trilha.length > melhor.trilha.length) melhor = { g, trilha };
  }
  const { g, trilha } = melhor!;

  const meia = (n / 2) * u;
  const centroDe = (c: number): Ponto => ({ x: ((c % n) - meio) * u, y: (Math.floor(c / n) - meio) * u });

  // muros: para cada célula, o de cima e o da esquerda; mais as bordas de baixo e da direita
  const horizontais: Muro[] = [];
  const verticais: Muro[] = [];
  for (let y = 0; y <= n; y++) {
    for (let x = 0; x < n; x++) {
      const fechado = y < n ? !g.aberto[y * n + x][0] : !g.aberto[(n - 1) * n + x][2];
      if (fechado) horizontais.push([{ x: x * u - meia, y: y * u - meia }, { x: (x + 1) * u - meia, y: y * u - meia }]);
    }
  }
  for (let x = 0; x <= n; x++) {
    for (let y = 0; y < n; y++) {
      const fechado = x < n ? !g.aberto[y * n + x][3] : !g.aberto[y * n + n - 1][1];
      if (fechado) verticais.push([{ x: x * u - meia, y: y * u - meia }, { x: x * u - meia, y: (y + 1) * u - meia }]);
    }
  }
  const muros = [...juntar(horizontais, "x"), ...juntar(verticais, "y")];

  // o caminho: dos pés da entrada (fora do labirinto) ao centro, passando pelo meio de cada célula
  const entrada = { x: 0, y: meia + u * 1.2 };
  const pontos = [entrada, ...trilha.map(centroDe)];
  const caminho = simplificar(pontos);
  const acumulado = comprimentos(caminho);
  const comprimento = acumulado[acumulado.length - 1];

  // as salas ficam espaçadas ao longo do caminho, sempre no meio de uma célula
  const celulas = trilha.map(centroDe);
  const acCel = comprimentos([entrada, ...celulas]).slice(1);
  const salas: Sala[] = SALAS_BASE.map((s, i) => {
    const desejado = (comprimento * (i + 1)) / (SALAS_BASE.length + 1);
    let k = 0;
    while (k < acCel.length - 1 && acCel[k] < desejado) k++;
    const ponto = celulas[k];
    return { ...s, ponto, comprimento: comprimentoAte(caminho, acumulado, ponto) };
  });

  // becos: células com uma passagem só (fora a sala do centro)
  let becos = 0;
  for (let c = 0; c < n * n; c++) if (g.aberto[c].filter(Boolean).length === 1) becos++;

  const borda = meia + u * 0.9;
  return {
    u, n, meia, muros, caminho, comprimento, entrada, centro: { x: 0, y: 0 }, salas, becos,
    limites: { x: -borda, y: -borda, largura: borda * 2, altura: borda * 2 + u * 0.6 },
  };
}

/** Junta segmentos vizinhos e alinhados num segmento só. */
function juntar(segs: Muro[], eixo: "x" | "y"): Muro[] {
  const outro = eixo === "x" ? "y" : "x";
  const ordenados = [...segs].sort((a, b) => a[0][outro] - b[0][outro] || a[0][eixo] - b[0][eixo]);
  const fora: Muro[] = [];
  for (const s of ordenados) {
    const ult = fora[fora.length - 1];
    if (ult && ult[1][outro] === s[0][outro] && Math.abs(ult[1][eixo] - s[0][eixo]) < 1e-6) ult[1] = { ...s[1] };
    else fora.push([{ ...s[0] }, { ...s[1] }]);
  }
  return fora;
}

/** Tira os pontos do meio de uma reta. */
function simplificar(pts: Ponto[]): Ponto[] {
  const out: Ponto[] = [];
  for (const p of pts) {
    const a = out[out.length - 2], b = out[out.length - 1];
    if (a && b && ((a.x === b.x && b.x === p.x) || (a.y === b.y && b.y === p.y))) out.pop();
    out.push(p);
  }
  return out;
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

/** Todos os muros num caminho SVG só. */
export function murosEmSvg(muros: Muro[]): string {
  return muros.map(([a, b]) => `M${a.x},${a.y}L${b.x},${b.y}`).join("");
}
