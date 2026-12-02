#!/usr/bin/env bash
# Restaura o backup num PostgreSQL vazio e confere se cada tabela voltou com o
# mesmo número de linhas. Uso: testar-restauracao.sh <pasta-do-backup> <url-do-banco-vazio>
set -euo pipefail
pasta="${1:?pasta do backup}"
destino="${2:?url do banco de teste}"
PG_BIN="${PG_BIN:-/usr/lib/postgresql/17/bin}"
psql_d() { "$PG_BIN/psql" "$destino" -X -q -v ON_ERROR_STOP=1 "$@"; }

# O que o Supabase tem e um PostgreSQL comum não: papéis, o esquema auth e as
# funções que as regras de acesso usam. Aqui bastam versões vazias.
psql_d <<'SQL'
drop schema if exists public cascade;
drop schema if exists auth cascade;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end $$;
create schema auth;
create function auth.uid() returns uuid language sql stable as 'select null::uuid';
create function auth.jwt() returns jsonb language sql stable as 'select ''{}''::jsonb';
create function auth.role() returns text language sql stable as 'select null::text';
SQL

"$PG_BIN/pg_restore" --dbname="$destino" --no-owner --no-privileges --exit-on-error "$pasta/contas.dump"
# public: os avisos de objetos do Supabase que não existem aqui não impedem os dados.
"$PG_BIN/pg_restore" --dbname="$destino" --no-owner --no-privileges "$pasta/publico.dump" 2> "$pasta/restauracao.log" || true
echo "Avisos da restauração: $(grep -c 'error' "$pasta/restauracao.log" || true)"

psql_d -t -A -F ' ' > "$pasta/contagens-restaurado.txt" <<'SQL'
select format('select %L || '' '' || count(*) from %I.%I;', table_schema || '.' || table_name, table_schema, table_name)
from information_schema.tables
where table_schema = 'public' and table_type = 'BASE TABLE'
union all select 'select ''auth.users '' || count(*) from auth.users;'
union all select 'select ''auth.identities '' || count(*) from auth.identities;'
order by 1
\gexec
SQL

if diff -u "$pasta/contagens-origem.txt" "$pasta/contagens-restaurado.txt"; then
  echo "Restauração conferida: $(wc -l < "$pasta/contagens-origem.txt") tabelas com o mesmo número de linhas."
else
  echo "::error::A restauração não bateu com a origem (veja as diferenças acima)."
  grep -i 'error' "$pasta/restauracao.log" | head -20 || true
  exit 1
fi
