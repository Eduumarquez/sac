-- Pilot access boundaries: owner, assigned professor, student, and active cover.
-- Version 0006 follows main's existing 0004 coverage migration and 0005 auth.

alter type papel_equipe add value if not exists 'nutricionista';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.equipe'::regclass
      and conname = 'equipe_id_academia_piloto_key'
  ) then
    alter table public.equipe
      add constraint equipe_id_academia_piloto_key unique (id, academia_id);
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.alunos'::regclass
      and conname = 'alunos_id_academia_piloto_key'
  ) then
    alter table public.alunos
      add constraint alunos_id_academia_piloto_key unique (id, academia_id);
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.agendamentos'::regclass
      and conname = 'agendamentos_id_academia_aluno_key'
  ) then
    alter table public.agendamentos
      add constraint agendamentos_id_academia_aluno_key
      unique (id, academia_id, aluno_id);
  end if;
end $$;

create table if not exists public.coberturas_personal (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references public.academias(id) on delete cascade,
  personal_id uuid not null,
  substituto_id uuid not null,
  dia date not null,
  inicio time not null,
  fim time not null,
  status text not null default 'confirmada'
    check (status in ('confirmada', 'cancelada')),
  criada_em timestamptz not null default now(),
  check (personal_id <> substituto_id),
  check (fim > inicio),
  unique (id, academia_id),
  foreign key (personal_id, academia_id)
    references public.equipe(id, academia_id) on delete restrict,
  foreign key (substituto_id, academia_id)
    references public.equipe(id, academia_id) on delete restrict
);

create table if not exists public.coberturas_personal_alunos (
  academia_id uuid not null references public.academias(id) on delete cascade,
  cobertura_id uuid not null,
  aluno_id uuid not null,
  primary key (cobertura_id, aluno_id),
  unique (cobertura_id, academia_id, aluno_id),
  foreign key (cobertura_id, academia_id)
    references public.coberturas_personal(id, academia_id) on delete cascade,
  foreign key (aluno_id, academia_id)
    references public.alunos(id, academia_id) on delete cascade
);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.coberturas_personal'::regclass
      and conname = 'coberturas_personal_personal_academia_fkey'
  ) then
    alter table public.coberturas_personal
      add constraint coberturas_personal_personal_academia_fkey
      foreign key (personal_id, academia_id)
      references public.equipe(id, academia_id) on delete restrict;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.coberturas_personal'::regclass
      and conname = 'coberturas_personal_substituto_academia_fkey'
  ) then
    alter table public.coberturas_personal
      add constraint coberturas_personal_substituto_academia_fkey
      foreign key (substituto_id, academia_id)
      references public.equipe(id, academia_id) on delete restrict;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.coberturas_personal_alunos'::regclass
      and conname = 'coberturas_personal_alunos_composto_key'
  ) then
    alter table public.coberturas_personal_alunos
      add constraint coberturas_personal_alunos_composto_key
      unique (cobertura_id, academia_id, aluno_id);
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.coberturas_personal_alunos'::regclass
      and conname = 'coberturas_personal_alunos_aluno_academia_fkey'
  ) then
    alter table public.coberturas_personal_alunos
      add constraint coberturas_personal_alunos_aluno_academia_fkey
      foreign key (aluno_id, academia_id)
      references public.alunos(id, academia_id) on delete cascade;
  end if;
end $$;

create table if not exists public.coberturas_personal_agendamentos (
  academia_id uuid not null references public.academias(id) on delete cascade,
  cobertura_id uuid not null,
  agendamento_id uuid not null,
  aluno_id uuid not null,
  primary key (cobertura_id, agendamento_id),
  constraint cobertura_agendamento_aluno_cobertura_fkey
    foreign key (cobertura_id, academia_id, aluno_id)
    references public.coberturas_personal_alunos(cobertura_id, academia_id, aluno_id)
    on delete cascade,
  foreign key (agendamento_id, academia_id, aluno_id)
    references public.agendamentos(id, academia_id, aluno_id)
    on delete cascade
);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.coberturas_personal_agendamentos'::regclass
      and conname = 'cobertura_agendamento_aluno_cobertura_fkey'
  ) then
    alter table public.coberturas_personal_agendamentos
      add constraint cobertura_agendamento_aluno_cobertura_fkey
      foreign key (cobertura_id, academia_id, aluno_id)
      references public.coberturas_personal_alunos(cobertura_id, academia_id, aluno_id)
      on delete cascade;
  end if;
