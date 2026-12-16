# SAC

**O sistema que faz o aluno ficar.** Cobre a jornada inteira do aluno, da matrícula ao acompanhamento com o personal e a nutricionista, e avisa a equipe quem está perto de cancelar.

**Publicação:** a branch `main` é a fonte de verdade do deploy conectado ao Vercel. O domínio público é gerenciado no projeto Vercel e não é fixado neste README para evitar divulgar previews ou aliases incorretos.

## Áreas do sistema

| Área | Rota | O que faz |
| --- | --- | --- |
| Matrícula online | `/matricula` | Dados, objetivo, escolha do plano, anamnese (PAR-Q), aceite de termos e consentimento LGPD, pagamento. Atribui personal e nutricionista automaticamente (quem tem menos alunos) e gera as mensalidades. |
| Academia | `/painel` | Indicadores, lista do dia com risco de evasão e WhatsApp, lista de alunos, financeiro (cobranças em aberto) e ficha 360 do aluno. |
| Personal | `/personal` | Carteira de alunos, treinos e avaliações; organiza coberturas de ausência e escolhe o personal substituto. |
| Nutricionista | `/nutricionista` | Pacientes e retornos, plano alimentar por refeição, registro de consulta (peso, adesão, anotações) e evolução. |
| Aluno | `/aluno` | Check-in, treino, dieta, evolução e conta; recebe avisos de ausência do personal, horário e substituto. |

## Modo demonstração

Hoje todos os dados ficam no `localStorage` do navegador (`src/lib/db.ts`), começando com uma academia de exemplo (`src/lib/seed.ts`). O seletor "Entrar como" em cada área simula o login. O botão "Reiniciar demonstração" volta aos dados iniciais.

Para ir para produção, troque a implementação de `src/lib/db.ts` por chamadas ao Supabase, usando as migrações em `supabase/migrations/`. As telas não precisam mudar.

Na área do personal, "Cobertura de ausência" permite informar dia e horário, escolher um substituto e selecionar os alunos afetados. O aviso aparece no app desses alunos e pode ser cancelado pela equipe. A demonstração inclui um exemplo; os dados locais não sincronizam entre dispositivos e não substituem notificações reais.

## Stack

