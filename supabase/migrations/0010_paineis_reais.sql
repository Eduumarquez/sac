-- 0010: painéis usando o banco de verdade.
-- * Colunas que as telas já usavam e o banco não tinha.
-- * Tabelas novas: produtos, vendas, créditos de sessões, exames e encaminhamentos.
-- * Acesso de cada papel:
--   - recepção: operação da academia (alunos, matrícula, check-in, cobrança,
--     agenda, loja), sem dados de saúde;
--   - personal, nutricionista e fisioterapia: só os alunos que atendem
--     (personal principal, nutricionista do aluno, fisio com encaminhamento,
--     ou cobertura ativa);
--   - aluno: o que é dele, a equipe e a loja da academia.

-- 1. Colunas que faltavam ------------------------------------------------------
alter table public.cobrancas add column if not exists metodo text check (metodo in ('pix', 'cartao', 'boleto'));
alter table public.treinos add column if not exists divisoes jsonb not null default '[]';
alter table public.avaliacoes_fisicas
  add column if not exists massa_magra_kg numeric(5,2),
  add column if not exists massa_muscular_kg numeric(5,2),
  add column if not exists agua_pct numeric(4,1),
  add column if not exists gordura_visceral numeric(4,1),
  add column if not exists metabolismo_basal_kcal integer,
  add column if not exists origem text check (origem in ('manual', 'bioimpedancia'));
alter table public.planos_alimentares add column if not exists restricoes text[] not null default '{}';
alter table public.contatos_retencao alter column pontuacao_risco set default 0;
alter type public.resultado_contato add value if not exists 'contatado';

create unique index if not exists anamneses_aluno_unico on public.anamneses (aluno_id);

-- 2. Tabelas novas -------------------------------------------------------------
create table if not exists public.produtos (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references public.academias(id) on delete cascade,
  nome text not null,
  categoria text not null check (categoria in ('suplemento', 'acessorio', 'pacote', 'servico')),
  preco_centavos integer not null check (preco_centavos >= 0),
  descricao text not null default '',
  estoque integer,
  emoji text not null default '',
  sessoes integer,
  papel text check (papel in ('personal', 'nutricionista', 'fisioterapeuta')),
  comissao_pct numeric(5,2),
  ativo boolean not null default true
);
create index if not exists produtos_academia_idx on public.produtos (academia_id);

create table if not exists public.vendas (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references public.academias(id) on delete cascade,
  aluno_id uuid not null references public.alunos(id) on delete cascade,
  data timestamptz not null default now(),
  itens jsonb not null default '[]',
  total_centavos integer not null check (total_centavos >= 0),
  status text not null check (status in ('pago', 'retirado')),
  origem text not null check (origem in ('app', 'recepcao'))
);
create index if not exists vendas_academia_idx on public.vendas (academia_id, data desc);

create table if not exists public.creditos (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references public.academias(id) on delete cascade,
  aluno_id uuid not null references public.alunos(id) on delete cascade,
  produto_id uuid references public.produtos(id) on delete set null,
  profissional_id uuid references public.equipe(id) on delete set null,
  sessoes_total integer not null check (sessoes_total > 0),
  usos jsonb not null default '[]',
  comprado_em timestamptz not null default now()
);
create index if not exists creditos_aluno_idx on public.creditos (aluno_id);

create table if not exists public.exames (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references public.academias(id) on delete cascade,
  aluno_id uuid not null references public.alunos(id) on delete cascade,
  data text not null,
  laboratorio text,
  arquivo_nome text,
  valores jsonb not null default '[]',
  enviado_por text not null check (enviado_por in ('aluno', 'nutricionista')),
  criado_em timestamptz not null default now()
);
create index if not exists exames_aluno_idx on public.exames (aluno_id);

create table if not exists public.encaminhamentos (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references public.academias(id) on delete cascade,
  aluno_id uuid not null references public.alunos(id) on delete cascade,
  de_id uuid references public.equipe(id) on delete set null,
  para_id uuid not null references public.equipe(id) on delete cascade,
  data timestamptz not null default now(),
  motivo text not null,
  status text not null default 'aberto' check (status in ('aberto', 'em_atendimento', 'liberado')),
  liberacao text,
  liberado_em timestamptz
);
create index if not exists encaminhamentos_aluno_idx on public.encaminhamentos (aluno_id);
create index if not exists encaminhamentos_para_idx on public.encaminhamentos (para_id);

do $$
declare t text;
begin
  foreach t in array array['produtos', 'vendas', 'creditos', 'exames', 'encaminhamentos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists dono_academia_gerencia on public.%I', t);
    execute format(
      'create policy dono_academia_gerencia on public.%I for all to authenticated using (public.usuario_tem_papel(academia_id, array[''dono''])) with check (public.usuario_tem_papel(academia_id, array[''dono'']))',
      t);
  end loop;
end $$;

