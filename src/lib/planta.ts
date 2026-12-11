/**
 * A planta do labirinto 3D da página inicial.
 *
 * Um labirinto de verdade e enorme, como o de Dédalo: bifurcações, becos sem saída e alguns laços.
 * É gerado sempre igual (semente fixa). A visita é guiada: as câmaras ficam ao longo do caminho
 * da entrada até o centro, e o resto do labirinto continua lá, para quem quiser se perder.
 *
 * Cada câmara tem 5×5 blocos, colunas na entrada, duas tochas e uma parede inteira para a
 * informação (o "ponto de leitura"). O centro é uma câmara maior, de 9×9.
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
  /** o bloco do meio da câmara */
  meio: Bloco;
  /** onde o personagem para para ler */
  leitura: Bloco;
  /** para que lado ele olha: a parede com a informação fica logo ali */
  olhar: Direcao;
};

/** Uma tocha presa num muro (`bloco`), virada para o chão livre na direção `virada`. */
export type Tocha = { bloco: Bloco; virada: Direcao };

export type Planta = {
  lado: number;
  /** parede[y][x]: bloqueia a passagem (muros e colunas) */
  parede: boolean[][];
  /** blocos que são colunas (bloqueiam, mas são desenhados como coluna, não como muro) */
  colunas: Bloco[];
  entrada: Bloco;
  centro: Bloco;
  salas: SalaPlanta[];
  tochas: Tocha[];
  /** blocos de chão com uma saída só (fora das câmaras): os becos */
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
export function sorteio(semente: number) {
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
const soma = (b: Bloco, d: Direcao, n = 1): Bloco => ({ x: b.x + PASSO[d].x * n, y: b.y + PASSO[d].y * n });
const lateral = (d: Direcao): Bloco => (PASSO[d].x === 0 ? { x: 1, y: 0 } : { x: 0, y: 1 });
const oposta: Record<Direcao, Direcao> = { norte: "sul", sul: "norte", leste: "oeste", oeste: "leste" };

export function livre(p: Pick<Planta, "lado" | "parede">, b: Bloco): boolean {
  return b.y >= 0 && b.y < p.lado && b.x >= 0 && b.x < p.lado && !p.parede[b.y][b.x];
}

export function vizinhos(p: Pick<Planta, "lado" | "parede">, b: Bloco): Bloco[] {
  return DIRECOES.map((d) => soma(b, d)).filter((v) => livre(p, v));
}

/** Distância (em passos) de um bloco a todos os blocos alcançáveis. */
export function distancias(p: Pick<Planta, "lado" | "parede">, de: Bloco): Map<string, number> {
  const dist = new Map<string, number>([[chave(de), 0]]);
  const fila: Bloco[] = [de];
  for (let i = 0; i < fila.length; i++) {
    const b = fila[i];
    for (const v of vizinhos(p, b)) if (!dist.has(chave(v))) { dist.set(chave(v), dist.get(chave(b))! + 1); fila.push(v); }
  }
  return dist;
}

/** Caminho mais curto entre dois blocos de chão (busca em largura; todos os passos custam igual). */
export function caminho(p: Pick<Planta, "lado" | "parede">, de: Bloco, ate: Bloco): Bloco[] {
  if (!livre(p, de) || !livre(p, ate)) return [];
  const veio = new Map<string, string>([[chave(de), ""]]);
  const fila: Bloco[] = [de];
  for (let i = 0; i < fila.length; i++) {
    const b = fila[i];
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
export function gerarPlanta(celulas = 31, semente = 11): Planta {
  const n = celulas;
  const lado = 2 * n + 1;
  const r = sorteio(semente);
  const parede = Array.from({ length: lado }, () => new Array<boolean>(lado).fill(true));
  const dentro = (b: Bloco) => b.x > 0 && b.y > 0 && b.x < lado - 1 && b.y < lado - 1;
  const abrir = (b: Bloco) => { if (dentro(b)) parede[b.y][b.x] = false; };
  const fechar = (b: Bloco) => { if (b.x >= 0 && b.y >= 0 && b.x < lado && b.y < lado) parede[b.y][b.x] = true; };
  const p0 = { lado, parede };

  // 1. labirinto de verdade: anda ao acaso e volta quando fica sem saída (cria muitos becos)
  const meio = Math.floor(n / 2);
  const visto = new Set<string>();
  const pilha: Bloco[] = [{ x: meio, y: meio }];
  visto.add(chave(pilha[0]));
  abrir({ x: 2 * meio + 1, y: 2 * meio + 1 });
  while (pilha.length) {
    const c = pilha[pilha.length - 1];
    const opcoes = DIRECOES.filter((d) => {
      const v = soma(c, d);
      return v.x >= 0 && v.y >= 0 && v.x < n && v.y < n && !visto.has(chave(v));
    });
    if (!opcoes.length) { pilha.pop(); continue; }
    const d = opcoes[Math.floor(r() * opcoes.length)];
    const v = soma(c, d);
    abrir({ x: 2 * c.x + 1 + PASSO[d].x, y: 2 * c.y + 1 + PASSO[d].y });
    abrir({ x: 2 * v.x + 1, y: 2 * v.y + 1 });
    visto.add(chave(v));
    pilha.push(v);
  }

  // 2. alguns laços: abre a parede de metade dos becos (continua com dezenas de becos)
  for (let y = 1; y < lado - 1; y += 2) {
    for (let x = 1; x < lado - 1; x += 2) {
      const b = { x, y };
      if (vizinhos(p0, b).length !== 1 || r() < 0.5) continue;
      const fechadas = DIRECOES.filter((d) => parede[soma(b, d).y][soma(b, d).x] && dentro(soma(b, d, 2)));
      if (fechadas.length) abrir(soma(b, fechadas[Math.floor(r() * fechadas.length)]));
    }
  }

  // 3. o centro: câmara de 9×9 no meio, com colunas
  const cb = 2 * meio + 1;
  const centro = { x: cb, y: cb };
  for (let y = cb - 4; y <= cb + 4; y++) for (let x = cb - 4; x <= cb + 4; x++) abrir({ x, y });
  const colunas: Bloco[] = [];
  for (const [dx, dy] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) colunas.push({ x: cb + dx, y: cb + dy });

  // 4. a entrada: abre a borda de baixo, no meio
  const entrada = { x: cb, y: lado - 1 };
  parede[lado - 1][cb] = false;

  // 5. as câmaras: ao longo do caminho da entrada até o centro, espaçadas
  const rota = caminho(p0, entrada, centro).filter((b) => b.x % 2 === 1 && b.y % 2 === 1);
  const distEntrada = distancias(p0, entrada);
  const usadas: Bloco[] = [];
  const salas: SalaPlanta[] = [];
  const cabe = (b: Bloco) =>
    b.x >= 5 && b.y >= 5 && b.x <= lado - 6 && b.y <= lado - 6 &&
    Math.max(Math.abs(b.x - cb), Math.abs(b.y - cb)) > 8 &&
    usadas.every((u) => Math.max(Math.abs(u.x - b.x), Math.abs(u.y - b.y)) > 7);
  SALAS.forEach((s, i) => {
    const ideal = Math.round(((i + 1) * rota.length) / (SALAS.length + 1));
    // de preferência no próprio caminho; se não couber, nas células perto dele
    const candidatas = [...rota.slice(ideal), ...rota.slice(0, ideal)];
    let m = candidatas.find(cabe);
    if (!m) {
      const perto = [...distEntrada.keys()]
        .map((k) => { const [x, y] = k.split(",").map(Number); return { x, y }; })
        .filter((b) => b.x % 2 === 1 && b.y % 2 === 1)
        .sort((a, b) => Math.abs(distEntrada.get(chave(a))! - (i + 1) * 30) - Math.abs(distEntrada.get(chave(b))! - (i + 1) * 30));
      m = perto.find(cabe);
    }
    if (!m) return;
    usadas.push(m);
    salas.push({ ...s, meio: m, leitura: m, olhar: "norte" });
  });

  const naLeitura = (w: Bloco) => salas.some((s) => {
    const d = PASSO[s.olhar];
    const linha = { x: s.meio.x + d.x * 2, y: s.meio.y + d.y * 2 };
    return d.x === 0 ? w.y === linha.y && Math.abs(w.x - linha.x) <= 2 : w.x === linha.x && Math.abs(w.y - linha.y) <= 2;
  });

  for (const s of salas) {
    const m = s.meio;
    // abre 5×5
    for (let y = m.y - 2; y <= m.y + 2; y++) for (let x = m.x - 2; x <= m.x + 2; x++) abrir({ x, y });
    // a parede de leitura: o lado pelo qual a câmara menos se liga ao resto (menos passagens no anel em volta)
    const passagens = (d: Direcao) => [-2, -1, 0, 1, 2].filter((t) => !parede[m.y + PASSO[d].y * 3 + lateral(d).y * t]?.[m.x + PASSO[d].x * 3 + lateral(d).x * t]).length;
    const d = [...DIRECOES].sort((a, b) => passagens(a) - passagens(b) || DIRECOES.indexOf(a) - DIRECOES.indexOf(b))[0];
    s.olhar = d;
    s.leitura = soma(m, d);
    // fecha o lado inteiro (5 blocos): é ali que a informação será pintada
    for (let t = -2; t <= 2; t++) fechar({ x: m.x + PASSO[d].x * 2 + lateral(d).x * t, y: m.y + PASSO[d].y * 2 + lateral(d).y * t });
    // colunas nos dois cantos do lado oposto à parede de leitura, emoldurando a entrada da câmara
    const o = oposta[d];
    for (const t of [-2, 2]) colunas.push({ x: m.x + PASSO[o].x * 2 + lateral(d).x * t, y: m.y + PASSO[o].y * 2 + lateral(d).y * t });
  }
  for (const c of colunas) fechar(c);

  // 6. conserta a ligação: se fechar paredes isolou algum pedaço, abre uma passagem para ele
  for (let volta = 0; volta < 400; volta++) {
    const alcance = distancias(p0, entrada);
    let isolado: Bloco | null = null;
    for (let y = 1; y < lado - 1 && !isolado; y++) for (let x = 1; x < lado - 1 && !isolado; x++) if (!parede[y][x] && !alcance.has(chave({ x, y }))) isolado = { x, y };
    if (!isolado) break;
    const pedaco = distancias(p0, isolado);
    let aberto = false;
    for (const k of pedaco.keys()) {
      const [x, y] = k.split(",").map(Number);
      for (const d of DIRECOES) {
        const w = soma({ x, y }, d), alem = soma({ x, y }, d, 2);
        const ehColuna = colunas.some((c) => c.x === w.x && c.y === w.y);
        if (dentro(w) && parede[w.y][w.x] && !ehColuna && !naLeitura(w) && alcance.has(chave(alem))) { abrir(w); aberto = true; break; }
      }
      if (aberto) break;
    }
    // sem como ligar: o pedaço vira muro
    if (!aberto) for (const k of pedaco.keys()) { const [x, y] = k.split(",").map(Number); parede[y][x] = true; }
  }

  // 7. tochas: duas em cada câmara (nas pontas da parede de leitura), no centro e de tempos em tempos no caminho
  const tochas: Tocha[] = [];
  const temTocha = new Set<string>();
  const porTocha = (b: Bloco, virada: Direcao) => {
    if (temTocha.has(chave(b)) || !parede[b.y]?.[b.x] || !livre(p0, soma(b, virada))) return;
    temTocha.add(chave(b));
    tochas.push({ bloco: b, virada });
  };
  for (const s of salas) {
    const lat = lateral(s.olhar);
    for (const t of [-2, 2]) porTocha({ x: s.meio.x + PASSO[s.olhar].x * 2 + lat.x * t, y: s.meio.y + PASSO[s.olhar].y * 2 + lat.y * t }, oposta[s.olhar]);
  }
  for (const d of DIRECOES) {
    // nas paredes do centro, onde houver muro
    for (const t of [-2, 2]) porTocha({ x: cb + PASSO[d].x * 5 + lateral(d).x * t, y: cb + PASSO[d].y * 5 + lateral(d).y * t }, oposta[d]);
  }
  const trilhaCompleta = caminho(p0, entrada, centro);
  for (let i = 6; i < trilhaCompleta.length - 6; i += 11) {
    const b = trilhaCompleta[i];
    const d = DIRECOES.find((dd) => parede[soma(b, dd).y]?.[soma(b, dd).x] && dentro(soma(b, dd)));
    if (d) porTocha(soma(b, d), oposta[d]);
  }
  // e algumas espalhadas pelo labirinto, para o tamanho aparecer no escuro
  for (let i = 0; i < 70; i++) {
    const b = { x: 1 + 2 * Math.floor(r() * n), y: 1 + 2 * Math.floor(r() * n) };
    if (parede[b.y][b.x]) continue;
    const d = DIRECOES.find((dd) => parede[soma(b, dd).y]?.[soma(b, dd).x] && dentro(soma(b, dd)));
    if (d) porTocha(soma(b, d), oposta[d]);
  }

  const planta: Planta = { lado, parede, colunas, entrada, centro, salas, tochas, becos: [] };
  const naCamara = (b: Bloco) =>
    salas.some((s) => Math.abs(b.x - s.meio.x) <= 2 && Math.abs(b.y - s.meio.y) <= 2) ||
    (Math.abs(b.x - cb) <= 4 && Math.abs(b.y - cb) <= 4);
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    const b = { x, y };
    if (livre(planta, b) && !naCamara(b) && vizinhos(planta, b).length === 1 && !(x === entrada.x && y === entrada.y)) planta.becos.push(b);
  }
  return planta;
}

/** Número estável de 0 a 1 para um bloco (para variar texturas e detalhes sem sortear de novo). */
export function hashBloco(b: Bloco): number {
  let h = Math.imul(b.x * 374761393 + b.y * 668265263, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
