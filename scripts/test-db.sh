#!/usr/bin/env bash
# Applique le schéma et les données d'exemple sur une base PostgreSQL jetable, puis lance les tests.
# Usage : DATABASE_URL=postgres://... npm run test:db   (base vide, elle sera remplie)
set -euo pipefail
: "${DATABASE_URL:?Définir DATABASE_URL vers une base PostgreSQL vide}"
cd "$(dirname "$0")/.."
# Comme l’éditeur SQL de Supabase : les extensions sont visibles en session, pas dans les fonctions.
export PGOPTIONS="${PGOPTIONS:--c search_path=public,extensions}"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f supabase/tests/auth_stub.sql
for f in supabase/migrations/*.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$f"; done
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f supabase/seed.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f supabase/tests/schema_test.sql
