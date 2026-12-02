-- 0013: regras no banco (não só no navegador) e consentimento LGPD.
-- * Check-in: no máximo um por aluno por dia (horário de Brasília).
-- * Matrícula: nome, e-mail, CPF, telefone, nascimento, plano e profissionais
--   da mesma academia; um e-mail por aluno ativo na academia.
-- * Consentimento para dados de saúde: registrado com a versão do termo, quem
--   registrou e quando; o aluno pode revogar e autorizar de novo pelo app.
--   Sem consentimento, o banco recusa gravar dados de saúde do aluno.

-- 1. Check-in único por dia ---------------------------------------------------
create unique index if not exists checkins_um_por_dia
  on public.checkins (aluno_id, ((feito_em at time zone 'America/Sao_Paulo')::date));

-- 2. Validações do cadastro do aluno ------------------------------------------
create or replace function public.cpf_valido(p_cpf text)
returns boolean
language plpgsql immutable
set search_path = public, pg_temp
as $$
declare
  d text := regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g');
  soma integer;
  resto integer;
  i integer;
begin
  if length(d) <> 11 or d ~ '^(\d)\1{10}$' then return false; end if;
  soma := 0;
  for i in 1..9 loop soma := soma + substr(d, i, 1)::integer * (11 - i); end loop;
  resto := (soma * 10) % 11;
  if resto = 10 then resto := 0; end if;
  if resto <> substr(d, 10, 1)::integer then return false; end if;
  soma := 0;
  for i in 1..10 loop soma := soma + substr(d, i, 1)::integer * (12 - i); end loop;
  resto := (soma * 10) % 11;
  if resto = 10 then resto := 0; end if;
  return resto = substr(d, 11, 1)::integer;
end
$$;

create or replace function public.validar_aluno()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.nome := btrim(new.nome);
  new.email := nullif(lower(btrim(coalesce(new.email, ''))), '');
  new.cpf := nullif(regexp_replace(coalesce(new.cpf, ''), '\D', '', 'g'), '');
  new.telefone := nullif(regexp_replace(coalesce(new.telefone, ''), '\D', '', 'g'), '');

  if new.nome !~ '\S+\s+\S+' then
    raise exception 'Informe nome e sobrenome do aluno.' using errcode = '23514';
  end if;
  if new.email is not null and new.email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'E-mail do aluno inválido.' using errcode = '23514';
  end if;
  if new.cpf is not null and not public.cpf_valido(new.cpf) then
    raise exception 'CPF do aluno inválido.' using errcode = '23514';
  end if;
  if new.telefone is not null and length(new.telefone) not between 10 and 13 then
    raise exception 'Telefone do aluno inválido: use DDD e número.' using errcode = '23514';
  end if;
  if new.data_nascimento is not null
     and (new.data_nascimento > current_date or new.data_nascimento < current_date - interval '120 years') then
    raise exception 'Data de nascimento do aluno inválida.' using errcode = '23514';
  end if;
  if new.plano_id is not null and not exists (
    select 1 from public.planos p where p.id = new.plano_id and p.academia_id = new.academia_id
  ) then
    raise exception 'O plano escolhido não é desta academia.' using errcode = '23514';
  end if;
  if new.professor_id is not null and not exists (
    select 1 from public.equipe e where e.id = new.professor_id and e.academia_id = new.academia_id
  ) then
    raise exception 'O personal escolhido não é desta academia.' using errcode = '23514';
  end if;
  if new.nutricionista_id is not null and not exists (
    select 1 from public.equipe e where e.id = new.nutricionista_id and e.academia_id = new.academia_id
  ) then
    raise exception 'A nutricionista escolhida não é desta academia.' using errcode = '23514';
  end if;
  return new;
end
$$;

drop trigger if exists validar_aluno on public.alunos;
create trigger validar_aluno
  before insert or update of nome, email, cpf, telefone, data_nascimento, plano_id, professor_id, nutricionista_id, academia_id
  on public.alunos
  for each row execute function public.validar_aluno();

create unique index if not exists alunos_email_ativo_unico
  on public.alunos (academia_id, email)
  where email is not null and status <> 'cancelado';

-- 3. Consentimento para dados de saúde ----------------------------------------
create or replace function public.versao_termo_saude()
returns text
language sql immutable
as $$ select 'saude-v1-2026-12'::text $$;

