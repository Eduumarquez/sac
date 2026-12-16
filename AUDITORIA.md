# Auditoria funcional do SAC

Data: 2026-12-15  
Escopo: estado da branch `codex/evolucao-sac-ui`, comparado ao briefing de evolução SaaS.

## Resumo executivo

O SAC possui uma base funcional relevante para demonstração e um adaptador Supabase com RLS, autenticação e migrações de produção. A maior lacuna não é a quantidade de telas: é a distância entre os fluxos locais e uma operação SaaS completa, principalmente em CRM, financeiro, agenda e automações. O modo demonstração é explicitamente local e não deve ser tratado como produção.

## Classificação por domínio

| Domínio | Classificação | Evidência / lacuna principal |
| --- | --- | --- |
| Matrícula e cadastro | Parcialmente implementado | `src/app/matricula` coleta dados, PAR-Q, consentimento e gera cobranças; falta ciclo contratual completo, importação e documentos operacionais. |
| Alunos / ficha 360 | Parcialmente implementado | Há ficha, saúde, treino, nutrição e cobranças por perfil; faltam pesquisa avançada, filtros combinados, ações em lote e histórico comercial centralizado. |
| Autenticação | Parcialmente implementado | Supabase Auth está integrado e há testes; modo sem chaves usa sessão local de demonstração. Falta validar ambiente real e fluxos completos de convite/recuperação em produção. |
| Multi-tenancy e RLS | Parcialmente implementado | Migrações 0005–0014 e `banco-real.ts` suportam isolamento por academia/papel; ainda falta teste de integração contra um projeto Supabase executável nesta sessão. |
| Retenção | Completa e funcional no escopo atual | `risco.ts`, contatos, motivos, mensagens e receita salva têm regras transparentes e testes; faltam tarefas, responsáveis, prazos e mensuração de resultado como processo operacional. |
| Treinos | Parcialmente implementado | Prescrição, cargas, biblioteca e vídeos existem; faltam periodização, modelos reutilizáveis, substituição e feedback estruturado. |
| Nutrição e fisioterapia | Parcialmente implementado | Fluxos por profissional existem e respeitam separação de telas; falta uma linha do tempo SAC 360 e encaminhamentos compartilhados com escopo autorizado. |
| Financeiro | Parcialmente implementado | Mensalidades, status, régua e loja alimentam registros reais; não há ERP completo com contas a pagar, plano de contas, centros de custo, DRE, conciliação e fechamento. |
| Planos e contratos | Parcialmente implementado | CRUD de planos e regras de pausa/troca/cancelamento existem; falta histórico contratual, versões, renovação e reflexo completo em acesso/financeiro. |
| CRM comercial | Não implementado | Não há entidade, rota ou persistência de leads/oportunidades/funil. |
| Marketing e automações | Não implementado | Não há motor de eventos, gatilhos, condições, ações ou histórico de execução. |
| Agenda | Parcialmente implementado | Componentes de agenda e cobertura existem; faltam reservas do aluno, conflitos, lista de espera e recorrência integrados. |
| Recepção e acesso | Parcialmente implementado | Há validação/check-in demonstrativo e QR; integração de catraca/biometria e regras completas de acesso ainda não existem. |
| Loja e estoque | Parcialmente implementado | Produtos, pedidos e baixa condicionada a pagamento existem; faltam fornecedores, custo/margem, estoque mínimo e relatórios. |
| BI | Parcialmente implementado | Há resultados e métricas de plataforma; faltam cobertura, fórmulas documentadas, filtros históricos e indisponibilidade consistente para todos os KPIs pedidos. |
| SAC Intelligence | Não implementado | Não há provedor/modelo configurado nem camada de autorização e rastreabilidade de recomendações. |
| Admin ACEX | Parcialmente implementado | `/admin` e métricas de plataforma existem; faltam gestão completa de assinatura, limites, feature flags e monitoramento operacional. |
| UI/UX | Parcialmente implementado | Componentes reutilizáveis, acessibilidade básica e modo responsivo existem; a landing foi atualizada nesta branch, mas os módulos internos ainda têm composição de protótipo. |

## Riscos técnicos prioritários

1. Testes de produção/Supabase não podem ser inferidos a partir do `localStorage`; precisam de ambiente seguro e dados sintéticos.
2. A ausência de entidades de CRM e automação impede validar conversão, follow-up e eventos entre módulos.
3. O financeiro atual não deve receber novos KPIs antes de um modelo de movimentação, categorias e período de competência.
4. Dados de saúde exigem manter escopo por papel no backend; novas telas não podem ampliar acesso apenas por filtro de interface.
5. A instalação de dependências nesta sessão está incompleta (`npm ci` falhou por `EACCES`); testes e build ainda não têm resultado válido.

## Backlog priorizado

### P0 — fundação e fluxo crítico

- [ ] Recuperar instalação determinística e fazer `npm ci`, `npm test`, `npm run lint` e `npm run build` passarem.
- [ ] Criar testes de contrato para isolamento por academia/papel no adaptador Supabase.
- [x] Modelar CRM mínimo: lead, origem, etapa, responsável, interação, tarefa e conversão idempotente em aluno (`src/lib/tipos.ts`, `src/lib/crm.ts`, migração `0016`).
- [ ] Integrar conversão lead → aluno → plano → cobrança sem duplicar cadastro.

### P1 — operação comercial e financeira

- [ ] Implementar funil e follow-ups persistentes, com métricas derivadas dos registros.
- [ ] Criar movimentações financeiras, plano de contas e centros de custo antes de DRE/projeções.
- [ ] Completar ciclo contratual e refletir mudanças em cobranças, acesso e app do aluno.
- [ ] Transformar retenção em fila de tarefas com responsável, prazo, estratégia e resultado.

### P2 — operação integrada

- [ ] Agenda com reserva, conflito, recorrência, lista de espera e presença.
- [ ] Estoque com entradas, fornecedores, estoque mínimo, custo e margem.
- [ ] Motor de automações baseado em eventos, com log de sucesso/falha e consentimento.
- [ ] SAC 360 com encaminhamentos e linha do tempo autorizada.

### P3 — inteligência e escala

- [ ] BI com fórmulas, comparativos, filtros, exportação e estados de dados insuficientes.
- [ ] Assistentes de IA somente após provedor, autorização, auditoria e revisão humana estarem configurados.
- [ ] Admin ACEX com assinaturas, limites e habilitação de funcionalidades por plano.

## Próximo ciclo

O próximo ciclo deve resolver a fundação P0: primeiro restaurar a instalação/testes e validar o isolamento existente; em seguida implementar o núcleo de CRM e a conversão idempotente, pois esse fluxo alimenta planos, cobranças, retenção e BI.
