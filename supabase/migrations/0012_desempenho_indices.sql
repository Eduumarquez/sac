-- 0012: desempenho (apontado pelo verificador do Supabase).
-- * Índice em toda chave estrangeira que ainda não tinha (deixa as regras de
--   acesso e os filtros por academia/aluno rápidos com muitos dados).
-- * Remove 3 índices duplicados.
-- * Duas regras de acesso passam a calcular o usuário uma vez por consulta.

create index if not exists alunos_usuario_id_fk_idx on public.alunos (usuario_id);
create index if not exists alunos_plano_id_fk_idx on public.alunos (plano_id);
create index if not exists alunos_professor_id_fk_idx on public.alunos (professor_id);
create index if not exists alunos_nutricionista_id_fk_idx on public.alunos (nutricionista_id);
create index if not exists checkins_academia_id_fk_idx on public.checkins (academia_id);
create index if not exists cobrancas_academia_id_fk_idx on public.cobrancas (academia_id);
create index if not exists treinos_academia_id_fk_idx on public.treinos (academia_id);
create index if not exists treinos_aluno_id_fk_idx on public.treinos (aluno_id);
create index if not exists treinos_professor_id_fk_idx on public.treinos (professor_id);
create index if not exists equipe_usuario_id_fk_idx on public.equipe (usuario_id);
create index if not exists planos_academia_id_fk_idx on public.planos (academia_id);
create index if not exists exercicios_treino_treino_id_fk_idx on public.exercicios_treino (treino_id);
create index if not exists registros_carga_academia_id_fk_idx on public.registros_carga (academia_id);
create index if not exists registros_carga_aluno_id_fk_idx on public.registros_carga (aluno_id);
create index if not exists contatos_retencao_academia_id_fk_idx on public.contatos_retencao (academia_id);
create index if not exists contatos_retencao_aluno_id_fk_idx on public.contatos_retencao (aluno_id);
create index if not exists contatos_retencao_responsavel_id_fk_idx on public.contatos_retencao (responsavel_id);
create index if not exists anamneses_academia_id_fk_idx on public.anamneses (academia_id);
create index if not exists avaliacoes_fisicas_academia_id_fk_idx on public.avaliacoes_fisicas (academia_id);
create index if not exists avaliacoes_fisicas_personal_id_fk_idx on public.avaliacoes_fisicas (personal_id);
create index if not exists planos_alimentares_academia_id_fk_idx on public.planos_alimentares (academia_id);
create index if not exists planos_alimentares_aluno_id_fk_idx on public.planos_alimentares (aluno_id);
create index if not exists planos_alimentares_nutricionista_id_fk_idx on public.planos_alimentares (nutricionista_id);
create index if not exists consultas_nutricionais_academia_id_fk_idx on public.consultas_nutricionais (academia_id);
create index if not exists consultas_nutricionais_nutricionista_id_fk_idx on public.consultas_nutricionais (nutricionista_id);
create index if not exists notas_equipe_academia_id_fk_idx on public.notas_equipe (academia_id);
create index if not exists notas_equipe_autor_id_fk_idx on public.notas_equipe (autor_id);
create index if not exists feedbacks_treino_academia_id_fk_idx on public.feedbacks_treino (academia_id);
create index if not exists metas_academia_id_fk_idx on public.metas (academia_id);
create index if not exists metas_criada_por_fk_idx on public.metas (criada_por);
create index if not exists pedidos_cancelamento_aluno_id_fk_idx on public.pedidos_cancelamento (aluno_id);
create index if not exists aulas_profissional_id_fk_idx on public.aulas (profissional_id);
create index if not exists reservas_aula_aluno_id_fk_idx on public.reservas_aula (aluno_id);
create index if not exists reservas_aula_academia_id_fk_idx on public.reservas_aula (academia_id);
create index if not exists agendamentos_academia_id_fk_idx on public.agendamentos (academia_id);
create index if not exists agendamentos_aluno_id_fk_idx on public.agendamentos (aluno_id);
create index if not exists acessos_aluno_id_fk_idx on public.acessos (aluno_id);
create index if not exists lembretes_cobranca_academia_id_fk_idx on public.lembretes_cobranca (academia_id);
create index if not exists coberturas_personal_personal_academia_fk_idx on public.coberturas_personal (personal_id, academia_id);
create index if not exists coberturas_personal_substituto_academia_fk_idx on public.coberturas_personal (substituto_id, academia_id);
create index if not exists coberturas_personal_alunos_academia_id_fk_idx on public.coberturas_personal_alunos (academia_id);
create index if not exists coberturas_personal_alunos_aluno_academia_fk_idx on public.coberturas_personal_alunos (aluno_id, academia_id);
create index if not exists coberturas_ag_academia_id_fk_idx on public.coberturas_personal_agendamentos (academia_id);
create index if not exists coberturas_ag_cobertura_academia_aluno_fk_idx on public.coberturas_personal_agendamentos (cobertura_id, academia_id, aluno_id);
create index if not exists coberturas_ag_agendamento_academia_aluno_fk_idx on public.coberturas_personal_agendamentos (agendamento_id, academia_id, aluno_id);
create index if not exists videos_exercicios_atualizado_por_fk_idx on public.videos_exercicios (atualizado_por);
create index if not exists academias_criado_por_fk_idx on public.academias (criado_por);
create index if not exists convites_equipe_criado_por_fk_idx on public.convites_equipe (criado_por);
create index if not exists convites_equipe_equipe_id_fk_idx on public.convites_equipe (equipe_id);
create index if not exists gastos_aquisicao_criado_por_fk_idx on public.gastos_aquisicao (criado_por);
create index if not exists vendas_aluno_id_fk_idx on public.vendas (aluno_id);
create index if not exists creditos_academia_id_fk_idx on public.creditos (academia_id);
create index if not exists creditos_produto_id_fk_idx on public.creditos (produto_id);
create index if not exists creditos_profissional_id_fk_idx on public.creditos (profissional_id);
create index if not exists exames_academia_id_fk_idx on public.exames (academia_id);
create index if not exists encaminhamentos_academia_id_fk_idx on public.encaminhamentos (academia_id);
create index if not exists encaminhamentos_de_id_fk_idx on public.encaminhamentos (de_id);

-- Índices duplicados (ficam os criados na 0006).
drop index if exists public.coberturas_personal_academia_id_dia_status_idx;
drop index if exists public.coberturas_personal_agendamentos_aluno_id_cobertura_id_idx;
drop index if exists public.coberturas_personal_alunos_aluno_id_cobertura_id_idx;

-- Usuário calculado uma vez por consulta, não por linha.
drop policy if exists dono_remove_equipe on public.equipe;
create policy dono_remove_equipe on public.equipe
  for delete to authenticated using (
    usuario_id <> (select auth.uid()) and public.usuario_tem_papel(academia_id, array['dono'])
  );

drop policy if exists fisio_ve_encaminhamento on public.encaminhamentos;
create policy fisio_ve_encaminhamento on public.encaminhamentos
  for all to authenticated
  using (exists (select 1 from public.equipe e where e.id = para_id and e.usuario_id = (select auth.uid())))
  with check (exists (select 1 from public.equipe e where e.id = para_id and e.usuario_id = (select auth.uid())));
