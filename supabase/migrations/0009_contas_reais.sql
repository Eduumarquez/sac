-- 0009: contas reais.
-- * Fecha as funções auxiliares para quem não entrou.
-- * Dono cria a própria academia (criar_academia).
-- * Aluno ganha acesso quando cria conta com o e-mail da matrícula e o confirma
--   (vincular_minha_conta, chamada a cada login).
-- * Dono convida a equipe por e-mail (convites_equipe / convidar_equipe).
-- * Admin da plataforma: assinatura por academia, gastos de aquisição e contas.

-- 1. Funções auxiliares das regras de acesso: só para quem entrou -------------
do $$
declare f text;
begin
  foreach f in array array[
    'public.equipe_tem_papel(uuid, uuid, text[])',
    'public.meu_aluno_id()',
    'public.minhas_academias()',
    'public.usuario_e_aluno(uuid, uuid)',
    'public.usuario_e_aluno_da_cobertura(uuid)',
    'public.usuario_e_personal(uuid, uuid)',
    'public.usuario_e_personal_da_cobertura(uuid)',
    'public.usuario_e_professor_principal(uuid, uuid)',
    'public.usuario_e_substituto_ativo(uuid)',
    'public.usuario_pode_ver_agendamento_cobertura(uuid)',
    'public.usuario_pode_ver_aluno(uuid, uuid)',
    'public.usuario_tem_cobertura_ativa(uuid, uuid)',
    'public.usuario_tem_papel(uuid, text[])'
  ]
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- 2. Academias como clientes da plataforma -----------------------------------
alter table public.academias
  add column if not exists criado_por uuid references auth.users(id) on delete set null,
  add column if not exists valor_assinatura_centavos integer not null default 0
    check (valor_assinatura_centavos >= 0),
  add column if not exists cancelada_em timestamptz;

create index if not exists alunos_email_minusculo_idx on public.alunos (lower(btrim(email)));

-- 3. Convites da equipe -------------------------------------------------------
create table if not exists public.convites_equipe (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references public.academias(id) on delete cascade,
  email text not null check (email = lower(btrim(email)) and email like '%_@_%'),
  nome text not null check (length(btrim(nome)) > 0),
  papeis public.papel_equipe[] not null
    check (cardinality(papeis) > 0 and not ('dono' = any(papeis))),
  criado_por uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now(),
  aceito_em timestamptz,
  equipe_id uuid references public.equipe(id) on delete set null
);
create unique index if not exists convites_equipe_pendente_unico
  on public.convites_equipe (academia_id, email) where aceito_em is null;
create index if not exists convites_equipe_email_idx on public.convites_equipe (email) where aceito_em is null;

alter table public.convites_equipe enable row level security;
revoke all on public.convites_equipe from anon;
grant select, delete on public.convites_equipe to authenticated;

drop policy if exists dono_ve_convites on public.convites_equipe;
create policy dono_ve_convites on public.convites_equipe
  for select to authenticated using (public.usuario_tem_papel(academia_id, array['dono']));

drop policy if exists dono_cancela_convites on public.convites_equipe;
create policy dono_cancela_convites on public.convites_equipe
  for delete to authenticated using (
    aceito_em is null and public.usuario_tem_papel(academia_id, array['dono'])
  );

-- O dono tira alguém da equipe (mas não a si mesmo).
drop policy if exists dono_remove_equipe on public.equipe;
create policy dono_remove_equipe on public.equipe
  for delete to authenticated using (
    usuario_id <> auth.uid() and public.usuario_tem_papel(academia_id, array['dono'])
  );

-- 4. Dono cria a academia -----------------------------------------------------
create or replace function public.criar_academia(
  p_nome text,
  p_nome_responsavel text,
  p_cnpj text default null
)
returns uuid
language plpgsql volatile security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_academia uuid;
begin
  if v_uid is null then
    raise exception 'Entre na sua conta para criar a academia.' using errcode = '28000';
  end if;
  if not exists (select 1 from auth.users u where u.id = v_uid and u.email_confirmed_at is not null) then
    raise exception 'Confirme seu e-mail antes de criar a academia.' using errcode = '28000';
  end if;
  if length(btrim(coalesce(p_nome, ''))) < 2 then
    raise exception 'Informe o nome da academia.' using errcode = '22023';
  end if;
  if length(btrim(coalesce(p_nome_responsavel, ''))) < 2 then
    raise exception 'Informe o seu nome.' using errcode = '22023';
  end if;
  if (select count(*) from public.academias a where a.criado_por = v_uid) >= 5 then
    raise exception 'Limite de academias por conta atingido. Fale com o suporte.' using errcode = '22023';
  end if;

  insert into public.academias (nome, cnpj, criado_por)
  values (btrim(p_nome), nullif(btrim(coalesce(p_cnpj, '')), ''), v_uid)
  returning id into v_academia;

  insert into public.equipe (academia_id, usuario_id, nome, papel, papeis)
  values (v_academia, v_uid, btrim(p_nome_responsavel), 'dono', array['dono']::public.papel_equipe[]);

  return v_academia;
end
$$;

-- 5. Liga a conta às matrículas e convites do mesmo e-mail ---------------------
create or replace function public.vincular_minha_conta()
returns jsonb
language plpgsql volatile security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_confirmado timestamptz;
  v_alunos integer := 0;
  v_equipe integer := 0;
  v_equipe_id uuid;
  c record;
