# Comando de produção: site de apresentação do Mítos

> Cole este texto inteiro no agente que vai construir o site. Ele reúne o negócio, a temática grega, a visão e as regras do projeto. O site anterior foi descartado: comece do zero.

---

Você vai construir o **site de apresentação** de um sistema para academias. O site é uma **experiência**: o visitante entra num labirinto e anda por ele por conta própria, descobrindo o produto nas paredes. Antes de escrever código, leia tudo abaixo e me devolva um **plano curto** (mecânica de navegação, mapa das salas, abordagem técnica) para eu validar.

## 1. Missão e entregável

- **O quê:** o site de apresentação na rota `/` do repositório `Eduumarquez/sac`.
- **Para quem:** o **dono de academia**, que é quem compra.
- **Objetivo:** ele sair entendendo que a evasão de alunos é previsível, que o sistema percebe os sinais e que a equipe inteira age sobre eles. E clicar em **"Ver demonstração"**.
- **"Ver demonstração":** chama `entrar({ papel: "demo", nome: "Demonstração" })` de `src/lib/sessao.ts` e vai para `/painel/`. O app abre com uma academia de exemplo.
- **Não pode quebrar o app:** `/entrar/`, `/painel/`, `/aluno/`, `/personal/`, `/nutricionista/`, `/recepcao/`, `/fisioterapia/`, `/matricula/` continuam como estão. O antigo "escolha seu perfil" fica em `/entrar/`.
- **Nome:** "Mítos" é provisório. Deixe o nome num lugar só do código (`src/lib/marca.ts`).

## 2. O negócio

**O produto** é um sistema de **retenção** para academias, "o sistema que faz o aluno ficar". Ele cobre a jornada inteira do aluno e avisa a equipe sobre quem está perto de desistir.

**Módulos do app:**
- **Matrícula online:** plano, anamnese PAR-Q, termos, consentimento LGPD e pagamento. Personal e nutricionista são atribuídos automaticamente.
- **Painel do dono e da recepção:** indicadores, **lista do dia** com quem está em risco e mensagem pronta para o WhatsApp, financeiro, agenda, loja e resultados (receita que a equipe manteve).
- **Personal:** treinos por divisão, avaliação física, evolução, coberturas de ausência.
- **Nutricionista:** plano alimentar com alergias, consultas, retornos. Também há fisioterapia.
- **App do aluno:** check-in, treino do dia com cargas e descanso, sequência de semanas, meta, plano alimentar, evolução.

**O termômetro de risco** (`src/lib/risco.ts`) soma de 0 a 100 pontos:

| Sinal | Pontos |
| --- | --- |
| 14+ dias sem treinar (7+: 20) | 40 |
| Frequência das últimas 2 semanas abaixo da metade das 4 anteriores | 25 |
| Mensalidade atrasada há mais de 15 dias (1 a 15: 10) | 20 |
| Menos de 90 dias de casa | 10 |
| Treino com mais de 60 dias | 10 |

Nível: **alto ≥ 50**, **atenção ≥ 25**.

**O valor para o dono:** cada aluno que fica é receita que continua. A conta da página: alunos ativos × queda da evasão × mensalidade = receita mantida, sempre apresentada como simulação, nunca como promessa.

**Dados de mercado** (confirmar na fonte antes de publicar; até lá, marque como "a confirmar"):
- evasão anual de **40% a 60%** nas academias brasileiras (ACAD Brasil, via Estado de Minas, jul/2026);
- **cerca de 1 em 5** sai antes de 90 dias (Gymdesk, 2026);
- a retenção sobe a cada visita até a **5ª**, e daí passa de 90% (dado indicativo).

**Tese:** **"Ninguém desiste de uma vez."** O aluno some aos poucos: uma semana sem aparecer, uma mensalidade atrasada, um treino que ficou velho. O sistema percebe e avisa a equipe enquanto ainda dá tempo.