create table if not exists public.consentimentos (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references public.academias(id) on delete cascade,
  aluno_id uuid not null references public.alunos(id) on delete cascade,
  tipo text not null default 'dados_saude' check (tipo in ('dados_saude')),
  versao text not null,
  aceito_em timestamptz not null default now(),
  revogado_em timestamptz,
  registrado_por uuid references auth.users(id) on delete set null,
  origem text not null check (origem in ('matricula', 'app'))
);
create index if not exists consentimentos_aluno_idx on public.consentimentos (aluno_id);
create index if not exists consentimentos_academia_idx on public.consentimentos (academia_id);
create index if not exists consentimentos_registrado_por_idx on public.consentimentos (registrado_por);

alter table public.consentimentos enable row level security;
revoke all on public.consentimentos from anon;
grant select on public.consentimentos to authenticated;

drop policy if exists ve_consentimentos on public.consentimentos;
create policy ve_consentimentos on public.consentimentos
  for select to authenticated using (
    public.usuario_tem_papel(academia_id, array['dono'])
    or public.usuario_e_recepcao(academia_id)
    or public.usuario_atende_aluno(academia_id, aluno_id)
    or public.usuario_e_aluno(academia_id, aluno_id)
  );

-- Cada mudança em alunos.consentimento_saude_em vira um registro.
create or replace function public.registrar_consentimento()
returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $$
begin
  if new.consentimento_saude_em is not null
     and (tg_op = 'INSERT' or old.consentimento_saude_em is null) then
    insert into public.consentimentos (academia_id, aluno_id, versao, aceito_em, registrado_por, origem)
    values (new.academia_id, new.id, public.versao_termo_saude(), new.consentimento_saude_em, auth.uid(),
            case when new.usuario_id is not null and new.usuario_id = auth.uid() then 'app' else 'matricula' end);
  elsif tg_op = 'UPDATE' and new.consentimento_saude_em is null and old.consentimento_saude_em is not null then
    update public.consentimentos
       set revogado_em = now()
     where aluno_id = new.id and tipo = 'dados_saude' and revogado_em is null;
  end if;
  return new;
end
$$;
revoke all on function public.registrar_consentimento() from public, anon, authenticated;

drop trigger if exists registrar_consentimento on public.alunos;
create trigger registrar_consentimento
  after insert or update of consentimento_saude_em on public.alunos
  for each row execute function public.registrar_consentimento();

-- O aluno revoga ou autoriza de novo pelo app.
create or replace function public.aluno_definir_consentimento_saude(p_aluno_id uuid, p_autorizar boolean)
returns void
language plpgsql volatile security definer
set search_path = public, pg_temp
as $$
declare v_academia uuid;
begin
  select academia_id into v_academia from public.alunos where id = p_aluno_id;
  if v_academia is null or not public.usuario_e_aluno(v_academia, p_aluno_id) then
    raise exception 'Você só pode alterar o seu próprio consentimento.' using errcode = '42501';
  end if;
  update public.alunos
     set consentimento_saude_em = case when p_autorizar then coalesce(consentimento_saude_em, now()) else null end
   where id = p_aluno_id;
end
$$;
revoke all on function public.aluno_definir_consentimento_saude(uuid, boolean) from public, anon;
grant execute on function public.aluno_definir_consentimento_saude(uuid, boolean) to authenticated;

-- Sem consentimento ativo, nada de dado de saúde novo ou alterado.
create or replace function public.exigir_consentimento_saude()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if not exists (
    select 1 from public.alunos a where a.id = new.aluno_id and a.consentimento_saude_em is not null
  ) then
    raise exception 'O aluno não autorizou (ou revogou) o uso dos dados de saúde. Peça a autorização antes de registrar.'
      using errcode = '23514';
  end if;
  return new;
end
$$;

do $$
declare t text;
begin
  foreach t in array array['anamneses', 'avaliacoes_fisicas', 'planos_alimentares', 'consultas_nutricionais', 'exames', 'metas'] loop
    execute format('drop trigger if exists exigir_consentimento_saude on public.%I', t);
    execute format(
      'create trigger exigir_consentimento_saude before insert or update on public.%I for each row execute function public.exigir_consentimento_saude()',
      t);
  end loop;
end $$;
