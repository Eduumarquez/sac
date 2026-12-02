# O site do labirinto

> Etapa 4. A landing virou um site de apresentação em que o visitante percorre o labirinto.
> Referência estudada: tubaozkan.com (planta que se ergue em maquete, etiquetas com linha, mini-mapa, "próxima sala").

## Revisão 2: azul, logo e labirinto de verdade

- **Paleta azul:**
  - fundo azul profundo, como uma planta de arquiteto (e o mar grego);
  - muros em linhas claras;
  - o **fio em dourado**, o novelo de ouro de Ariadne.
  Nos cartões claros, o destaque vira o próprio azul, pela classe `.cartao-claro`.
- **Logo:** um labirinto quadrado de uma linha só que termina num ponto dourado no centro. Está em `src/components/marca/Logo.tsx`, e também virou o ícone da aba (`src/app/icon.svg`).
- **Abertura:**
  1. Tela azul e o símbolo desenhado por uma linha grossa e arredondada.
  2. O ponto dourado e o nome aparecem.
  3. O símbolo voa até o cabeçalho.
- **Labirinto de verdade:** grade de 21×21 com bifurcações e cerca de 50 becos sem saída. O fio conhece o único caminho até o centro. É o labirinto de Dédalo, feito para ninguém sair; só o fio leva de volta.
- **Desenho do labirinto:** 16 linhas entram pelas bordas da tela, de todas as direções, e desenham os muros de fora para dentro. Só então a planta se ergue em maquete, desenhada em canvas.
- **Para revisar:** `?abertura=1500` congela a abertura; `?desenho=0.5` congela o desenho do labirinto.

## O percurso

1. **Abertura:** o símbolo desenhado na tela azul, que voa até o cabeçalho.
2. **Entrada:** as linhas desenham o labirinto, e a planta se ergue em **maquete**.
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

Gerado em `src/lib/labirinto.ts`:
- grade com semente fixa, para sair sempre igual;
- entre 40 sementes, fica a que dá o caminho mais longo até o centro;
- o centro é uma sala de 3×3 células;
- as seis salas ficam espaçadas ao longo do caminho certo.

Os testes conferem que o caminho nunca atravessa um muro e que há muitos becos.

## Como funciona por dentro

- `src/lib/maquete.ts`: projeção da maquete (giro + inclinação), sem biblioteca 3D. Cada muro vira uma placa, ordenada do fundo para a frente.
- `src/components/site/Mundo.tsx`: o labirinto fixo no fundo. Lê os trechos da página (`data-trecho`: descida, corredor, sala, centro) e move a câmera e o fio conforme a rolagem.
- `src/components/site/Entrada.tsx`: as linhas que desenham o labirinto e a maquete (canvas).
- `src/components/site/Trechos.tsx`: os trechos da página. Corredores com altura proporcional ao comprimento do caminho; salas com o cartão.
- `src/components/site/MiniMapa.tsx`: o mapa do cabeçalho.

A rolagem é a nativa do navegador, então teclado, barra de rolagem e leitor de tela funcionam normalmente. Com movimento reduzido, a câmera pula de sala em sala.
