-- Version 0007 follows the reconciled coverage and authentication migrations.

alter table public.academias
  add column if not exists ativo boolean not null default true;

alter table public.alunos
  add column if not exists acesso_liberado boolean not null default true;

create or replace function public.usuario_e_admin_plataforma()
returns boolean
language sql stable
set search_path = public, pg_temp
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'platform_admin', false)
$$;

revoke all on function public.usuario_e_admin_plataforma() from public, anon;
grant execute on function public.usuario_e_admin_plataforma() to authenticated;

create or replace function public.minhas_academias()
returns setof uuid
language sql stable security definer
set search_path = public, pg_temp
as $$
  select e.academia_id
  from public.equipe e
  join public.academias a on a.id = e.academia_id
  where e.usuario_id = auth.uid()
    and a.ativo
$$;

create or replace function public.usuario_tem_papel(p_academia_id uuid, p_papeis text[])
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select public.usuario_e_admin_plataforma()
      or exists (
        select 1
        from public.equipe e
        join public.academias a on a.id = e.academia_id
        where e.academia_id = p_academia_id
          and e.usuario_id = auth.uid()
          and a.ativo
          and (
            e.papel::text = any(p_papeis)
            or coalesce(e.papeis::text[], array[]::text[]) && p_papeis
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
    join public.academias ac on ac.id = a.academia_id
    where a.id = p_aluno_id
      and a.academia_id = p_academia_id
      and a.usuario_id = auth.uid()
      and a.acesso_liberado
      and ac.ativo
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
    join public.academias ac on ac.id = a.academia_id
    join public.equipe e
      on e.id = a.professor_id
     and e.academia_id = a.academia_id
    where a.id = p_aluno_id
      and a.academia_id = p_academia_id
      and a.acesso_liberado
      and ac.ativo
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
    join public.academias ac on ac.id = c.academia_id
    join public.coberturas_personal_alunos ca
      on ca.cobertura_id = c.id
     and ca.academia_id = c.academia_id
    join public.alunos a
      on a.id = ca.aluno_id
     and a.academia_id = ca.academia_id
    join public.equipe e
      on e.id = c.substituto_id
     and e.academia_id = c.academia_id
    where c.academia_id = p_academia_id
      and ca.aluno_id = p_aluno_id
      and c.status = 'confirmada'
      and ac.ativo
      and a.acesso_liberado
      and e.usuario_id = auth.uid()
      and ((c.dia + c.inicio) at time zone 'America/Sao_Paulo') <= now()
      and now() < ((c.dia + c.fim) at time zone 'America/Sao_Paulo')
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
    join public.academias a on a.id = e.academia_id
    where e.id = p_equipe_id
      and e.academia_id = p_academia_id
      and e.usuario_id = auth.uid()
      and a.ativo
      and (
        e.papel::text in ('professor', 'personal')
        or coalesce(e.papeis::text[], array[]::text[]) && array['professor', 'personal']
      )
  )
$$;

create or replace function public.usuario_e_personal_da_cobertura(p_cobertura_id uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.coberturas_personal c
    join public.academias a on a.id = c.academia_id
    join public.equipe e
      on e.id = c.personal_id
     and e.academia_id = c.academia_id
    where c.id = p_cobertura_id
      and e.usuario_id = auth.uid()
      and a.ativo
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
    join public.academias a on a.id = c.academia_id
    join public.equipe e
      on e.id = c.substituto_id
     and e.academia_id = c.academia_id
    where c.id = p_cobertura_id
      and c.status = 'confirmada'
      and e.usuario_id = auth.uid()
      and a.ativo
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
    where c.id = p_cobertura_id
      and c.status = 'confirmada'
      and public.usuario_e_aluno(c.academia_id, ca.aluno_id)
      and c.dia >= timezone('America/Sao_Paulo', now())::date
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
  join public.academias ac on ac.id = c.academia_id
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
    and ac.ativo
    and a.acesso_liberado
    and e.usuario_id = auth.uid()
    and ((c.dia + c.inicio) at time zone 'America/Sao_Paulo') <= now()
    and now() < ((c.dia + c.fim) at time zone 'America/Sao_Paulo')
$$;

drop policy if exists aluno_ve_academia on public.academias;
create policy aluno_ve_academia on public.academias
  for select using (
    exists (
      select 1 from public.alunos a
      where a.academia_id = academias.id
        and public.usuario_e_aluno(a.academia_id, a.id)
    )
  );

create policy admin_gerencia_academias on public.academias
  for all using (public.usuario_e_admin_plataforma())
  with check (public.usuario_e_admin_plataforma());

create policy admin_ve_equipe on public.equipe
  for select using (public.usuario_e_admin_plataforma());

grant select, update on public.academias, public.alunos to authenticated;
