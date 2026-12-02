# Protótipo da landing

> Etapa 3. Base: [01-referencias.md](./01-referencias.md) e [02-plano-landing.md](./02-plano-landing.md).

## O que mudou em relação ao plano

- **Paleta da cerâmica ática** no lugar do azul-noite com ouro:
  - linho (`#f4ede3`) no fundo;
  - verniz negro (`#1b1612`) na tinta;
  - terracota (`#d4562a`) no fio.
  O laranja forte sobre o off-white conversa com a referência do two26.studio, e a origem é grega: são as cores dos vasos de Atenas. Os painéis escuros com terracota lembram a "figura vermelha".
- **Presença grega maior, sem fantasia:**
  - numerais gregos nas seções (Α΄ a Ζ΄, ΣΤ΄ no lugar do 6);
  - a colunata dórica;
  - a greca nas bordas;
  - a ânfora panatenaica;
  - μίτος no rodapé.
- **Nome provisório:** *Mítos* (de μίτος, "fio"). Fica em `src/lib/marca.ts` e muda num lugar só.

## A abertura

1. A tela fica em verniz negro. Enquanto o código carrega, um ponto pulsa no centro.
2. Um fio de terracota entra pela borda de baixo e percorre um labirinto quadrado até o centro. No canto, as letras correm de **Α a Ω**, do começo ao fim.
3. No centro, o fio vira um ponto e é puxado de volta.
4. A tela se abre a partir do centro, como uma íris. O ponto voa e vira o **ponto final do título**, de onde nasce o fio que atravessa a página.

Ela roda só na primeira visita da sessão. "Pular", Esc ou Enter encerram, e quem pede menos movimento não a vê. Para revisar um instante: `/?abertura=1500` congela a abertura em 1,5 s.

## As seções

| | Seção | O que tem |
| --- | --- | --- |
| Α΄ | Início | "Ninguém desiste de uma vez." O fio nasce no ponto final. |
| | Friso | Faixa escura corrida: "Não existe caminho errado · existe caminho abandonado". |
| Β΄ | O problema | 40–60% e 1 em 5. Colunata de 10 colunas dóricas, 5 só em contorno. O fio passa por trás. |
| Γ΄ | Como percebe | O termômetro como um fio entre equipe e aluna, com os pesos reais de `risco.ts`. Esticado, frouxo ou desfiando, e a mensagem sugerida. |
| Δ΄ | A equipe | Painel em "figura vermelha". Quatro papéis com fios até a aluna; o destaque passa sozinho. |
| Ε΄ | 90 dias | Sete paradas ligadas por uma linha em meandro. Os numerais seguem a ordem real das voltas do labirinto de Creta (Γ Β Α Δ Ζ Ϛ Ε). |
| ΣΤ΄ | O aluno | Celular + painel. "Cheguei na academia" manda um nó pelo fio e a aluna vira "esticado". |
| Ζ΄ | O resultado | Calculadora. A ânfora panatenaica enche conforme o valor. |
| ◉ | O centro | "Veja com os seus olhos." O fio dá um nó em volta do botão. |

## Detalhes

- Fio no cursor, com peso, que cai como linha de verdade. Só em computador.
- Numeral grego da seção atual no cabeçalho.
- Novelo que esvazia conforme a leitura.
- Título da aba: "O fio ainda está com você."
- Recado no console.
- 404: "Você saiu do caminho."
- Seleção de texto em terracota.

## Pendências

- Confirmar os números da ACAD e do "1 em 5" antes de publicar.
- O nome.
- Levar a identidade para o resto do app (hoje está só na landing).
