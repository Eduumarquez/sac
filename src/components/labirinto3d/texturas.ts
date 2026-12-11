import * as THREE from "three";
import { sorteio } from "@/lib/planta";

/**
 * Texturas geradas em código (canvas): nada baixado de fora, nenhum problema de licença.
 *
 * A referência é Cnossos, em Creta: blocos de pedra em fiadas, cor de barro, terracota e ocre,
 * juntas escuras, desgaste e manchas. Algumas paredes têm o friso de greca gravado; outras,
 * um símbolo (o machado duplo, labrys; uma espiral; uma letra grega) ou um resto de afresco ocre.
 */

export type VarianteParede = "lisaA" | "lisaB" | "greca" | "simbolo";

const cache = new Map<string, THREE.Texture>();

function canvas(l: number, a: number) {
  const c = document.createElement("canvas");
  c.width = l; c.height = a;
  return { c, g: c.getContext("2d")! };
}

function textura(c: HTMLCanvasElement, cor = true) {
  const t = new THREE.CanvasTexture(c);
  if (cor) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Ruído granulado por cima de tudo, para tirar o aspecto "liso de computador". */
function granular(g: CanvasRenderingContext2D, l: number, a: number, r: () => number, forca: number) {
  const img = g.getImageData(0, 0, l, a);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * forca;
    img.data[i] += n; img.data[i + 1] += n * 0.9; img.data[i + 2] += n * 0.8;
  }
  g.putImageData(img, 0, 0);
}

/** Manchas de sujeira e umidade, mais fortes embaixo (onde a parede encontra o chão). */
function manchar(g: CanvasRenderingContext2D, l: number, a: number, r: () => number, n: number) {
  for (let i = 0; i < n; i++) {
    const x = r() * l, y = a * (0.35 + r() * 0.75), raio = 20 + r() * 90;
    const grad = g.createRadialGradient(x, y, 0, x, y, raio);
    grad.addColorStop(0, `rgba(30,16,8,${0.12 + r() * 0.18})`);
    grad.addColorStop(1, "rgba(30,16,8,0)");
    g.fillStyle = grad;
    g.fillRect(x - raio, y - raio, raio * 2, raio * 2);
  }
}

const TONS = ["#9b5a35", "#a8673d", "#8e4f2e", "#b27448", "#94583a", "#a15f34", "#875033"];

/**
 * A face de um bloco de muro: pedras em fiadas de alturas irregulares, juntas escuras e bordas gastas.
 * Devolve a cor e um mapa de relevo (as juntas fundas, as pedras salientes), para a luz da tocha pegar.
 */
