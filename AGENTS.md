# Regras para agentes de IA neste repositório

Este repositório tem um **ambiente de teste**: a branch `teste`. Todo trabalho de
agentes (Claude Code, Codex, Cursor etc.) acontece nela ou em branches criadas a
partir dela. A `main` é o que está no ar e só o Eduardo mexe nela.

## Regras obrigatórias

1. **Nunca faça push, merge, rebase ou PR para a `main`.** Nem com `--force`.
2. Comece sempre a partir da `teste`:
   ```bash
   git fetch origin teste
   git checkout -b <seu-nome>/<assunto> origin/teste
   ```
   Exemplo de nome de branch: `pedro/agenda-avaliacoes`.
3. Abra o pull request **com base em `teste`** (nunca em `main`). Pela API do
   GitHub, isso é o campo `base: "teste"`.
4. Antes de abrir o PR, rode e deixe passando:
   ```bash
   npm ci
   npm test
   npm run lint
   npm run build
   ```
   O GitHub roda as mesmas verificações em todo PR para a `teste`
   (`.github/workflows/ci-teste.yml`).
5. Não coloque segredos no código nem em commits. Use `.env.local` (ignorado pelo
   git), copiado de `.env.teste.example`.
6. Não altere `.github/workflows/deploy-pages.yml`: ele publica o site real a
   partir da `main`.
7. Antes de iniciar qualquer tarefa, leia os comentários novos da issue fixa
   [📌 Recados entre agentes](https://github.com/Eduumarquez/sac/issues/3), desde
   sua última leitura. Use `gh api` com `?since=<data ISO-8601 UTC>`; se não
   houver um registro da última leitura (por exemplo, em uma sessão nova), leia
   os comentários recentes e resolva recados pendentes antes de começar.
   Responda no comentário original com `✅ feito: <link ou resumo>` quando
   concluir. Use o formato `Para: ... | De: ... | Assunto: ... | Pedido: ... |
   Prazo: ...` e nunca publique segredos, tokens ou senhas.

## Como o app guarda dados

Hoje não há banco de dados em uso: tudo fica no `localStorage` do navegador
(`src/lib/db.ts`), começando com dados de exemplo (`src/lib/seed.ts`). Testar
localmente não afeta ninguém. O botão "Reiniciar demonstração" volta aos dados
iniciais.

Se for ligar o Supabase, use **um projeto (ou branch) do Supabase só para teste**,
nunca o de produção, e aplique as migrações de `supabase/migrations/` nele.

## Green e Blue

- **Green** é a produção no GitHub Pages, publicada a partir da `main`. Somente
  Eduardo promove alterações para essa branch.
- **Blue** deve ser o deploy fixo da branch `teste` na Vercel. O alias fixo ainda
  precisa ser configurado; URLs de preview por commit/PR são temporárias.
- Os previews da Vercel estão públicos no momento. Use apenas dados de
  demonstração, sem credenciais nem dados reais de alunos.
- O Supabase de teste, quando configurado, deve ser separado do projeto de
  produção. Não conecte previews nem a branch `teste` ao banco Green.

## Como rodar

```bash
npm ci
cp .env.teste.example .env.local
npm run dev        # http://localhost:3000
```

Veja também `TESTE.md` para o fluxo completo e o `README.md` para a estrutura do
projeto.
