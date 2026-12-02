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

## Como o app guarda dados

Hoje não há banco de dados em uso: tudo fica no `localStorage` do navegador
(`src/lib/db.ts`), começando com dados de exemplo (`src/lib/seed.ts`). Testar
localmente não afeta ninguém. O botão "Reiniciar demonstração" volta aos dados
iniciais.

Se for ligar o Supabase, use **um projeto (ou branch) do Supabase só para teste**,
nunca o de produção, e aplique as migrações de `supabase/migrations/` nele.

## Como rodar

```bash
npm ci
cp .env.teste.example .env.local
npm run dev        # http://localhost:3000
```

Veja também `TESTE.md` para o fluxo completo e o `README.md` para a estrutura do
projeto.