export function texturaParede(variante: VarianteParede): { cor: THREE.Texture; relevo: THREE.Texture } {
  const k = `parede-${variante}`;
  if (cache.has(k)) return { cor: cache.get(k)!, relevo: cache.get(k + "-relevo")! };
  const L = 256, A = 416; // proporção de um bloco de 1 × 1,6
  const r = sorteio(variante.length * 977 + 31);
  const { c, g } = canvas(L, A);
  const rel = canvas(L, A);
  g.fillStyle = "#5a3220"; g.fillRect(0, 0, L, A); // a cor da junta
  rel.g.fillStyle = "#202020"; rel.g.fillRect(0, 0, L, A);

  // fiadas de pedras
  let y = 0;
  let fiada = 0;
  while (y < A) {
    const h = Math.min(A - y, 44 + Math.floor(r() * 40));
    let x = fiada % 2 ? -Math.floor(r() * 60) : 0;
    while (x < L) {
      const w = 70 + Math.floor(r() * 90);
      const tom = TONS[Math.floor(r() * TONS.length)];
      const j = 3; // espessura da junta
      g.fillStyle = tom;
      g.beginPath();
      // cantos levemente gastos
      const x0 = x + j, y0 = y + j, x1 = x + w - j, y1 = y + h - j, q = 3 + r() * 4;
      g.moveTo(x0 + q, y0); g.lineTo(x1 - q, y0); g.quadraticCurveTo(x1, y0, x1, y0 + q);
      g.lineTo(x1, y1 - q); g.quadraticCurveTo(x1, y1, x1 - q, y1); g.lineTo(x0 + q, y1);
      g.quadraticCurveTo(x0, y1, x0, y1 - q); g.lineTo(x0, y0 + q); g.quadraticCurveTo(x0, y0, x0 + q, y0);
      g.fill();
      // luz de cima e sombra embaixo em cada pedra (volume)
      const grad = g.createLinearGradient(0, y0, 0, y1);
      grad.addColorStop(0, "rgba(255,220,170,0.10)");
      grad.addColorStop(1, "rgba(0,0,0,0.18)");
      g.fillStyle = grad; g.fill();
      rel.g.fillStyle = `rgb(${190 + r() * 50},${190 + r() * 50},${190 + r() * 50})`;
      rel.g.fillRect(x0, y0, x1 - x0, y1 - y0);
      // lascas e rachaduras
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = `rgba(40,20,10,${0.2 + r() * 0.3})`;
        g.lineWidth = 0.8 + r();
        g.beginPath();
        let px = x0 + r() * (x1 - x0), py = y0 + r() * (y1 - y0);
        g.moveTo(px, py);
        for (let s = 0; s < 3; s++) { px += (r() - 0.5) * 18; py += (r() - 0.5) * 12; g.lineTo(px, py); }
        g.stroke();
      }
      x += w;
    }
    y += h;
    fiada++;
  }

  if (variante === "greca") {
    // friso de greca gravado numa faixa, a um terço da altura
    const fy = A * 0.28, fh = 34;
    g.fillStyle = "rgba(70,36,20,0.55)"; g.fillRect(0, fy, L, fh);
    g.strokeStyle = "rgba(225,180,120,0.55)"; g.lineWidth = 3;
    const u = 16;
    g.beginPath();
    for (let x = -u; x < L + u; x += u * 2) {
      const b = fy + fh - 6, t = fy + 6;
      g.moveTo(x, b); g.lineTo(x + u * 1.5, b); g.lineTo(x + u * 1.5, t); g.lineTo(x + u * 0.5, t); g.lineTo(x + u * 0.5, b - 10); g.lineTo(x + u, b - 10);
    }
    g.stroke();
    rel.g.fillStyle = "#606060"; rel.g.fillRect(0, fy, L, fh);
  }
  if (variante === "simbolo") {
    const escolha = Math.floor(r() * 4);
    const cx = L / 2, cy = A * 0.4;
    g.strokeStyle = "rgba(60,28,14,0.75)"; g.fillStyle = "rgba(60,28,14,0.65)"; g.lineWidth = 5; g.lineCap = "round";
    if (escolha === 0) {
      // labrys: o machado duplo de Creta
      g.beginPath(); g.moveTo(cx, cy - 60); g.lineTo(cx, cy + 70); g.stroke();
      for (const s of [-1, 1]) {
        g.beginPath(); g.moveTo(cx, cy - 30); g.quadraticCurveTo(cx + s * 70, cy - 70, cx + s * 58, cy); g.quadraticCurveTo(cx + s * 70, cy + 40, cx, cy + 20); g.closePath(); g.fill();
      }
    } else if (escolha === 1) {
      // espiral minoica
      g.beginPath();
      for (let t = 0; t < 26; t += 0.1) { const rr = 3 + t * 2.3; const px = cx + Math.cos(t) * rr, py = cy + Math.sin(t) * rr; if (t === 0) g.moveTo(px, py); else g.lineTo(px, py); }
      g.stroke();
    } else if (escolha === 2) {
      // uma letra grega gravada
      g.font = "bold 120px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(["Α", "Ω", "Δ", "Μ"][Math.floor(r() * 4)], cx, cy);
    } else {
      // resto de afresco em ocre vermelho, descascado
      g.fillStyle = "rgba(170,60,30,0.55)";
      g.beginPath(); g.moveTo(20, cy - 70); g.lineTo(L - 30, cy - 80); g.lineTo(L - 50, cy + 60); g.lineTo(40, cy + 80); g.closePath(); g.fill();
      g.strokeStyle = "rgba(30,20,60,0.5)"; g.lineWidth = 4;
      g.beginPath(); for (let x = 30; x < L - 40; x += 6) g.lineTo(x, cy + Math.sin(x / 14) * 18); g.stroke();
    }
  }
  manchar(g, L, A, r, 14);
  granular(g, L, A, r, 22);
  const cor = textura(c), relevo = textura(rel.c, false);
  cache.set(k, cor); cache.set(k + "-relevo", relevo);
  return { cor, relevo };
}

/** O topo dos muros: pedra gasta, mais clara e lisa. */
export function texturaTopo() {
  const k = "topo";
  if (cache.has(k)) return cache.get(k)!;
  const r = sorteio(5);
  const { c, g } = canvas(128, 128);
  g.fillStyle = "#7c4a2c"; g.fillRect(0, 0, 128, 128);
  manchar(g, 128, 128, r, 6);
  granular(g, 128, 128, r, 26);
  const t = textura(c);
  cache.set(k, t);
  return t;
}

/** O chão dos corredores: lajes de pedra quente, com poeira. Repete pelo labirinto todo. */
export function texturaChao() {
  const k = "chao";
  if (cache.has(k)) return cache.get(k)!;
  const r = sorteio(17);
  const L = 512;
  const { c, g } = canvas(L, L);
  g.fillStyle = "#2e1d13"; g.fillRect(0, 0, L, L);
  // lajes irregulares em grade solta
  const n = 4;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const s = L / n, x = i * s + 3, y = j * s + 3;
    const tom = 60 + r() * 22;
    g.fillStyle = `rgb(${tom + 32},${tom + 6},${tom - 16})`;
    g.fillRect(x, y, s - 6, s - 6);
  }
  manchar(g, L, L, r, 30);
  granular(g, L, L, r, 30);
  const t = textura(c);
  cache.set(k, t);
  return t;
}