end $$;

create index if not exists coberturas_personal_academia_dia_status_idx
  on public.coberturas_personal (academia_id, dia, status);
create index if not exists coberturas_personal_alunos_aluno_idx
  on public.coberturas_personal_alunos (aluno_id, cobertura_id);
create index if not exists coberturas_personal_agendamentos_aluno_idx
  on public.coberturas_personal_agendamentos (aluno_id, cobertura_id);

create or replace function public.usuario_tem_papel(p_academia_id uuid, p_papeis text[])
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.equipe e
    where e.academia_id = p_academia_id
      and e.usuario_id = auth.uid()
      and (
        e.papel::text = any(p_papeis)
        or coalesce(e.papeis::text[], array[]::text[]) && p_papeis
      )
  )
$$;

create or replace function public.equipe_tem_papel(
  p_academia_id uuid,
  p_equipe_id uuid,
  p_papeis text[]
)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.equipe e
    where e.id = p_equipe_id
      and e.academia_id = p_academia_id
      and (
        e.papel::text = any(p_papeis)
        or coalesce(e.papeis::text[], array[]::text[]) && p_papeis
      )
  )
$$;

create or replace function public.usuario_e_personal(p_academia_id uuid, p_equipe_id uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.equipe e
    where e.id = p_equipe_id
      and e.academia_id = p_academia_id
      and e.usuario_id = auth.uid()
      and (
        e.papel::text in ('professor', 'personal')
        or coalesce(e.papeis::text[], array[]::text[]) && array['professor', 'personal']
      )
  )
$$;

create or replace function public.usuario_e_aluno(p_academia_id uuid, p_aluno_id uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.alunos a
    where a.id = p_aluno_id
      and a.academia_id = p_academia_id
      and a.usuario_id = auth.uid()
  )
$$;

create or replace function public.usuario_e_professor_principal(p_academia_id uuid, p_aluno_id uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.alunos a
    join public.equipe e
      on e.id = a.professor_id
     and e.academia_id = a.academia_id
    where a.id = p_aluno_id
      and a.academia_id = p_academia_id
      and e.usuario_id = auth.uid()
      and (
        e.papel::text in ('professor', 'personal')
        or coalesce(e.papeis::text[], array[]::text[]) && array['professor', 'personal']
      )
  )
$$;

create or replace function public.usuario_tem_cobertura_ativa(p_academia_id uuid, p_aluno_id uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.coberturas_personal c
    join public.coberturas_personal_alunos ca
      on ca.cobertura_id = c.id
     and ca.academia_id = c.academia_id
    join public.equipe e
      on e.id = c.substituto_id
     and e.academia_id = c.academia_id
    where c.academia_id = p_academia_id
      and ca.aluno_id = p_aluno_id
      and c.status = 'confirmada'
      and e.usuario_id = auth.uid()
      and ((c.dia + c.inicio) at time zone 'America/Sao_Paulo') <= now()
      and now() < ((c.dia + c.fim) at time zone 'America/Sao_Paulo')
  )
$$;