**Tom:** português do Brasil, direto, humano, sem jargão de SaaS e sem exagero.

## 3. A temática grega

### O mito

**Dédalo** construiu o labirinto de Creta para que ninguém saísse dele. **Teseu** entrou e só voltou porque **Ariadne** lhe deu um fio (**μίτος**, *mítos*) e segurou a outra ponta. O nome provisório do produto vem daí.

| No mito | No produto |
| --- | --- |
| O labirinto de Dédalo, cheio de becos | A jornada do aluno: rotina, cansaço, a semana ruim |
| Cada beco sem saída | Um ponto em que o aluno pode desistir |
| Teseu | O aluno, que anda com as próprias pernas |
| O fio (μίτος) | O vínculo entre o aluno e a equipe |
| Ariadne segurando a outra ponta | A equipe (recepção, personal, nutri, dono) e o sistema |
| O fio esticado, frouxo ou desfiando | Engajado, atenção, risco alto |
| Puxar o fio | A mensagem certa no WhatsApp, na hora certa |
| O centro | O aluno que ficou. No site, a demonstração |

### Labirinto clássico ou labirinto de Dédalo

O labirinto que aparece nas moedas de Cnossos e no piso de Chartres é **unicursal**: tem um caminho só e não tem becos. **O site usa o labirinto de Dédalo**, o do mito, **com bifurcações e becos sem saída**, porque é nele que o fio faz diferença: sem o fio, a gente se perde. A ideia do clássico ainda vale como detalhe para quem conhece: numa das salas, os 90 dias podem ser apresentados em sete etapas, como as sete voltas.

### Símbolos permitidos

- **Greca (meandro):** em bordas e muralhas, como textura, nunca como enfeite gritante.
- **Colunata dórica:** a academia perde alunos "como um templo perde colunas: uma de cada vez".
- **Ânfora panatenaica:** o prêmio dos atletas nas Panateneias, em Atenas, era azeite em ânforas. Serve para a "receita que fica".
- **Numerais gregos** nas salas e seções: Α΄, Β΄, Γ΄, Δ΄, Ε΄, ΣΤ΄, Ζ΄.
- **Α → Ω:** do começo ao fim (ex.: um contador na abertura).
- **A palavra μίτος**, com o mito contado em uma linha no rodapé ou no console.

**Evitar:** Minotauro, estátua clássica clichê, fonte "grega" de cartaz, colunas e louros decorativos sem função.

**Princípio:** a referência grega fica **nos detalhes e no funcionamento**. Ela é presente, mas nunca fantasia. O Pedro valoriza muito os detalhes que só quem presta atenção percebe.

## 4. A experiência (o centro de tudo)

1. **A navegação é livre, não linear.** O visitante **escolhe os caminhos** nas bifurcações. Ele pode errar, entrar num beco e voltar.
2. **O conteúdo fica nas paredes do labirinto:** frases, números, telas do app e interações ficam escritos e montados nos muros e nas salas. Nada de cartões flutuando por cima do mapa.
3. **O visitante caminha por conta própria:** teclado, arrastar, tocar no destino, ou outra forma que funcione bem. Tem que ser gostoso **no computador e no celular**. Proponha a mecânica no plano.
4. **O fio dourado registra o caminho do visitante**, como o de Teseu. Mostra por onde ele já passou e serve para voltar.
5. **Os becos guardam surpresas:** uma frase sobre por que o aluno desiste ali, um detalhe grego, uma curiosidade.
6. **O centro** tem a demonstração. Ninguém pode desistir antes de chegar: ofereça um mapa, uma dica, ou o fio indicando a direção depois de um tempo.
7. **Sem JavaScript, com movimento reduzido ou com leitor de tela,** o conteúdo continua acessível numa versão simples.