/** Mosaico de terracota para o chão das câmaras, com uma borda de greca. */
export function texturaMosaico(centro = false) {
  const k = `mosaico-${centro}`;
  if (cache.has(k)) return cache.get(k)!;
  const r = sorteio(centro ? 99 : 41);
  const L = 512;
  const { c, g } = canvas(L, L);
  g.fillStyle = "#3a2216"; g.fillRect(0, 0, L, L);
  const t = 16;
  for (let x = 0; x < L; x += t) for (let y = 0; y < L; y += t) {
    const v = r();
    g.fillStyle = v < 0.5 ? "#8a4a2a" : v < 0.8 ? "#9c5a33" : "#6e3a22";
    g.fillRect(x + 1, y + 1, t - 2, t - 2);
  }
  // borda de greca em tons escuros
  g.strokeStyle = "#2a160c"; g.lineWidth = 6;
  g.strokeRect(18, 18, L - 36, L - 36);
  g.strokeStyle = "#d39a5a"; g.lineWidth = 3;
  const u = 22;
  g.beginPath();
  for (let x = 30; x < L - 40; x += u * 2) { g.moveTo(x, 44); g.lineTo(x + u * 1.5, 44); g.lineTo(x + u * 1.5, 28); g.lineTo(x + u * 0.5, 28); g.lineTo(x + u * 0.5, 38); }
  g.stroke();
  if (centro) {
    // no centro, um disco com raios: o ponto de chegada
    g.strokeStyle = "rgba(242,181,68,0.85)"; g.lineWidth = 5;
    g.beginPath(); g.arc(L / 2, L / 2, L * 0.28, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(L / 2, L / 2, L * 0.12, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.beginPath(); g.moveTo(L / 2 + Math.cos(a) * L * 0.12, L / 2 + Math.sin(a) * L * 0.12); g.lineTo(L / 2 + Math.cos(a) * L * 0.28, L / 2 + Math.sin(a) * L * 0.28); g.stroke(); }
  }
  manchar(g, L, L, r, 18);
  granular(g, L, L, r, 20);
  const tx = textura(c);
  cache.set(k, tx);
  return tx;
}

/** O novelo: fios dourados enrolados em várias direções. */
export function texturaNovelo() {
  const k = "novelo";
  if (cache.has(k)) return cache.get(k)!;
  const r = sorteio(3);
  const { c, g } = canvas(256, 128);
  g.fillStyle = "#b07a14"; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = r() < 0.5 ? "#f2b544" : "#ffd987";
    g.lineWidth = 2 + r() * 2;
    g.beginPath();
    const y0 = r() * 128, inc = (r() - 0.5) * 1.2;
    for (let x = 0; x <= 256; x += 8) g.lineTo(x, y0 + x * inc + Math.sin(x / 20 + i) * 3);
    g.stroke();
  }
  const t = textura(c);
  cache.set(k, t);
  return t;
}

/** Chama e brilho: um degradê radial, usado em sprites com mistura aditiva. */
export function texturaBrilho(cor = "255,170,80") {
  const k = `brilho-${cor}`;
  if (cache.has(k)) return cache.get(k)!;
  const { c, g } = canvas(128, 128);
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, `rgba(${cor},1)`);
  grad.addColorStop(0.25, `rgba(${cor},0.65)`);
  grad.addColorStop(1, `rgba(${cor},0)`);
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set(k, t);
  return t;
}

/**
 * Texto pintado a tinta azul na pedra (provisório desta fase: o numeral e o nome da câmara).
 * Fundo transparente; o traço tem falhas e escorridos, como tinta passada à mão.
 */
export function texturaTinta(numeral: string, nome: string) {
  const L = 1024, A = 420;
  const r = sorteio(numeral.charCodeAt(0) * 13);
  const { c, g } = canvas(L, A);
  g.textAlign = "center";
  g.textBaseline = "middle";
  const pintar = (texto: string, fonte: string, y: number) => {
    g.font = fonte;
    // várias passadas com pequeno deslocamento: a borda irregular de pincel
    for (let i = 0; i < 6; i++) {
      g.fillStyle = `rgba(28,70,190,${0.18 + r() * 0.12})`;
      g.fillText(texto, L / 2 + (r() - 0.5) * 5, y + (r() - 0.5) * 5);
    }
    g.fillStyle = "rgba(30,74,200,0.85)";
    g.fillText(texto, L / 2, y);
  };
  pintar(numeral, "600 190px Georgia, serif", 150);
  pintar(nome, "600 92px Georgia, serif", 320);
  // escorridos de tinta
  for (let i = 0; i < 9; i++) {
    const x = L * 0.2 + r() * L * 0.6, y = 220 + r() * 80;
    g.fillStyle = "rgba(30,74,200,0.55)";
    g.fillRect(x, y, 2 + r() * 3, 18 + r() * 50);
  }
  // falhas: a pedra aparece através da tinta
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.8})`; g.fillRect(r() * L, r() * A, 1 + r() * 3, 1 + r() * 3); }
  g.globalCompositeOperation = "source-over";
  const t = textura(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
