# Ambiente de teste Blue

A branch **`teste`** é o ambiente Blue: um lugar para validar mudanças sem
alterar o Green, que é a produção publicada pelo GitHub Pages.

## Ambientes e fluxo

| Ambiente | Origem | Publicação |
| --- | --- | --- |
| **Green (produção)** | `main` | GitHub Pages: https://eduumarquez.github.io/sac/ |
| **Blue (teste)** | `teste` | Vercel, em um endereço fixo a configurar (por exemplo, `sac-blue.vercel.app`, sujeito à disponibilidade) |
| **Prévia de PR** | branch do PR para `teste` | Deploy temporário da Vercel, com URL própria do PR |

O fluxo esperado é:

```text
pedro/assunto ──PR──▶ teste ──(Eduardo aprova)──PR──▶ main ──▶ Green
                            └──▶ Blue na Vercel
```

- **Green:** `main` é produção. Somente Eduardo leva mudanças para essa branch.
  Não use Green para testar.
- **Blue:** cada atualização de `teste` deve atualizar o deploy fixo da Vercel.
- **Prévia de PR:** a Vercel deve publicar um deploy isolado para cada PR com
  destino `teste` e comentar seu link no PR.
- Quando as mudanças estiverem aprovadas no Blue, Eduardo abre um PR de
  `teste` para `main`.

**Estado atual:** o GitHub Pages continua publicando `main`. A integração do
GitHub com a Vercel e o projeto Vercel ainda precisam ser configurados pelo
proprietário do repositório. Portanto, o endereço fixo do Blue e as prévias de
PR ainda não estão disponíveis; não trate os exemplos acima como links ativos.

## Passo a passo para colaboradores

1. Aceite o convite de colaborador do repositório `Eduumarquez/sac`.
2. Crie uma branch a partir de `teste`, por exemplo `pedro/agenda-avaliacoes`.
3. Faça as alterações e rode:
   ```bash
   npm ci
   npm test
   npm run lint
   npm run build
   ```
4. Abra o PR com base em `teste`, nunca em `main`.
5. Valide o resultado no Blue e/ou na prévia do PR quando esses deploys
   estiverem configurados.

O CI dos PRs para `teste` roda em `.github/workflows/ci-teste.yml`. O workflow
`.github/workflows/deploy-pages.yml` publica a produção a partir de `main` e
não deve ser alterado para habilitar o Blue.

## Proteção e dados

O Blue e as prévias podem ser acessíveis sem login da Vercel para facilitar os
testes, mas só devem conter dados fictícios. Não conecte esses deploys ao banco
de produção nem inclua dados reais de alunos. A proteção pública só deve ser
desabilitada para os ambientes Blue e de PR, nunca como mudança no Green.

Atualmente, a demonstração guarda os dados no `localStorage` de cada navegador.
Quando o Supabase for conectado, o Blue e as prévias devem usar um projeto ou
branch de banco separado, com credenciais próprias de teste. Nunca reutilize a
URL/chave do projeto de produção. Não exponha chaves `service_role` no cliente,
em variáveis `NEXT_PUBLIC_*`, no Git ou em comentários.

## Texto para encaminhar a um agente

> Siga `AGENTS.md`. Crie sua branch a partir de `origin/teste`, rode os testes,
> lint e build, e abra o PR com base em `teste`. Nunca faça push, merge ou PR
> para `main`. Use somente dados fictícios e o Supabase de teste, quando
> configurado.
