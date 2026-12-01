# Identidade: referências para a landing page

> Etapa 1 de 2: juntar referências e ferramentas. A etapa 2 é planejar a landing (o que mostrar, como mostrar).

## O princípio: a referência é estrutura, não decoração

O mito de Ariadne não aparece escrito nem ilustrado na página. Ele está **no jeito como a página funciona**. Quem conhece o mito reconhece. Quem não conhece sente que a página é coerente, sem saber por quê.

Regras:

1. Nada de Minotauro, colunas gregas, vasos, tipografia "grega" ou greca decorativa.
2. A referência entra pela **forma** (uma linha contínua, um caminho com ida e volta) e pelo **comportamento** (o fio se desenha conforme a pessoa avança).
3. O texto fala do problema real (aluno que some, equipe que não percebe), nunca do mito.
4. Um ou dois "achados" para quem procura: detalhes que só fazem sentido para quem conhece a história.

## A descoberta que amarra tudo: o labirinto clássico não é um labirinto de enganar

O labirinto de Creta, como aparece nas moedas de Cnossos e no piso da Catedral de Chartres, é **unicursal**: tem um caminho só, sem becos sem saída. Não dá para se perder escolhendo errado. A única forma de não chegar ao centro é **parar de andar**.

Isso é exatamente a academia. O caminho até o resultado não tem mistério (treinar, comer bem, voltar amanhã). Ele é longo e cheio de curvas, e quem desiste é quem para. O fio não serve para achar a saída. Serve para **a pessoa não ficar sozinha no caminho**.

Isso nos dá:

- **Uma geometria:** curvas concêntricas de ida e volta, sem bifurcações, como base de grids, divisórias e do símbolo. Fica implícita, nunca desenhada como "labirinto".
- **Uma frase-tese (interna, não para a página):** *não existe caminho errado, existe caminho abandonado.*

## Referências artísticas