-- 3. Quem atende o aluno -------------------------------------------------------
create or replace function public.usuario_atende_aluno(p_academia_id uuid, p_aluno_id uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select public.usuario_pode_ver_aluno(p_academia_id, p_aluno_id)
    or exists (
      select 1
      from public.alunos a
      join public.academias ac on ac.id = a.academia_id and ac.ativo
      join public.equipe e on e.academia_id = a.academia_id and e.usuario_id = auth.uid()
      where a.id = p_aluno_id
        and a.academia_id = p_academia_id
        and a.acesso_liberado
        and (
          (e.id = a.nutricionista_id
            and (e.papel::text = 'nutricionista' or 'nutricionista' = any(e.papeis::text[])))
          or ((e.papel::text = 'fisioterapeuta' or 'fisioterapeuta' = any(e.papeis::text[]))
            and exists (
              select 1 from public.encaminhamentos en
              where en.aluno_id = a.id and en.para_id = e.id
            ))
        )
    )
$$;

create or replace function public.usuario_e_recepcao(p_academia_id uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.equipe e
    join public.academias a on a.id = e.academia_id and a.ativo
    where e.academia_id = p_academia_id
      and e.usuario_id = auth.uid()
      and (e.papel::text = 'recepcao' or 'recepcao' = any(e.papeis::text[]))
  )
$$;

revoke all on function public.usuario_atende_aluno(uuid, uuid) from public, anon;
revoke all on function public.usuario_e_recepcao(uuid) from public, anon;
grant execute on function public.usuario_atende_aluno(uuid, uuid) to authenticated;
grant execute on function public.usuario_e_recepcao(uuid) to authenticated;

-- 4. Equipe que atende: dados de treino e saúde dos seus alunos -----------------
do $$
declare t text;
begin
  foreach t in array array[
    'treinos', 'avaliacoes_fisicas', 'planos_alimentares', 'consultas_nutricionais',
    'metas', 'notas_equipe', 'exames', 'encaminhamentos', 'agendamentos',
    'anamneses', 'creditos'
  ] loop
    execute format('drop policy if exists equipe_atende_aluno on public.%I', t);
    execute format(
      'create policy equipe_atende_aluno on public.%I for all to authenticated using (public.usuario_atende_aluno(academia_id, aluno_id)) with check (public.usuario_atende_aluno(academia_id, aluno_id))',
      t);
  end loop;
  foreach t in array array['feedbacks_treino', 'registros_carga', 'checkins'] loop
    execute format('drop policy if exists equipe_ve_aluno_atendido on public.%I', t);
    execute format(
      'create policy equipe_ve_aluno_atendido on public.%I for select to authenticated using (public.usuario_atende_aluno(academia_id, aluno_id))',
      t);
  end loop;
end $$;

drop policy if exists equipe_ve_aluno_atendido on public.alunos;
create policy equipe_ve_aluno_atendido on public.alunos
  for select to authenticated using (public.usuario_atende_aluno(academia_id, id));

-- O fisioterapeuta vê os encaminhamentos feitos para ele (é assim que passa a atender).
drop policy if exists fisio_ve_encaminhamento on public.encaminhamentos;
create policy fisio_ve_encaminhamento on public.encaminhamentos
  for all to authenticated
  using (exists (select 1 from public.equipe e where e.id = para_id and e.usuario_id = auth.uid()))
  with check (exists (select 1 from public.equipe e where e.id = para_id and e.usuario_id = auth.uid()));

-- 5. Recepção: operação da academia, sem dados de saúde ------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'alunos', 'anamneses', 'checkins', 'cobrancas', 'acessos', 'lembretes_cobranca',
    'pedidos_cancelamento', 'aulas', 'reservas_aula', 'agendamentos', 'produtos',
    'vendas', 'creditos', 'contatos_retencao', 'notas_equipe'
  ] loop
    execute format('drop policy if exists recepcao_opera on public.%I', t);
    execute format(
      'create policy recepcao_opera on public.%I for all to authenticated using (public.usuario_e_recepcao(academia_id)) with check (public.usuario_e_recepcao(academia_id))',
      t);
  end loop;
end $$;

-- 6. Toda a equipe da academia vê planos, aulas, reservas e produtos -----------
do $$
declare t text;
begin
  foreach t in array array['planos', 'aulas', 'reservas_aula', 'produtos'] loop
    execute format('drop policy if exists equipe_ve_academia_toda on public.%I', t);
    execute format(
      'create policy equipe_ve_academia_toda on public.%I for select to authenticated using (academia_id in (select public.minhas_academias()))',
      t);
  end loop;
end $$;

drop policy if exists equipe_marca_reserva on public.reservas_aula;
create policy equipe_marca_reserva on public.reservas_aula
  for all to authenticated
  using (academia_id in (select public.minhas_academias()))
  with check (academia_id in (select public.minhas_academias()));

-- 7. Aluno ---------------------------------------------------------------------
drop policy if exists aluno_ve_equipe on public.equipe;
create policy aluno_ve_equipe on public.equipe
  for select to authenticated using (
    exists (
      select 1 from public.alunos a
      where a.academia_id = equipe.academia_id
        and public.usuario_e_aluno(a.academia_id, a.id)
    )
  );

drop policy if exists aluno_ve_produtos on public.produtos;
create policy aluno_ve_produtos on public.produtos
  for select to authenticated using (
    ativo and exists (
      select 1 from public.alunos a
      where a.academia_id = produtos.academia_id
        and public.usuario_e_aluno(a.academia_id, a.id)
    )
  );

do $$
declare t text;
begin
  foreach t in array array['vendas', 'creditos', 'encaminhamentos', 'anamneses', 'notas_equipe'] loop
    execute format('drop policy if exists aluno_ve_proprio on public.%I', t);
    execute format(
      'create policy aluno_ve_proprio on public.%I for select to authenticated using (public.usuario_e_aluno(academia_id, aluno_id))',
      t);
  end loop;
end $$;

drop policy if exists aluno_gerencia_exames on public.exames;
create policy aluno_gerencia_exames on public.exames
  for all to authenticated
  using (public.usuario_e_aluno(academia_id, aluno_id))
  with check (public.usuario_e_aluno(academia_id, aluno_id) and enviado_por = 'aluno');

drop policy if exists aluno_escreve_recado on public.notas_equipe;
create policy aluno_escreve_recado on public.notas_equipe
  for insert to authenticated
  with check (public.usuario_e_aluno(academia_id, aluno_id) and autor_id is null);
