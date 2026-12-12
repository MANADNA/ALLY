-- Remplace le schéma « auth » de Supabase pour tester sur un PostgreSQL ordinaire. Jamais en production.
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key default gen_random_uuid(), email text);
create or replace function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