create or replace function public.usuario_pode_ver_aluno(p_academia_id uuid, p_aluno_id uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select public.usuario_e_professor_principal(p_academia_id, p_aluno_id)
      or public.usuario_tem_cobertura_ativa(p_academia_id, p_aluno_id)
$$;

create or replace function public.usuario_e_personal_da_cobertura(p_cobertura_id uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.coberturas_personal c
    join public.equipe e
      on e.id = c.personal_id
     and e.academia_id = c.academia_id
    where c.id = p_cobertura_id
      and e.usuario_id = auth.uid()
      and (
        e.papel::text in ('professor', 'personal')
        or coalesce(e.papeis::text[], array[]::text[]) && array['professor', 'personal']
      )
  )
$$;

create or replace function public.usuario_e_substituto_ativo(p_cobertura_id uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.coberturas_personal c
    join public.equipe e
      on e.id = c.substituto_id
     and e.academia_id = c.academia_id
    where c.id = p_cobertura_id
      and c.status = 'confirmada'
      and e.usuario_id = auth.uid()
      and ((c.dia + c.inicio) at time zone 'America/Sao_Paulo') <= now()
      and now() < ((c.dia + c.fim) at time zone 'America/Sao_Paulo')
  )
$$;

create or replace function public.usuario_e_aluno_da_cobertura(p_cobertura_id uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.coberturas_personal c
    join public.coberturas_personal_alunos ca
      on ca.cobertura_id = c.id
     and ca.academia_id = c.academia_id
    join public.alunos a
      on a.id = ca.aluno_id
     and a.academia_id = ca.academia_id
    where c.id = p_cobertura_id
      and c.status = 'confirmada'
      and a.usuario_id = auth.uid()
      and c.dia >= timezone('America/Sao_Paulo', now())::date
  )
$$;

create or replace function public.usuario_pode_ver_agendamento_cobertura(p_agendamento_id uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.coberturas_personal_agendamentos ca
    where ca.agendamento_id = p_agendamento_id
      and public.usuario_e_substituto_ativo(ca.cobertura_id)
  )
$$;

create or replace function public.listar_coberturas_ativas_do_substituto()
returns table (
  cobertura_id uuid,
  aluno_id uuid,
  aluno_nome text,
  dia date,
  inicio time,
  fim time
)
language sql stable security definer
set search_path = public, pg_temp
as $$
  select c.id, a.id, a.nome, c.dia, c.inicio, c.fim
  from public.coberturas_personal c
  join public.coberturas_personal_alunos ca
    on ca.cobertura_id = c.id
   and ca.academia_id = c.academia_id
  join public.alunos a
    on a.id = ca.aluno_id
   and a.academia_id = ca.academia_id
  join public.equipe e
    on e.id = c.substituto_id
   and e.academia_id = c.academia_id
  where c.status = 'confirmada'
    and e.usuario_id = auth.uid()
    and ((c.dia + c.inicio) at time zone 'America/Sao_Paulo') <= now()
    and now() < ((c.dia + c.fim) at time zone 'America/Sao_Paulo')
$$;

revoke all on function public.listar_coberturas_ativas_do_substituto() from public, anon;
grant execute on function public.listar_coberturas_ativas_do_substituto() to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array[
    'planos', 'alunos', 'checkins', 'cobrancas', 'treinos', 'registros_carga',
    'contatos_retencao', 'anamneses', 'avaliacoes_fisicas', 'planos_alimentares',
    'consultas_nutricionais', 'notas_equipe', 'feedbacks_treino', 'metas',
    'pedidos_cancelamento', 'aulas', 'reservas_aula', 'agendamentos', 'acessos',
    'lembretes_cobranca'
  ]
  loop
    execute format('drop policy if exists equipe_da_academia on public.%I', t);
    execute format(
      'create policy dono_academia_gerencia on public.%I for all using (public.usuario_tem_papel(academia_id, array[''dono''])) with check (public.usuario_tem_papel(academia_id, array[''dono'']))',
      t
    );
  end loop;
end $$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'checkins', 'cobrancas', 'treinos', 'registros_carga',
    'avaliacoes_fisicas', 'planos_alimentares', 'consultas_nutricionais',
    'feedbacks_treino', 'metas', 'agendamentos'
  ]
  loop
    execute format('drop policy if exists aluno_ve_proprio on public.%I', t);
    execute format(
      'create policy aluno_ve_proprio on public.%I for select using (public.usuario_e_aluno(academia_id, aluno_id))',
      t
    );
  end loop;
end $$;

drop policy if exists aluno_ve_cadastro on public.alunos;
create policy aluno_ve_cadastro on public.alunos
  for select using (public.usuario_e_aluno(academia_id, id));

drop policy if exists aluno_registra_checkin on public.checkins;
create policy aluno_registra_checkin on public.checkins
  for insert with check (public.usuario_e_aluno(academia_id, aluno_id));

drop policy if exists aluno_registra_carga on public.registros_carga;
create policy aluno_registra_carga on public.registros_carga
  for insert with check (public.usuario_e_aluno(academia_id, aluno_id));

