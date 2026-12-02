-- 0014: histórico de alterações, direitos do titular (LGPD) e documentos privados.
-- * auditoria: quem criou, alterou ou apagou treino, avaliação, plano
--   alimentar, consulta, meta, anamnese e documento, com os campos mudados.
-- * exportar_dados_aluno(): tudo o que existe sobre o aluno, em JSON
--   (dono ou o próprio aluno).
-- * anonimizar_aluno(): apaga dados pessoais e de saúde e mantém só o que a
--   academia precisa guardar (financeiro), sem identificar a pessoa (dono).
-- * documentos: atestados e exames num bucket privado, vistos só por quem
--   pode ver os dados de saúde do aluno.

-- 1. Histórico de alterações --------------------------------------------------
-- Sem chave estrangeira para academia e aluno: o registro precisa poder ser
-- gravado enquanto uma exclusão em cascata ainda está acontecendo.
create table if not exists public.auditoria (
  id bigint generated always as identity primary key,
  academia_id uuid not null,
  aluno_id uuid,
  tabela text not null,
  registro_id text not null,
  acao text not null check (acao in ('criou', 'alterou', 'apagou')),
  usuario_id uuid,
  autor_nome text not null,
  campos text[] not null default '{}',
  antes jsonb,
  depois jsonb,
  feito_em timestamptz not null default now()
);
create index if not exists auditoria_aluno_idx on public.auditoria (aluno_id, feito_em desc);
create index if not exists auditoria_academia_idx on public.auditoria (academia_id, feito_em desc);

alter table public.auditoria enable row level security;
revoke all on public.auditoria from anon;
grant select on public.auditoria to authenticated;

drop policy if exists ve_auditoria on public.auditoria;
create policy ve_auditoria on public.auditoria
  for select to authenticated using (
    public.usuario_tem_papel(academia_id, array['dono'])
    or (aluno_id is not null and public.usuario_atende_aluno(academia_id, aluno_id))
    or (aluno_id is not null and public.usuario_e_aluno(academia_id, aluno_id))
  );

create or replace function public.registrar_auditoria()
returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  v_novo jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v_velho jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_linha jsonb := coalesce(v_novo, v_velho);
  v_academia uuid := (v_linha ->> 'academia_id')::uuid;
  v_aluno uuid := (v_linha ->> 'aluno_id')::uuid;
  v_campos text[] := '{}';
  v_antes jsonb;
  v_depois jsonb;
  v_autor text;
begin
  if tg_op = 'UPDATE' then
    select coalesce(array_agg(k order by k), '{}') into v_campos
    from jsonb_object_keys(v_novo) as k
    where v_novo -> k is distinct from v_velho -> k;
    if cardinality(v_campos) = 0 then return null; end if;
    select jsonb_object_agg(k, v_velho -> k), jsonb_object_agg(k, v_novo -> k)
      into v_antes, v_depois
    from unnest(v_campos) as k;
  elsif tg_op = 'INSERT' then
    v_depois := v_novo;
  else
    v_antes := v_velho;
  end if;

  select e.nome into v_autor from public.equipe e
   where e.usuario_id = auth.uid() and e.academia_id = v_academia limit 1;
  if v_autor is null then
    select a.nome into v_autor from public.alunos a
     where a.usuario_id = auth.uid() and a.academia_id = v_academia limit 1;
  end if;

  insert into public.auditoria (academia_id, aluno_id, tabela, registro_id, acao, usuario_id, autor_nome, campos, antes, depois)
  values (v_academia, v_aluno, tg_table_name, coalesce(v_linha ->> 'id', v_linha ->> 'aluno_id'),
          case tg_op when 'INSERT' then 'criou' when 'UPDATE' then 'alterou' else 'apagou' end,
          auth.uid(), coalesce(v_autor, case when auth.uid() is null then 'Sistema' else 'Administração' end),
          v_campos, v_antes, v_depois);
  return null;
end
$$;
revoke all on function public.registrar_auditoria() from public, anon, authenticated;