- [Next.js](https://nextjs.org) 15 (App Router) com TypeScript e Tailwind CSS
- [Supabase](https://supabase.com): Postgres, login e segurança por linha (RLS)
- Vitest para testes
- Futuro: [Asaas](https://www.asaas.com) para cobrança (Pix, boleto, cartão) e WhatsApp Cloud API

## Como rodar

Pré-requisito: Node.js 20 ou mais novo.

```bash
npm install
cp .env.example .env.local   # preencha com os dados do Supabase
npm run dev                  # abre em http://localhost:3000
```

O painel (`/painel`) já funciona com dados de exemplo, mesmo sem o Supabase configurado.

Outros comandos:

```bash
npm test        # executa a suíte de testes
npm run lint    # verificação de código
npm run build   # build de produção
```

## Deploy

O deploy principal é feito pelo Vercel a partir da `main` deste repositório. Pull requests geram previews; não use URLs de preview como domínio oficial. O workflow `.github/workflows/deploy-pages.yml` permanece como publicação estática de contingência.

O app usa `output: "export"`, portanto funciona no Vercel sem configuração adicional de servidor. Variáveis do Supabase devem ser cadastradas no ambiente do Vercel, nunca commitadas.

## Banco de dados

1. Crie um projeto em [supabase.com](https://supabase.com).
2. No painel do Supabase, abra **SQL Editor** e execute, em ordem, os arquivos de `supabase/migrations/`.
3. Copie a URL do projeto e a chave `anon` (em **Project Settings > API**) para o `.env.local`.

Tabelas principais: `academias`, `equipe`, `planos`, `alunos`, `checkins`, `cobrancas`, `treinos`, `exercicios_treino`, `registros_carga`, `contatos_retencao` e as tabelas `coberturas_personal*`. Os dados operacionais são limitados por academia e aluno via RLS; a biblioteca global de vídeos é pública para reprodução e só pode ser alterada pelo administrador da plataforma.

### Administração da plataforma

O painel `/admin` exige `app_metadata.role = "platform_admin"` no Supabase Auth. Atribua essa permissão somente por uma operação administrativa confiável; não use `user_metadata`, uma allowlist de e-mails no frontend ou a chave `service_role` no navegador. A migração `0007_admin_access_controls.sql` adiciona o bloqueio manual de academias e alunos e as políticas RLS correspondentes.

As migrações `0001` a `0015` estão aplicadas no projeto Supabase de produção (`sac`).

O painel `/admin` mostra as academias como clientes do SAC: assinantes, faturamento mensal (MRR), churn, LTV, CAC (a partir dos gastos de aquisição lançados no próprio painel) e contas criadas por mês. A mensalidade de cada academia é preenchida ali.

### Contas e acessos

- **Cadastro** (`/cadastro`): qualquer pessoa cria conta com e-mail e senha e confirma o e-mail.
- **Aluno**: a cada login, `vincular_minha_conta()` liga a conta às matrículas com o mesmo e-mail (só com e-mail confirmado). Não há convite: estar matriculado basta.
- **Dono**: sem perfil, a tela de entrar oferece `/criar-academia`, que chama `criar_academia()` e faz da pessoa a dona.
- **Equipe**: o dono convida em `/painel/equipe` (`convidar_equipe()`); quem aceita entra com a função escolhida ao fazer login com aquele e-mail.

O painel `/admin/videos` permite cadastrar vídeos de execução para os exercícios da biblioteca. A migração `0008_videos_exercicios.sql` cria a tabela e o bucket público de mídia; somente `platform_admin` pode enviar ou remover arquivos. Os vídeos aceitos são MP4/WebM, de 5 a 15 segundos e até 10 MB. O app não abre mais buscas externas no YouTube; o painel lista os exercícios pendentes e exporta essa lista em CSV. O navegador mantém até 12 vídeos em cache local para treinos com sinal fraco.

### Dados das telas

Com o Supabase configurado, `useBanco()` e `alterar()` (`src/lib/db.ts`) usam `src/lib/banco-real.ts`: os dados da academia da sessão são lidos do banco (o RLS decide o que cada papel recebe) e cada alteração grava só as linhas que mudaram. Sem o Supabase, tudo continua no `localStorage` (modo demonstração).

Quem vê o quê (migração `0010`): o dono vê tudo da academia; a recepção vê a operação (alunos, matrícula, check-in, cobrança, agenda, loja), sem dados de saúde; personal, nutricionista e fisioterapia veem só os alunos que atendem; o aluno vê o que é dele.

Loja sem checkout (migração `0011`): o aluno faz o pedido pelo app e paga na recepção; quem confirma o pagamento é a recepção ou o dono, e só então o estoque baixa e o pacote de sessões é liberado. Pausa, troca de plano e cancelamento pelo app passam pela função `aluno_resolver_cancelamento()`, que limita a pausa a 60 dias e a troca a um plano mensal mais barato.

## Estrutura

```
src/
  app/
    matricula/        matrícula online
    painel/           academia (dono e recepção) e ficha 360
    personal/         área do personal
    nutricionista/    área da nutricionista
    aluno/            app do aluno (PWA)
  components/         interface (ui, ficha do aluno, editores)
  lib/
    tipos.ts          modelo de dados
    db.ts             armazenamento (modo demonstração)
    seed.ts           dados de exemplo
    regras.ts         regras de negócio (PAR-Q, cobranças, atribuição, sequência)
    risco.ts          termômetro de risco de evasão
    supabase/         clientes Supabase (navegador e servidor)
supabase/migrations/  esquema do banco
```

## Termômetro de risco (v1)

Regras simples em `src/lib/risco.ts`, que somam até 100 pontos:

| Sinal | Pontos |
| --- | --- |
| 14+ dias sem treinar (7+ dias: 20) | 40 |
| Frequência das últimas 2 semanas abaixo da metade das 4 anteriores | 25 |
| Pagamento atrasado há mais de 15 dias (1 a 15 dias: 10) | 20 |
| Iniciante, com até 90 dias de casa | 10 |
| Sem treino montado ou treino com mais de 60 dias | 10 |

Nível: alto a partir de 50, médio a partir de 25. Os pesos devem ser calibrados com dados reais das academias piloto.

## Roteiro

- [x] Base do projeto, esquema do banco e termômetro de risco
- [x] Matrícula online com anamnese, LGPD e atribuição de profissionais
- [x] Painel da academia: lista do dia, alunos, financeiro, ficha 360
- [x] Área do personal: treinos, avaliação física, evolução
- [x] Cobertura de ausência com substituto e aviso ao aluno
- [x] Área da nutricionista: plano alimentar, consultas, retornos
- [x] App do aluno: check-in, treino, registro de carga, dieta, evolução
- [ ] Criar projeto no Supabase e trocar `src/lib/db.ts` pelo banco real
- [ ] Login real (Supabase Auth) para equipe e alunos
- [ ] Cobrança recorrente real com Asaas
- [ ] Check-in por QR Code na recepção
- [ ] Agenda de avaliações e consultas
- [ ] Jornada dos primeiros 90 dias e envio automático pelo WhatsApp
- [ ] Upload de atestado médico

## LGPD

Medidas corporais e evolução são dados de saúde (sensíveis). O campo `alunos.consentimento_saude_em` registra o consentimento explícito do aluno; não colete esses dados sem ele.

### Operação: monitoramento e backup

- **Erros do app:** erros no navegador de quem está logado e falhas inesperadas de gravação vão para a tabela `erros_app` (migração `0015`) e aparecem no `/admin`, em "Erros no app". Nada de dado de aluno é enviado.
- **Site e login no ar:** `.github/workflows/monitoramento.yml` confere de hora em hora o site e o Supabase. Se falhar, o GitHub manda e-mail.
- **Backup diário com teste de restauração:** `.github/workflows/backup.yml` copia o esquema `public` e as contas de login, restaura a cópia num PostgreSQL vazio, confere o número de linhas de cada tabela e guarda a cópia criptografada por 14 dias. Precisa de dois segredos do repositório: `SUPABASE_DB_URL` (conexão *Session pooler* do Supabase) e `BACKUP_PASSPHRASE`. Para abrir uma cópia: `gpg -d backup-AAAA-MM-DD.tar.gz.gpg > backup.tar.gz`.
- **Migrações do zero:** a verificação dos PRs aplica todas as migrações num PostgreSQL vazio (`scripts/db/aplicar-migracoes.sh`).