drop policy if exists aluno_avalia_treino on public.feedbacks_treino;
create policy aluno_avalia_treino on public.feedbacks_treino
  for insert with check (public.usuario_e_aluno(academia_id, aluno_id));

drop policy if exists aluno_ve_aulas on public.aulas;
create policy aluno_ve_aulas on public.aulas
  for select using (
    exists (
      select 1 from public.alunos a
      where a.academia_id = aulas.academia_id
        and public.usuario_e_aluno(a.academia_id, a.id)
    )
  );

drop policy if exists aluno_reserva on public.reservas_aula;
create policy aluno_reserva on public.reservas_aula
  for all using (public.usuario_e_aluno(academia_id, aluno_id))
  with check (public.usuario_e_aluno(academia_id, aluno_id));

drop policy if exists aluno_pede_cancelamento on public.pedidos_cancelamento;
create policy aluno_pede_cancelamento on public.pedidos_cancelamento
  for insert with check (
    public.usuario_e_aluno(academia_id, aluno_id)
    and origem = 'app'
  );

drop policy if exists equipe_exercicios on public.exercicios_treino;
create policy dono_gerencia_exercicios on public.exercicios_treino
  for all using (
    exists (
      select 1 from public.treinos t
      where t.id = exercicios_treino.treino_id
        and public.usuario_tem_papel(t.academia_id, array['dono'])
    )
  )
  with check (
    exists (
      select 1 from public.treinos t
      where t.id = exercicios_treino.treino_id
        and public.usuario_tem_papel(t.academia_id, array['dono'])
    )
  );

create policy professor_ve_alunos_atribuidos on public.alunos
  for select using (public.usuario_e_professor_principal(academia_id, id));

create policy aluno_ve_propria_academia on public.academias
  for select using (
    exists (
      select 1 from public.alunos a
      where a.academia_id = academias.id
        and public.usuario_e_aluno(a.academia_id, a.id)
    )
  );

create policy aluno_ve_plano_proprio on public.planos
  for select using (
    exists (
      select 1 from public.alunos a
      where a.plano_id = planos.id
        and a.academia_id = planos.academia_id
        and public.usuario_e_aluno(a.academia_id, a.id)
    )
  );

drop policy if exists aluno_ve_meta on public.metas;
create policy aluno_ve_meta on public.metas
  for select using (public.usuario_e_aluno(academia_id, aluno_id));

drop policy if exists aluno_ve_agendamentos on public.agendamentos;
create policy aluno_ve_agendamentos on public.agendamentos
  for select using (public.usuario_e_aluno(academia_id, aluno_id));

create policy professor_ve_treino_atribuido on public.treinos
  for select using (public.usuario_pode_ver_aluno(academia_id, aluno_id));

create policy professor_gerencia_treino_atribuido on public.treinos
  for all using (public.usuario_e_professor_principal(academia_id, aluno_id))
  with check (public.usuario_e_professor_principal(academia_id, aluno_id));

create policy professor_ve_exercicios_atribuidos on public.exercicios_treino
  for select using (
    exists (
      select 1 from public.treinos t
      where t.id = exercicios_treino.treino_id
        and public.usuario_pode_ver_aluno(t.academia_id, t.aluno_id)
    )
  );

create policy aluno_ve_exercicios_proprios on public.exercicios_treino
  for select using (
    exists (
      select 1 from public.treinos t
      where t.id = exercicios_treino.treino_id
        and public.usuario_e_aluno(t.academia_id, t.aluno_id)
    )
  );

create policy professor_gerencia_exercicios_atribuidos on public.exercicios_treino
  for all using (
    exists (
      select 1 from public.treinos t
      where t.id = exercicios_treino.treino_id
        and public.usuario_e_professor_principal(t.academia_id, t.aluno_id)
    )
  )
  with check (
    exists (
      select 1 from public.treinos t
      where t.id = exercicios_treino.treino_id
        and public.usuario_e_professor_principal(t.academia_id, t.aluno_id)
    )
  );

create policy professor_ve_checkins_atribuidos on public.checkins
  for select using (public.usuario_e_professor_principal(academia_id, aluno_id));

create policy professor_ve_cargas_atribuidas on public.registros_carga
  for select using (public.usuario_e_professor_principal(academia_id, aluno_id));