-- 2. Documentos (atestados e exames) -----------------------------------------
create table if not exists public.documentos (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references public.academias(id) on delete cascade,
  aluno_id uuid not null references public.alunos(id) on delete cascade,
  tipo text not null check (tipo in ('atestado', 'exame', 'outro')),
  nome text not null check (length(btrim(nome)) > 0),
  caminho text not null unique,
  tipo_mime text not null check (tipo_mime in ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')),
  tamanho_bytes integer not null check (tamanho_bytes between 1 and 10485760),
  enviado_por uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now(),
  check (caminho like academia_id::text || '/' || aluno_id::text || '/%')
);
create index if not exists documentos_aluno_idx on public.documentos (aluno_id);
create index if not exists documentos_academia_idx on public.documentos (academia_id);
create index if not exists documentos_enviado_por_idx on public.documentos (enviado_por);

alter table public.documentos enable row level security;
revoke all on public.documentos from anon;
grant select, insert, delete on public.documentos to authenticated;

create or replace function public.pode_ver_saude_do_aluno(p_academia_id uuid, p_aluno_id uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select public.usuario_tem_papel(p_academia_id, array['dono'])
      or public.usuario_atende_aluno(p_academia_id, p_aluno_id)
      or public.usuario_e_aluno(p_academia_id, p_aluno_id)
$$;
revoke all on function public.pode_ver_saude_do_aluno(uuid, uuid) from public, anon;
grant execute on function public.pode_ver_saude_do_aluno(uuid, uuid) to authenticated;

drop policy if exists ve_documentos on public.documentos;
create policy ve_documentos on public.documentos
  for select to authenticated using (public.pode_ver_saude_do_aluno(academia_id, aluno_id));
drop policy if exists envia_documentos on public.documentos;
create policy envia_documentos on public.documentos
  for insert to authenticated
  with check (public.pode_ver_saude_do_aluno(academia_id, aluno_id) and enviado_por = (select auth.uid()));
drop policy if exists apaga_documentos on public.documentos;
create policy apaga_documentos on public.documentos
  for delete to authenticated using (public.pode_ver_saude_do_aluno(academia_id, aluno_id));

drop trigger if exists exigir_consentimento_saude on public.documentos;
create trigger exigir_consentimento_saude
  before insert on public.documentos
  for each row execute function public.exigir_consentimento_saude();

-- Arquivos: documentos/<academia>/<aluno>/<arquivo>, bucket privado.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documentos', 'documentos', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.pode_acessar_arquivo_documento(p_nome text)
returns boolean
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare partes text[] := string_to_array(p_nome, '/');
begin
  if cardinality(partes) <> 3
     or partes[1] !~ '^[0-9a-f-]{36}$' or partes[2] !~ '^[0-9a-f-]{36}$' then
    return false;
  end if;
  return public.pode_ver_saude_do_aluno(partes[1]::uuid, partes[2]::uuid);
end
$$;
revoke all on function public.pode_acessar_arquivo_documento(text) from public, anon;
grant execute on function public.pode_acessar_arquivo_documento(text) to authenticated;

drop policy if exists documentos_ler on storage.objects;
create policy documentos_ler on storage.objects
  for select to authenticated using (bucket_id = 'documentos' and public.pode_acessar_arquivo_documento(name));
drop policy if exists documentos_enviar on storage.objects;
create policy documentos_enviar on storage.objects
  for insert to authenticated with check (bucket_id = 'documentos' and public.pode_acessar_arquivo_documento(name));
drop policy if exists documentos_apagar on storage.objects;
create policy documentos_apagar on storage.objects
  for delete to authenticated using (bucket_id = 'documentos' and public.pode_acessar_arquivo_documento(name));

-- Histórico nas tabelas de treino e saúde (e documentos).
do $$
declare t text;
begin
  foreach t in array array['treinos', 'avaliacoes_fisicas', 'planos_alimentares', 'consultas_nutricionais', 'metas', 'anamneses', 'documentos'] loop
    execute format('drop trigger if exists registrar_auditoria on public.%I', t);
    execute format(
      'create trigger registrar_auditoria after insert or update or delete on public.%I for each row execute function public.registrar_auditoria()',
      t);
  end loop;
end $$;

-- 3. Exportar os dados do aluno ----------------------------------------------
create or replace function public.exportar_dados_aluno(p_aluno_id uuid)
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare
  v_academia uuid;
  v_saida jsonb;
  v_lista jsonb;
  t text;
begin
  select academia_id into v_academia from public.alunos where id = p_aluno_id;
  if v_academia is null
     or not (public.usuario_tem_papel(v_academia, array['dono']) or public.usuario_e_aluno(v_academia, p_aluno_id)) then
    raise exception 'Só o dono da academia ou o próprio aluno podem exportar estes dados.' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'exportado_em', now(),
    'academia', (select to_jsonb(ac) - 'criado_por' - 'valor_assinatura_centavos' from public.academias ac where ac.id = v_academia),
    'aluno', (select to_jsonb(a) - 'usuario_id' from public.alunos a where a.id = p_aluno_id)
  ) into v_saida;

  foreach t in array array[
    'anamneses', 'consentimentos', 'checkins', 'cobrancas', 'treinos', 'registros_carga', 'avaliacoes_fisicas',
    'planos_alimentares', 'consultas_nutricionais', 'metas', 'feedbacks_treino', 'notas_equipe',
    'pedidos_cancelamento', 'agendamentos', 'reservas_aula', 'acessos', 'vendas', 'creditos', 'exames',
    'encaminhamentos', 'documentos', 'contatos_retencao'
  ] loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from public.%I x where x.aluno_id = $1', t)
      into v_lista using p_aluno_id;
    v_saida := v_saida || jsonb_build_object(t, v_lista);
  end loop;
  return v_saida;
end
$$;
revoke all on function public.exportar_dados_aluno(uuid) from public, anon;
grant execute on function public.exportar_dados_aluno(uuid) to authenticated;

-- 4. Anonimizar o aluno ------------------------------------------------------
-- Os arquivos de documentos devem ser apagados do Storage pelo app antes
-- (o Storage não deve ser limpo por SQL); aqui sobra a garantia de que
-- nenhum documento ficou.
create or replace function public.anonimizar_aluno(p_aluno_id uuid)
returns void
language plpgsql volatile security definer
set search_path = public, pg_temp
as $$
declare
  v_academia uuid;
  t text;
begin
  select academia_id into v_academia from public.alunos where id = p_aluno_id;
  if v_academia is null or not public.usuario_tem_papel(v_academia, array['dono']) then
    raise exception 'Só o dono da academia pode anonimizar um aluno.' using errcode = '42501';
  end if;
  if exists (select 1 from public.documentos d where d.aluno_id = p_aluno_id) then
    raise exception 'Apague antes os documentos do aluno.' using errcode = '23514';
  end if;

  foreach t in array array[
    'anamneses', 'treinos', 'registros_carga', 'avaliacoes_fisicas', 'planos_alimentares',
    'consultas_nutricionais', 'metas', 'feedbacks_treino', 'notas_equipe', 'exames', 'encaminhamentos',
    'contatos_retencao', 'agendamentos', 'reservas_aula', 'acessos', 'checkins', 'coberturas_personal_alunos'
  ] loop
    execute format('delete from public.%I where aluno_id = $1', t) using p_aluno_id;
  end loop;
  update public.pedidos_cancelamento set detalhe = null where aluno_id = p_aluno_id;

  update public.alunos set
    nome = 'Aluno anônimo', email = null, cpf = null, telefone = null, data_nascimento = null,
    objetivo = null, usuario_id = null, professor_id = null, nutricionista_id = null,
    consentimento_saude_em = null, acesso_liberado = false,
    status = 'cancelado', cancelado_em = coalesce(cancelado_em, current_date)
  where id = p_aluno_id;

  -- O histórico guardava valores de saúde; some junto.
  delete from public.auditoria where aluno_id = p_aluno_id;
end
$$;
revoke all on function public.anonimizar_aluno(uuid) from public, anon;
grant execute on function public.anonimizar_aluno(uuid) to authenticated;
