#!/usr/bin/env bash
# Aplica todas as migrações, em ordem, num PostgreSQL vazio (com o mínimo do
# Supabase). Falha na primeira migração que der erro. Uso: aplicar-migracoes.sh <url>
set -euo pipefail
url="${1:?url do banco vazio}"
raiz="$(cd "$(dirname "$0")/../.." && pwd)"
psql "$url" -X -q -v ON_ERROR_STOP=1 -f "$raiz/scripts/db/stubs-supabase.sql" > /dev/null
for f in "$raiz"/supabase/migrations/*.sql; do
  echo "Aplicando $(basename "$f")"
  psql "$url" -X -q -v ON_ERROR_STOP=1 -f "$f" > /dev/null
done
echo "Todas as migrações aplicadas."