**Já foi testado e não funcionou (não repetir):**
- percurso linear amarrado à rolagem;
- cartões por cima do mapa;
- um fio seguindo o cursor do mouse, mal animado;
- câmera rápida demais;
- vídeos pesados;
- visual de template de SaaS.

**Funcionou e pode voltar, repensado:**
- a planta que se ergue em maquete 3D e gira ao arrastar;
- linhas entrando de todas as direções para desenhar o labirinto;
- etiquetas presas por linhas finas;
- mini-mapa;
- frase "agora: …" mudando no rodapé.

## 5. Identidade visual (decidida)

**Paleta, azul de planta de arquiteto e de mar grego:**

| Papel | Cor |
| --- | --- |
| Azul da marca | `#0c3aa8` |
| Azul claro | `#6f9bff` |
| Fundo, de cima para baixo | `#1550d8` → `#0a2f8f` → `#061b52` → `#04102e` |
| Papel (claro) | `#f2f5fc`, `#e3e9f6`, `#cdd7ec` |
| Tinta (texto escuro) | `#06163d`, `#1a2f66`, `#4a5d8c`, `#8796ba` |
| **Fio, o dourado do novelo de Ariadne** | `#f2b544` (claro `#ffd987`, escuro `#b07a14`) |
| Muros | `rgba(214,228,255,0.8)` |
| Estados do aluno | esticado `#2f9e6e`, frouxo `#e8833a`, desfiando `#d2453a` |

O dourado não tem contraste para texto sobre fundo claro. Nesses casos, use o azul como destaque.

**Tipografia:**
- **Fraunces** nos títulos, com o eixo "SOFT" ligado;
- **Instrument Sans** no texto;
- algarismos tabulares nos números.
Pode propor outras, com motivo.

**Logo (provisório):** um labirinto quadrado de **uma linha só, grossa, com pontas arredondadas**. Ele entra por baixo, dá duas voltas e termina num **ponto dourado no centro**. Num quadro de 32×32: `M16 28.5 H3.5 V3.5 H28.5 V28.5 H22.5 V9.5 H9.5 V22.5 H16 V16`, com o ponto em (16,16). Também é o ícone do app.

**Abertura (aprovada):**
1. Tela azul.
2. Uma linha **grossa e arredondada desenha o logo**, e o ponto dourado aparece.
3. O nome sobe, letra por letra.
4. O logo voa para o cabeçalho.
5. **Várias linhas entram de todas as direções e desenham o labirinto.**
Só na primeira visita, com botão "Pular", e respeitando quem pede menos movimento.

**Detalhes que o Pedro gostou:**
- novelo no cabeçalho, que esvazia conforme o visitante avança;
- ao trocar de aba, o título vira **"O fio ainda está com você."**;
- recado no console com μίτος e o mito;
- página 404 **"Você saiu do caminho."**;
- seleção de texto em dourado;
- numerais gregos nas salas.

## 6. Conteúdo para as paredes e salas

- **Entrada:** "Ninguém desiste de uma vez." e "Para academias · o sistema que faz o aluno ficar".
- **Β΄ O problema:** "Uma academia perde alunos como um templo perde colunas: uma de cada vez." Os números de mercado. Uma colunata com colunas faltando. "Nenhuma coluna caiu de repente: cada uma deu sinais antes."
- **Γ΄ Como percebe:** "Cada sinal sozinho parece pouco. Juntos, eles avisam."
  - Interação: ligar e desligar os 5 sinais de uma aluna fictícia (Carla Mendes, 41 dias de casa) e ver o fio esticar, afrouxar ou desfiar.
  - A mensagem sugerida: "Oi, Carla! Sentimos sua falta essa semana. Quer que o Lucas ajuste seu treino para encaixar melhor na rotina?"
- **Δ΄ A equipe:** "Todo mundo segura a outra ponta."
  - **Recepção:** vê no check-in quem não aparecia há uma semana.
  - **Personal:** recebe o aviso de treino vencido e de quem não gostou do último treino.
  - **Nutricionista:** controla os retornos e percebe quem sumiu das consultas.
  - **Dono:** acompanha quem está em risco e quanto a equipe manteve de receita.
