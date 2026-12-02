# O site do labirinto

> Etapa 4. A landing virou um site de apresentação em que o visitante percorre o labirinto.
> Referência estudada: tubaozkan.com (planta que se ergue em maquete, etiquetas com linha, mini-mapa, "próxima sala").

## O percurso

1. **Abertura:** o fio percorre um labirinto até o centro, Α→Ω, e a tela se abre em íris.
2. **Entrada:** a planta do labirinto inteiro, reta, se ergue em **maquete**.
   - Arrastar gira a maquete, com inércia.
   - A chave **Planta / Maquete** alterna as duas vistas.
   - Etiquetas presas por linhas finas apontam para cada sala.
   - No rodapé, uma frase muda sozinha ("agora: …").
3. **Descida:** ao rolar, a maquete se achata em planta e a câmera desce até a entrada do labirinto.
4. **Corredores e salas:** a rolagem leva o fio pelos corredores, com a câmera seguindo a ponta.
   - Em cada sala, a câmera estaciona ao lado do medalhão e o conteúdo passa por cima, num cartão.
   - Cada cartão termina com "Próxima sala →".
5. **Centro:** a câmera sobe e mostra o caminho inteiro percorrido. Depois, "Ver demonstração".
6. **Volta:** "Voltar ao começo" recolhe o fio até a entrada.

O mini-mapa no cabeçalho mostra onde o visitante está e leva a qualquer sala.

## O labirinto

É o clássico de sete voltas, em versão retangular, gerado em `src/lib/labirinto.ts`.
- Tem um caminho só, que percorre as voltas na ordem **3, 2, 1, 4, 7, 6, 5** e chega ao centro. Os testes conferem isso.
- As passagens entre voltas ficam todas embaixo, perto da entrada, como no original.

| Sala | Volta |
| --- | --- |
| Β΄ O problema | 3ª |
| Γ΄ Como percebe | 2ª |
| Δ΄ A equipe | 1ª |
| Ε΄ 90 dias | 4ª |
| ΣΤ΄ O aluno | 7ª |
| Ζ΄ O resultado | 6ª |

A 5ª volta leva ao centro.

## Como funciona por dentro

- `src/lib/maquete.ts`: projeção da maquete (giro + inclinação), sem biblioteca 3D. As faces são opacas e ordenadas do fundo para a frente.
- `src/components/site/Mundo.tsx`: o labirinto fixo no fundo. Lê os trechos da página (`data-trecho`: descida, corredor, sala, centro) e move a câmera e o fio conforme a rolagem.
- `src/components/site/Entrada.tsx`: a maquete da entrada.
- `src/components/site/Trechos.tsx`: os trechos da página. Corredores com altura proporcional ao comprimento do caminho; salas com o cartão.
- `src/components/site/MiniMapa.tsx`: o mapa do cabeçalho.

A rolagem é a nativa do navegador, então teclado, barra de rolagem e leitor de tela funcionam normalmente. Com movimento reduzido, a câmera pula de sala em sala.
