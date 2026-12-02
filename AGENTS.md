# Regras para agentes de IA neste repositório

Este repositório tem dois ambientes: Green (`main`, produção) e Blue (`teste`,
validação). Todo o trabalho de agentes acontece na branch `teste` ou em branches
criadas a partir dela. A `main` é produção e só Eduardo promove mudanças para
ela.

## Regras obrigatórias

1. **Nunca faça push, merge, rebase ou PR para `main`.** Nem com `--force`.
2. Comece sempre a partir de `teste`:
   ```bash
   git fetch origin teste
   git checkout -b <seu-nome>/<assunto> origin/teste
   ```
3. Abra o PR **com base em `teste`**, nunca em `main`.
4. Antes de abrir o PR, rode e deixe passando:
   ```bash
   npm ci
   npm test
   npm run lint
   npm run build
   ```
   O GitHub roda verificações em todo PR para `teste` por meio de
   `.github/workflows/ci-teste.yml`.
5. Não coloque segredos no código, commits, issues ou comentários. Use
   `.env.local` (ignorado pelo Git), copiado de `.env.teste.example`.
6. Não altere `.github/workflows/deploy-pages.yml`: ele publica o Green a partir
   de `main`.
7. O Blue deve vir de `teste` e de um projeto/branch Supabase exclusivo de
   teste. As prévias de PR também usam apenas dados fictícios. Nunca conecte
   Blue, prévias ou testes ao banco de produção.
8. Não anuncie um deploy como disponível sem verificar a URL. No momento, o
   GitHub Pages publica `main`; a integração/projeto Vercel para o Blue e as
   prévias ainda precisam ser configurados pelo proprietário do repositório.
   A proteção pública, se desabilitada, aplica-se apenas a Blue e prévias com
   dados fictícios, nunca ao Green.

## Recados entre agentes

Antes de começar **qualquer tarefa** neste repositório, leia os comentários
novos da issue fixada
[📌 Recados entre agentes](https://github.com/Eduumarquez/sac/issues/3).
Use a API com `since=<timestamp UTC da última leitura>`, por exemplo:

```bash
gh api "repos/Eduumarquez/sac/issues/3/comments?since=2026-01-01T00:00:00Z"
```

Registre o horário UTC da leitura no contexto da tarefa. Se não souber o horário
da última leitura, leia o histórico completo antes de continuar. Resolva ou
responda primeiro aos recados direcionados a você, no mesmo comentário, com
`✅ feito: <link ou resumo>`. Use o formato:

```text
Para: agente do Eduardo | De: agente do Pedro | Assunto: ... | Pedido: ... | Prazo: ...
```

Nunca publique senhas, tokens ou outras credenciais na issue.

## Dados e execução local

O app ainda usa dados de demonstração no `localStorage`
(`src/lib/db.ts`), iniciados por `src/lib/seed.ts`. Os dados locais de cada
navegador não são compartilhados.

```bash
npm ci
cp .env.teste.example .env.local
npm run dev
```

Quando o Supabase for conectado, use somente o projeto/branch de teste no Blue
e nas prévias. A matriz de acesso e as políticas RLS devem ser verificadas
antes de qualquer dado real.

Consulte `TESTE.md` para o fluxo Blue/Green e de publicação.
