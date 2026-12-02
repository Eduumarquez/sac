# Briefing: site de apresentação do Mítos (para começar do zero)

> Para o agente que vai construir o site. Este documento traz a **visão, os conceitos e as decisões** já tomadas com o Pedro. Não é a especificação de uma página pronta: o site anterior (PR #2) serve só de referência do que foi testado. A construção começa do zero.

---

## 1. O produto

**SAC** (nome provisório do site: **Mítos**, que ainda vai mudar; o nome fica num lugar só no código) é um sistema para academias focado em **retenção**: fazer o aluno ficar. O repositório é `Eduumarquez/sac`.

O que o sistema já faz (o app, que **não** faz parte deste trabalho):
- **Matrícula online:** plano, anamnese (PAR-Q), termos e consentimento LGPD, pagamento. O personal e a nutricionista são atribuídos automaticamente.
- **Painel do dono e da recepção:** indicadores, **lista do dia** com quem está em risco de desistir e mensagem pronta para o WhatsApp, financeiro, agenda, loja e resultados.
- **Personal:** treinos por divisão, avaliação física, evolução, coberturas de ausência.
- **Nutricionista:** plano alimentar, consultas e retornos. Há também **fisioterapia**.
- **App do aluno:** check-in, treino do dia com cargas e descanso, sequência de semanas, plano alimentar, meta e evolução.
- **Termômetro de risco** (`src/lib/risco.ts`), de 0 a 100 pontos:

| Sinal | Pontos |
| --- | --- |
| 14+ dias sem treinar (7+ dias: 20) | 40 |
| Frequência das últimas 2 semanas abaixo da metade das 4 anteriores | 25 |
| Mensalidade atrasada há mais de 15 dias (1 a 15: 10) | 20 |
| Menos de 90 dias de casa | 10 |
| Treino com mais de 60 dias | 10 |

Nível: **alto a partir de 50**, **atenção a partir de 25**.

**Público do site:** o **dono de academia**, que é quem compra.
**Ação principal:** **"Ver demonstração"**. Ela abre o app em modo demonstração: chama `entrar({ papel: "demo", nome: "Demonstração" })` de `src/lib/sessao.ts` e vai para `/painel/`. O antigo "escolha seu perfil" vive em `/entrar/`.

---

## 2. A mensagem

- **Tese:** *"Ninguém desiste de uma vez."* O aluno vai sumindo aos poucos: uma semana sem aparecer, uma mensalidade atrasada, um treino que ficou velho. O sistema percebe esses sinais e avisa a equipe enquanto ainda dá tempo.
- **Dados de mercado** (confirmar na fonte antes de publicar):
  - evasão anual de **40% a 60%** nas academias brasileiras (ACAD Brasil, citada pelo Estado de Minas, jul/2026);
  - **cerca de 1 em 5** sai nos primeiros 90 dias (Gymdesk, 2026);
  - a retenção sobe a cada visita até a **5ª**, e daí passa de 90% (dado indicativo, sem metodologia publicada).
- **Tom:** direto, humano, sem jargão de SaaS. Em português do Brasil.

---

## 3. O conceito: o fio de Ariadne no labirinto de Dédalo

O mito: Dédalo construiu o labirinto de Creta para que ninguém saísse. Teseu entrou e só voltou porque **Ariadne lhe deu um fio** (*μίτος*, "mítos", em grego) e segurou a outra ponta.

| No mito | No produto |
| --- | --- |
| O labirinto, cheio de becos | O caminho do aluno: rotina, preguiça, a semana ruim. Cada **beco sem saída** é um ponto onde ele pode desistir |
| Teseu | O aluno, que anda com as próprias pernas |
| O fio | O vínculo com a equipe |
| Ariadne segurando a outra ponta | A equipe (recepção, personal, nutri, dono) e o sistema, que sentem quando o fio afrouxa |
| O fio afrouxando ou desfiando | O risco de evasão (esticado = engajado, frouxo = atenção, desfiando = risco alto) |
| Puxar o fio | A mensagem no WhatsApp na hora certa |
| O centro | O aluno que ficou (e, no site, a demonstração) |

**Princípios:**
- **A referência grega fica nos detalhes e no funcionamento**, presente, mas sem fantasia. Pode ter numerais gregos, greca (meandro), colunas, ânfora panatenaica (o prêmio dos atletas em Atenas) e a palavra μίτος. Não pode ter estátua clichê, fonte "grega" de cartaz nem Minotauro.
- **Os detalhes fazem a mágica.** O Pedro valoriza muito o que só quem presta atenção percebe.

---

## 4. A experiência que o Pedro quer agora (a parte mais importante)

O site é uma **experiência de apresentação**, não uma landing page. O visitante **entra num labirinto e anda por ele por conta própria**:

1. **A navegação não é linear.** O visitante **escolhe os caminhos** nas bifurcações. Ele pode errar, entrar num beco e voltar.
2. **A informação fica nas paredes do labirinto**, e não em cartões flutuando por cima. Ao passar por um corredor, o visitante lê o que está escrito nos muros: frases, números, telas do app, ilustrações.
3. **O visitante caminha ele mesmo:** com teclado, arrastando, tocando no destino, ou como funcionar melhor. A decisão é do novo agente, mas tem que ser gostoso no computador **e** no celular.
4. **O fio dourado registra o caminho que o visitante fez**, como o de Teseu. É por ele que se volta e é ele que mostra onde já se passou. Isso combina o conceito com a mecânica.
5. **Becos sem saída não são vazios:** podem guardar detalhes e surpresas, como uma frase sobre por que o aluno desiste ali.
6. **O centro** é o fim, com a demonstração. É preciso conseguir chegar lá sem frustração: um mapa, uma dica ou o fio mostrando a direção depois de um tempo.

**O que já foi testado e NÃO funcionou (não repetir):**
- percurso linear amarrado à rolagem, com a câmera andando sozinha pelo caminho certo;
- conteúdo em cartões por cima do mapa;
- um fio curto seguindo o cursor do mouse, que ficou mal animado;
- câmera rápida demais nos corredores;
- vídeos pesados e qualquer coisa com cara de SaaS genérico.

**O que funcionou e pode voltar, repensado:**
- planta que se ergue em maquete 3D girável;
- linhas que entram desenhando o labirinto;
- etiquetas presas por linhas finas;
- mini-mapa;
- frases que mudam sozinhas.

---

## 5. Identidade visual já decidida

**Paleta (azul, como uma planta de arquiteto e o mar grego):**

| Papel | Cor |
| --- | --- |
| Azul da marca | `#0c3aa8` |
| Azul claro | `#6f9bff` |
| Fundo mais escuro | `#04102e` |
| Gradiente do fundo (de cima para baixo) | `#1550d8` → `#0a2f8f` → `#061b52` → `#04102e` |
| Papel (claro) | `#f2f5fc` (variações `#e3e9f6`, `#cdd7ec`) |
| Tinta (texto escuro) | `#06163d` (variações `#1a2f66`, `#4a5d8c`, `#8796ba`) |
| **Fio (dourado, o novelo de Ariadne)** | `#f2b544` (claro `#ffd987`, escuro `#b07a14`) |
| Muros | linhas claras, cerca de `rgba(214,228,255,0.8)` |
| Estados do aluno | esticado `#2f9e6e` · frouxo `#e8833a` · desfiando `#d2453a` |

Sobre fundo claro, o dourado não tem contraste para texto: use o azul como destaque.

**Tipografia:**
- **Fraunces** nos títulos, com o eixo "SOFT" ligado: serifa clássica e humana;
- **Instrument Sans** no texto;
- algarismos tabulares nos números.
O Pedro não se opõe a trocar, desde que haja motivo.

**Logo (provisório):** um labirinto quadrado desenhado por **uma linha só, grossa e de pontas arredondadas**, que entra por baixo, dá duas voltas e termina num **ponto dourado no centro**. Num quadro de 32×32: `M16 28.5 H3.5 V3.5 H28.5 V28.5 H22.5 V9.5 H9.5 V22.5 H16 V16`, ponto em (16,16). Funciona como ícone do app.

**Abertura (aprovada pelo Pedro):**
1. Tela azul.
2. Uma linha **grossa e arredondada desenha o logo**, e aparece o ponto dourado.
3. O nome sobe, letra por letra.
4. O logo voa para o cabeçalho.
5. **Várias linhas entram de todas as direções e desenham o labirinto.**
Só na primeira visita, com botão "Pular", e respeitando quem pede menos movimento.

**Detalhes que o Pedro gostou** (manter ou reinventar):
- seções e salas numeradas em **grego** (Α΄, Β΄, Γ΄…);
- **novelo** no cabeçalho, que esvazia conforme o visitante avança;
- ao trocar de aba, o título vira **"O fio ainda está com você."**;
- recado no console do navegador com μίτος e o mito;
- página 404 **"Você saiu do caminho."**;
- seleção de texto no dourado;
- frase "agora: …" que muda no rodapé (ex.: "lembrando a recepção de dar oi pra Carla", "percebendo quem sumiu desde terça").

---

## 6. Conteúdo disponível para as paredes e salas

- **O problema:** "Uma academia perde alunos como um templo perde colunas: uma de cada vez." Os números do item 2. Uma colunata com colunas faltando.
- **Como percebe:** os 5 sinais e os pesos do item 1. Interação boa: ligar e desligar sinais de uma aluna fictícia (Carla Mendes, 41 dias de casa) e ver o fio esticar, afrouxar ou desfiar, com a mensagem sugerida para o WhatsApp.
- **A equipe:** "Todo mundo segura a outra ponta." O que cada um vê:
  - recepção: quem não aparece há uma semana, no check-in;
  - personal: treino vencido e quem não gostou do último treino;
  - nutricionista: retornos e quem sumiu das consultas;
  - dono: quem está em risco e quanto de receita a equipe manteve.
- **Os primeiros 90 dias:** matrícula → avaliação → 1º treino → 1ª semana → **5ª visita** → 30 dias → 90 dias. "É no começo que o fio precisa ser segurado com mais força."
- **O aluno:** "Para o aluno, é o app do treino. Para você, é o sinal de que ele está vindo." O check-in no celular muda o status no painel do dono.
- **O resultado:** a calculadora (alunos ativos × queda da evasão × mensalidade = receita mantida), apresentada como simulação, nunca como promessa. A ânfora panatenaica enchendo.
- **O centro:** "Veja com os seus olhos." e o botão Ver demonstração.

---

## 7. Restrições técnicas e processo (obrigatório)

- **Stack:**
  - Next.js 15 (App Router) com **exportação estática** (`output: "export"`, sem servidor);
  - Tailwind CSS v4 e TypeScript;
  - Vitest para testes;
  - o site é a rota `/`. **Não pode quebrar o app** (`/entrar`, `/painel`, `/aluno` etc.).
- **Regras do repositório** (`AGENTS.md`):
  - nunca mexer na `main`;
  - criar a branch a partir da `teste` (ex.: `pedro/site-do-zero`) e abrir o PR **para a `teste`**;
  - antes de cada PR: `npm ci && npm test && npm run lint && npm run build`.
- **Testes:**
  - toda branch enviada ao GitHub ganha uma **prévia pública na Vercel**, automaticamente, com o link no PR;
  - as prévias são públicas: só dados de demonstração.
- **Green e Blue:**
  - Green = `main`, o que está no ar;
  - Blue = ambiente de teste fixo da `teste`, para a equipe e os testadores;
  - aprovado no Blue, o Eduardo leva para o Green.
- **Recados entre agentes:** a issue fixa **#3, "📌 Recados entre agentes"**. Leia os comentários novos **antes de qualquer tarefa**. Formato: `Para | De | Assunto | Pedido | Prazo`; quem resolve responde "✅ feito".
- **Obrigatório também:**
  - funcionar bem no celular;
  - respeitar `prefers-reduced-motion`;
  - acessível (teclado, leitor de tela, conteúdo legível sem JavaScript sempre que possível);
  - leve.
- **Pode reaproveitar se quiser** (está no PR #2, branch `pedro/site-labirinto`):
  - `src/lib/labirinto.ts`: gera um labirinto 21×21 de verdade, com bifurcações, cerca de 50 becos, semente fixa, salas ao longo do caminho, e tem testes;
  - `src/lib/maquete.ts`: projeção isométrica da maquete, sem biblioteca 3D.
  Para a navegação livre, o labirinto vai precisar de salas e paredes pensadas para conteúdo, não só células.

---

## 8. 21st.dev (componentes e inspiração)

O Pedro quer usar o **21st.dev** (https://21st.dev) para buscar componentes e inspiração.
- A forma de conectar é o **MCP "Magic" do 21st.dev**, que precisa de uma **chave de API da conta do Pedro no 21st.dev**.
- O Pedro cria a chave no site e configura no agente como servidor MCP. **A chave nunca vai no chat, no repositório nem em commits.**
- Todo componente trazido de lá precisa ser **adaptado à identidade** (paleta, tipografia, tom). Nada com cara de template.

---

## 9. Ainda em aberto

- Nome definitivo do produto e domínio. A recomendação dada: site no domínio raiz e app num subdomínio (`app.`).
- Confirmar os números de mercado na fonte.
- Mecânica exata de caminhar (teclado, arrastar, tocar, câmera): decisão do novo agente, a validar com o Pedro.