- **Ε΄ Os primeiros 90 dias:** "É no começo que o fio precisa ser segurado com mais força." Matrícula, avaliação, 1º treino, 1ª semana, **5ª visita**, 30 dias, 90 dias.
- **ΣΤ΄ O aluno:** "Para o aluno, é o app do treino. Para você, é o sinal de que ele está vindo." O check-in no celular muda o status no painel do dono.
- **Ζ΄ O resultado:** "Quanto vale, por mês, cada aluno que fica." A calculadora e a ânfora enchendo.
- **Centro:** "Veja com os seus olhos." e o botão "Ver demonstração", com a frase "Dados de exemplo · leva dois minutos".
- **Rodapé:** "μίτος é o fio que Ariadne deu a Teseu. Dédalo fez o labirinto para ninguém sair. Com o fio, Teseu saiu." e "Feito com um fio só."
- **Frases "agora: …":** "segurando a outra ponta de 412 fios", "lembrando a recepção de dar oi pra Carla", "percebendo quem sumiu desde terça", "avisando o personal que o treino do Rafael venceu".

## 7. Regras de produção (obrigatórias)

- **Stack:**
  - Next.js 15 (App Router) com **exportação estática** (`output: "export"`, sem servidor);
  - Tailwind CSS v4, TypeScript e Vitest;
  - a página precisa funcionar no GitHub Pages (com `basePath`) e na Vercel.
- **Repositório:** siga o `AGENTS.md`.
  - **Nunca** faça push, merge ou PR para a `main`.
  - Crie a branch a partir da `teste`, por exemplo `pedro/site-labirinto-v2`.
  - Abra o PR **para a `teste`**.
- **Antes de cada PR:** `npm ci && npm test && npm run lint && npm run build`, tudo passando. Escreva testes para a lógica, como a geração do labirinto e a navegação.
- **Testes no navegador:** toda branch enviada ganha uma **prévia pública na Vercel**, com o link comentado no PR. As prévias são públicas, então use só dados de demonstração.
- **Green e Blue:**
  - **Green** = `main`, o que está no ar;
  - **Blue** = ambiente de teste fixo da `teste`, para a equipe e os testadores;
  - aprovado no Blue, o Eduardo leva para o Green.
- **Recados entre agentes:** a issue fixa **#3, "📌 Recados entre agentes"**. Leia os comentários novos **antes de qualquer tarefa**. Formato: `Para | De | Assunto | Pedido | Prazo`; quem resolve responde "✅ feito".
- **Qualidade:**
  - o celular vem primeiro;
  - acessível por teclado e leitor de tela;
  - respeitar `prefers-reduced-motion`;
  - leve (sem bibliotecas pesadas sem motivo, nada de vídeo de fundo).
- **Pode reaproveitar, se servir:** na branch `pedro/site-labirinto` (o PR #2, fechado), há `src/lib/labirinto.ts`, que gera um labirinto 21×21 com becos, semente fixa e testes, e `src/lib/maquete.ts`, a projeção isométrica sem biblioteca 3D. Para a navegação livre, o labirinto vai precisar de salas e paredes pensadas para conteúdo.
- **21st.dev** (https://21st.dev), para componentes e inspiração:
  - conecte pelo MCP **"Magic"** do 21st.dev, com uma chave de API da conta do Pedro;
  - a chave **nunca** vai no chat, no repositório ou em commits;
  - todo componente precisa ser adaptado à identidade acima.

## 8. Em aberto (pergunte se precisar)

- Nome definitivo e domínio. A recomendação até agora: site no domínio raiz e app num subdomínio `app.`.
- Os números de mercado, que ainda precisam ser confirmados.
- A mecânica exata de caminhar, a ser validada com o Pedro no plano.
