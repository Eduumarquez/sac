#!/usr/bin/env bash
# Gera o backup do banco (esquema public + contas de login) e conta as linhas
# de cada tabela, para o teste de restauração comparar depois.
# Uso: SUPABASE_DB_URL=... gerar.sh <pasta-de-saida>
# Nunca imprime dados: só nomes de tabelas e contagens.
set -euo pipefail
saida="${1:?pasta de saída}"
PG_BIN="${PG_BIN:-/usr/lib/postgresql/17/bin}"
: "${SUPABASE_DB_URL:?defina SUPABASE_DB_URL}"
mkdir -p "$saida"

# Contagens antes do dump (o banco tem pouco movimento; se mudar no meio, o teste avisa).
"$PG_BIN/psql" "$SUPABASE_DB_URL" -X -q -t -A -F ' ' -v ON_ERROR_STOP=1 > "$saida/contagens-origem.txt" <<'SQL'
select format('select %L || '' '' || count(*) from %I.%I;', table_schema || '.' || table_name, table_schema, table_name)
from information_schema.tables
where table_schema = 'public' and table_type = 'BASE TABLE'
union all select 'select ''auth.users '' || count(*) from auth.users;'
union all select 'select ''auth.identities '' || count(*) from auth.identities;'
order by 1
\gexec
SQL

"$PG_BIN/pg_dump" "$SUPABASE_DB_URL" --format=custom --no-owner --no-privileges \
  --schema=public --file="$saida/publico.dump"
"$PG_BIN/pg_dump" "$SUPABASE_DB_URL" --format=custom --no-owner --no-privileges \
  --table=auth.users --table=auth.identities --file="$saida/contas.dump"

echo "Backup gerado: $(wc -l < "$saida/contagens-origem.txt") tabelas contadas."