begin
  if v_uid is null then
    return jsonb_build_object('email_confirmado', false, 'alunos', 0, 'equipe', 0);
  end if;

  select lower(btrim(u.email)), u.email_confirmed_at
    into v_email, v_confirmado
  from auth.users u where u.id = v_uid;

  -- Sem e-mail confirmado ninguém é ligado: evita alguém usar o e-mail de outra pessoa.
  if v_email is null or v_confirmado is null then
    return jsonb_build_object('email_confirmado', false, 'alunos', 0, 'equipe', 0);
  end if;

  update public.alunos a
     set usuario_id = v_uid
   where a.usuario_id is null
     and a.status <> 'cancelado'
     and lower(btrim(a.email)) = v_email;
  get diagnostics v_alunos = row_count;

  for c in
    select * from public.convites_equipe ce
    where ce.email = v_email and ce.aceito_em is null
    for update
  loop
    insert into public.equipe as e (academia_id, usuario_id, nome, papel, papeis)
    values (c.academia_id, v_uid, c.nome, c.papeis[1], c.papeis)
    on conflict (academia_id, usuario_id) do update
      set papeis = (
        select array_agg(distinct p)
        from unnest(e.papeis || excluded.papeis) as p
      )
    returning id into v_equipe_id;

    update public.convites_equipe
       set aceito_em = now(), equipe_id = v_equipe_id
     where id = c.id;
    v_equipe := v_equipe + 1;
  end loop;

  return jsonb_build_object('email_confirmado', true, 'alunos', v_alunos, 'equipe', v_equipe);
end
$$;

-- 6. Dono convida alguém da equipe --------------------------------------------
create or replace function public.convidar_equipe(
  p_academia_id uuid,
  p_email text,
  p_nome text,
  p_papeis text[]
)
returns uuid
language plpgsql volatile security definer
set search_path = public, pg_temp
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_convite uuid;
begin
  if not public.usuario_tem_papel(p_academia_id, array['dono']) then
    raise exception 'Só o dono da academia pode convidar a equipe.' using errcode = '42501';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Informe um e-mail válido.' using errcode = '22023';
  end if;
  if length(btrim(coalesce(p_nome, ''))) < 2 then
    raise exception 'Informe o nome da pessoa.' using errcode = '22023';
  end if;
  if coalesce(cardinality(p_papeis), 0) = 0
     or not (p_papeis <@ array['recepcao', 'personal', 'nutricionista', 'fisioterapeuta']) then
    raise exception 'Escolha ao menos uma função válida.' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.convites_equipe ce
    where ce.academia_id = p_academia_id and ce.email = v_email and ce.aceito_em is null
  ) then
    raise exception 'Já existe um convite pendente para este e-mail.' using errcode = '23505';
  end if;

  insert into public.convites_equipe (academia_id, email, nome, papeis, criado_por)
  values (
    p_academia_id,
    v_email,
    btrim(p_nome),
    (select array_agg(distinct x)::public.papel_equipe[] from unnest(p_papeis) as x),
    auth.uid()
  )
  returning id into v_convite;

  return v_convite;
end
$$;

-- 7. Admin da plataforma: gastos de aquisição e contas criadas -----------------
create table if not exists public.gastos_aquisicao (
  id uuid primary key default gen_random_uuid(),
  mes date not null check (extract(day from mes) = 1),
  canal text not null check (length(btrim(canal)) > 0),
  valor_centavos integer not null check (valor_centavos >= 0),
  observacao text,
  criado_por uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index if not exists gastos_aquisicao_mes_idx on public.gastos_aquisicao (mes);

alter table public.gastos_aquisicao enable row level security;
revoke all on public.gastos_aquisicao from anon;
grant select, insert, update, delete on public.gastos_aquisicao to authenticated;

drop policy if exists admin_gerencia_gastos on public.gastos_aquisicao;
create policy admin_gerencia_gastos on public.gastos_aquisicao
  for all to authenticated
  using (public.usuario_e_admin_plataforma())
  with check (public.usuario_e_admin_plataforma());

create or replace function public.admin_contas_por_mes()
returns table (mes date, contas bigint, confirmadas bigint)
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
begin
  if not public.usuario_e_admin_plataforma() then
    raise exception 'Acesso restrito ao admin da plataforma.' using errcode = '42501';
  end if;
  return query
    select date_trunc('month', u.created_at)::date,
           count(*),
           count(u.email_confirmed_at)
    from auth.users u
    group by 1
    order by 1;
end
$$;

-- 8. Quem pode chamar as funções novas ----------------------------------------
revoke all on function public.criar_academia(text, text, text) from public, anon;
revoke all on function public.vincular_minha_conta() from public, anon;
revoke all on function public.convidar_equipe(uuid, text, text, text[]) from public, anon;
revoke all on function public.admin_contas_por_mes() from public, anon;
grant execute on function public.criar_academia(text, text, text) to authenticated;
grant execute on function public.vincular_minha_conta() to authenticated;
grant execute on function public.convidar_equipe(uuid, text, text, text[]) to authenticated;
grant execute on function public.admin_contas_por_mes() to authenticated;