| Referência | O que tirar dela |
| --- | --- |
| Alexander Calder, retratos em arame (1928–31). [MoMA, *Portrait of a Man*](https://www.moma.org/collection/works/81898), [Whitney, *Varèse*](https://whitney.org/collection/works/2784) | Uma linha só define uma pessoa inteira. Calder pendurava as peças contra a luz, e a sombra virava um segundo desenho. Ideia: ilustrações de pessoas em linha única, leves, com sombra sutil. |
| Calder: "desenho de linha contínua" ([The Art Story](https://www.theartstory.org/artist/calder-alexander/)) | A técnica de nunca levantar o lápis é o fio aplicado ao desenho. |
| Labirinto de Chartres (c. 1200) | Era percorrido a pé, como meditação: um caminho longo, feito com paciência. É o tom emocional da página: calmo, constante, sem pressa. |
| Moedas de Cnossos (labirinto de 7 voltas) | A geometria unicursal, base do símbolo e dos grids. |
| [Ânfora ática do Pintor de Edimburgo, c. 500 a.C. (Met)](https://metmuseum.org/art/collection/search/251112) | Só como pesquisa. Mostra como o tema era narrado com economia de traço. Não entra visualmente. |

## Referências de produto e de landing page

| Referência | O que tirar dela |
| --- | --- |
| Linear | Mostra o produto de verdade logo abaixo da promessa, com pouco texto ([análise](https://adminlte.io/blog/saas-landing-page-design-examples/)). |
| Mindmarket, [estudo de caso no Awwwards](https://www.awwwards.com/mindmarket-case-study.html) | Um caminho em SVG atravessa a página e as ilustrações aparecem ao longo dele conforme a rolagem. É o mais próximo do nosso fio. Lição deles: cada ponto da linha foi ajustado à mão em cada tamanho de tela. |
| Tendência 2026: "movimento mínimo que carrega sentido" ([Saasframe](https://www.saasframe.io/blog/10-saas-landing-page-trends-for-2026-with-real-examples)) | Animar só o que significa algo. No nosso caso, só o fio se move. |
| Estilo editorial quente: bege, serifa, ilustração artesanal ([Wisepops](https://wisepops.com/blog/best-saas-websites)) | Mostra que um B2B pode parecer feito à mão sem perder seriedade. |

## Dados para o argumento da página

Precisam ser confirmados na fonte original antes de publicar.

| Dado | Fonte | Confiança |
| --- | --- | --- |
| Evasão anual média de 40% a 60% nas academias brasileiras | ACAD Brasil, citada pelo [Estado de Minas, jul/2026](https://www.em.com.br/networking-e-negocios/2026/07/7469486-retencao-de-alunos-vira-novo-campo-de-batalha-das-academias-no-brasil.html) | Média. Confirmar no relatório da ACAD. |
| Cerca de 1 em cada 5 novos alunos sai em até 90 dias | [Gymdesk, benchmark 2026](https://gymdesk.com/blog/gym-retention-rate-benchmarks) (4.594 academias, maioria de lutas) | Boa, mas é amostra dos EUA. |
| A retenção sobe da 1ª à 4ª visita e passa de 90% a partir da 5ª | Xplor Mariana Tek, via [Gymdesk](https://gymdesk.com/blog/5th-class-cliff-gym-member-retention) | Indicativa, sem metodologia publicada. |
| Quem vai 3+ vezes por semana cancela bem menos (23% contra 44% em 24 meses) | [Gymdesk](https://gymdesk.com/blog/5th-class-cliff-gym-member-retention) | Boa. |
| "Equipamento todo mundo tem, o que retém o aluno é o cuidado" | [InfoMoney](https://www.infomoney.com.br/?p=3247959) | Opinião de mercado, serve de tom. |

O ponto da "quinta visita" é ouro para o conceito: **o fio precisa ser segurado com mais força no começo**, e depois o hábito se sustenta. Isso conversa com a jornada dos primeiros 90 dias que já está no roteiro do produto.

## Ferramentas

| Necessidade | Escolha | Por quê |
| --- | --- | --- |
| Fio desenhado conforme a rolagem | [Motion](https://motion.dev/docs/react-svg-animation) (`motion.path` + `pathLength` + `useScroll`) | Feito para React, leve, já mostra exatamente esse efeito nos [exemplos oficiais](https://motion.dev/examples/react-path-drawing). Alternativa: GSAP + DrawSVG + ScrollTrigger, hoje gratuitos ([README](https://github.com/greensock/GSAP)), mais potentes, porém mais pesados para o que precisamos. |
| Fallback sem JavaScript | CSS `animation-timeline: view()` | Nativo nos navegadores modernos. Bom para efeitos simples. |
| Movimento reduzido | `prefers-reduced-motion` | O fio aparece já desenhado, sem animação. Obrigatório. |
| Fontes | `next/font` (arquivos servidos pelo próprio site) | Funciona com a exportação estática do GitHub Pages, sem depender do Google em tempo de execução. |
| Candidatas de fonte | **Fraunces** (serifa variável, com eixo "soft" que arredonda o desenho; humana sem ser antiga) ou **Instrument Serif** para a voz; **Instrument Sans** ou **Hanken Grotesk** para a interface; números com algarismos tabulares | Uma serifa traz o "clássico" de forma discreta, sem nada de "grego". O sem-serifa mantém o produto moderno e legível. ([pares Fraunces](https://madegooddesigns.com/fraunces-font-pairings/), [Instrument](https://madegooddesigns.com/?p=152063)) |
| Desenhar o fio e o símbolo | Figma (ou Illustrator) para os caminhos; [SVGOMG](https://jakearchibald.github.io/svgomg/) para otimizar | O fio é um único `path`. Precisa ser desenhado com cuidado, não gerado. |
| Telas do app dentro da landing | Playwright (já disponível) para capturar as telas reais, ou componentes reais em miniatura | Mostrar o produto de verdade, como a Linear faz. |
| Ilustrações interativas (opcional, fase 2) | [Rive](https://rive.app) | Foi o que a Mindmarket usou. Só se fizer falta. |
| Verificação | Lighthouse e teste em celular real | A landing vai ser aberta no celular do dono da academia. |

Restrição técnica: o site hoje é exportado como estático para o GitHub Pages. A landing precisa funcionar sem servidor, e isso é tranquilo para tudo o que está acima.

## Decisões em aberto (para a etapa de planejamento)

1. **Para quem é a landing?** Para o dono da academia, que compra o sistema, ou para o aluno, que usa o app? Hoje a página inicial é um "escolha seu perfil". Recomendação: a landing vende para o **dono**, e o aluno entra direto pelo app ou pelo link da própria academia.
2. **Nome.** Para seguir o princípio da sutileza, o nome pode não ser "Ariadne". Pode ser algo que só remete ao fio para quem conhece (ex.: *Fio*, *Novelo*, *Meada*). Fica para uma rodada própria, com checagem no INPI e de domínio.
3. **Chamada principal.** "Ver demonstração", "Falar no WhatsApp" ou "Começar teste"?
4. **Preço na página?** Sim, não, ou "a partir de".
5. **Provas.** Ainda não há academias piloto com números. A página vai usar dados do mercado e a demonstração ao vivo.