create policy professor_gerencia_agendamento_atribuido on public.agendamentos
  for all using (public.usuario_e_professor_principal(academia_id, aluno_id))
  with check (public.usuario_e_professor_principal(academia_id, aluno_id));

create policy substituto_ve_agendamento_em_cobertura on public.agendamentos
  for select using (public.usuario_pode_ver_agendamento_cobertura(id));

alter table public.coberturas_personal enable row level security;
alter table public.coberturas_personal_alunos enable row level security;
alter table public.coberturas_personal_agendamentos enable row level security;

drop policy if exists equipe_gerencia_coberturas on public.coberturas_personal;
drop policy if exists aluno_ve_cobertura_propria on public.coberturas_personal;
drop policy if exists equipe_gerencia_alunos_cobertura on public.coberturas_personal_alunos;
drop policy if exists aluno_ve_vinculo_cobertura_propria on public.coberturas_personal_alunos;
drop policy if exists equipe_gerencia_agendamentos_cobertura on public.coberturas_personal_agendamentos;
drop policy if exists aluno_ve_agendamento_cobertura_proprio on public.coberturas_personal_agendamentos;

create policy dono_gerencia_coberturas on public.coberturas_personal
  for all using (public.usuario_tem_papel(academia_id, array['dono']))
  with check (
    public.usuario_tem_papel(academia_id, array['dono'])
    and public.equipe_tem_papel(academia_id, personal_id, array['professor', 'personal'])
    and public.equipe_tem_papel(academia_id, substituto_id, array['professor', 'personal'])
  );

create policy personal_gerencia_propria_cobertura on public.coberturas_personal
  for all using (public.usuario_e_personal_da_cobertura(id))
  with check (
    public.usuario_e_personal(academia_id, personal_id)
    and public.equipe_tem_papel(academia_id, personal_id, array['professor', 'personal'])
    and public.equipe_tem_papel(academia_id, substituto_id, array['professor', 'personal'])
  );

create policy aluno_ve_cobertura_futura on public.coberturas_personal
  for select using (public.usuario_e_aluno_da_cobertura(id));

create policy substituto_ve_cobertura_ativa on public.coberturas_personal
  for select using (public.usuario_e_substituto_ativo(id));

create policy dono_gerencia_alunos_cobertura on public.coberturas_personal_alunos
  for all using (public.usuario_tem_papel(academia_id, array['dono']))
  with check (public.usuario_tem_papel(academia_id, array['dono']));

create policy personal_gerencia_alunos_cobertura on public.coberturas_personal_alunos
  for all using (public.usuario_e_personal_da_cobertura(cobertura_id))
  with check (public.usuario_e_personal_da_cobertura(cobertura_id));

create policy substituto_ve_alunos_cobertura_ativa on public.coberturas_personal_alunos
  for select using (public.usuario_e_substituto_ativo(cobertura_id));

create policy aluno_ve_vinculo_cobertura on public.coberturas_personal_alunos
  for select using (public.usuario_e_aluno(academia_id, aluno_id));

create policy dono_gerencia_agendamentos_cobertura on public.coberturas_personal_agendamentos
  for all using (public.usuario_tem_papel(academia_id, array['dono']))
  with check (public.usuario_tem_papel(academia_id, array['dono']));

create policy personal_gerencia_agendamentos_cobertura on public.coberturas_personal_agendamentos
  for all using (public.usuario_e_personal_da_cobertura(cobertura_id))
  with check (public.usuario_e_personal_da_cobertura(cobertura_id));

create policy substituto_ve_agendamentos_cobertura_ativa on public.coberturas_personal_agendamentos
  for select using (public.usuario_e_substituto_ativo(cobertura_id));

create policy aluno_ve_agendamento_cobertura on public.coberturas_personal_agendamentos
  for select using (public.usuario_e_aluno(academia_id, aluno_id));

grant select, insert, update, delete on public.coberturas_personal to authenticated;
grant select, insert, update, delete on public.coberturas_personal_alunos to authenticated;
grant select, insert, update, delete on public.coberturas_personal_agendamentos to authenticated;
revoke all on public.coberturas_personal from anon;
revoke all on public.coberturas_personal_alunos from anon;
revoke all on public.coberturas_personal_agendamentos from anon;
