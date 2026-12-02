# Ambiente de teste

A branch **`teste`** é o ambiente de teste do SAC. Ela serve para que outras
pessoas (e os agentes de IA delas) desenvolvam e testem sem mexer na `main`,
que é o que está no ar em https://eduumarquez.github.io/sac/.

## Como funciona

```
pedro/assunto ──PR──▶ teste ──(Eduardo revisa)──PR──▶ main ──▶ site no ar
```

- **`main`**: produção. Só o Eduardo faz merge nela. Cada push publica o site.
- **`teste`**: integração. Recebe os PRs de quem está colaborando. Cada push e
  cada PR roda testes, lint e build (`.github/workflows/ci-teste.yml`). A branch
  também deve alimentar o Blue na Vercel, sem alterar o Green.
- **branches de trabalho** (`pedro/...`): criadas a partir da `teste`, uma por
  assunto.

Quando o que estiver na `teste` estiver bom, o Eduardo abre um PR de `teste`
para `main`.

## Blue na Vercel

O Blue deve ser o ambiente público e estável para validar alterações antes da
promoção para `main`. Os previews de PR são úteis para revisão, mas seus links
são temporários e não substituem o endereço fixo do Blue.

**Estado atual:** a integração da Vercel está conectada e os previews estão
públicos, mas o alias fixo para a branch `teste` ainda está pendente. Confirme
que o deploy está vinculado à branch `teste` e que o domínio/alias está
configurado em Vercel antes de compartilhar o endereço como Blue. O Green segue
no GitHub Pages, a partir de `main`.

Como a proteção de acesso da Vercel está desativada, qualquer pessoa com o link
pode abrir os deploys desse projeto. Utilize somente dados de demonstração e
nunca credenciais, informações pessoais de alunos ou o banco de produção.

## Passo a passo para o Pedro

1. Aceite o convite de colaborador do repositório `eduumarquez/sac` no GitHub
   (chega por e-mail ou em https://github.com/notifications).
2. Clone já na branch de teste:
   ```bash
   git clone -b teste https://github.com/eduumarquez/sac.git
   cd sac
   npm ci
   cp .env.teste.example .env.local
   npm run dev
   ```
3. Peça ao seu agente para seguir o `AGENTS.md` (o Claude Code lê isso sozinho
   pelo `CLAUDE.md`). Resumo: trabalhar em `pedro/<assunto>` criada a partir da
   `teste`, e abrir PR **para a `teste`**, nunca para a `main`.

### Texto pronto para colar no agente do Pedro

> Trabalhe no repositório eduumarquez/sac seguindo o AGENTS.md. Crie sua branch
> a partir de `origin/teste` (ex.: `pedro/<assunto>`), rode `npm test`,
> `npm run lint` e `npm run build` antes de abrir o PR, e abra o pull request
> com base na branch `teste`. Nunca faça push nem PR para a `main`.

## Dados de teste

O app ainda roda em modo demonstração: os dados ficam no navegador de quem está
testando (`localStorage`), começando com uma academia de exemplo. Cada pessoa
tem os próprios dados e nada é compartilhado com a produção.

Quando o Supabase for ligado, crie um projeto (ou uma branch do Supabase)
separado só para teste e coloque a URL e a chave dele no `.env.local` de quem
trabalha na `teste`.
