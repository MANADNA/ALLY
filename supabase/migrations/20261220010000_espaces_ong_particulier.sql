-- =============================================================================
-- Étapes 8 et 8b : espace association (projets, actualités, impact, fiche publique)
-- et espace particulier (historique de ses contributions).
-- Peut être relancé sans erreur.
-- =============================================================================

-- Particulier : le paiement retient le compte connecté qui l'a fait (facultatif, jamais exigé).
alter table checkout_sessions
  add column if not exists customer_user_id uuid references profiles (id) on delete set null;
create index if not exists checkout_sessions_customer_user_id_idx on checkout_sessions (customer_user_id, created_at desc);
create index if not exists checkout_sessions_organization_id_created_at_idx on checkout_sessions (organization_id, created_at desc);
create index if not exists checkout_sessions_donor_email_idx on checkout_sessions (lower(donor_email));

-- Fiche publique : photo de couverture (la description, le site et le logo existent déjà).
alter table organizations add column if not exists cover_image_url text;

-- Projets d'une association (objectif facultatif, en centimes).
create table if not exists organization_projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  summary text not null default '' check (char_length(summary) <= 2000),
  image_url text,
  goal_cents bigint check (goal_cents > 0),
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  created_by uuid references profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists organization_projects_org_idx on organization_projects (organization_id, created_at desc);

-- Publications : actualité, résultat (avec un chiffre d'impact facultatif) ou message à la communauté.
do $$ begin
  create type organization_post_kind as enum ('news', 'result', 'message');
exception when duplicate_object then null;
end $$;
create table if not exists organization_posts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id) on delete cascade,
  project_id uuid references organization_projects (id) on delete set null,
  kind organization_post_kind not null,
  title text not null check (char_length(title) between 3 and 120),
  body text not null default '' check (char_length(body) <= 5000),
  image_url text,
  impact_value bigint check (impact_value >= 0),
  impact_unit text check (char_length(impact_unit) <= 60),
  hidden boolean not null default false, -- retirée par l'association ou masquée par l'admin, jamais supprimée
  created_by uuid references profiles (id),
  created_at timestamptz not null default now(),
  constraint impact_value_needs_unit check ((impact_value is null) = (impact_unit is null))
);
create index if not exists organization_posts_org_idx on organization_posts (organization_id, created_at desc);

-- Lecture : publique pour une ONG validée, sinon membres et admin. Écritures : serveur uniquement.
alter table organization_projects enable row level security;
alter table organization_posts enable row level security;

drop policy if exists organization_projects_read on organization_projects;
create policy organization_projects_read on organization_projects for select using (
  has_role('admin') or is_org_member(organization_id)
  or (status <> 'archived' and exists (select 1 from organizations o where o.id = organization_id and o.status = 'validated'))
);
drop policy if exists organization_posts_read on organization_posts;
create policy organization_posts_read on organization_posts for select using (
  has_role('admin') or is_org_member(organization_id)
  or (not hidden and exists (select 1 from organizations o where o.id = organization_id and o.status = 'validated'))
);

grant select on organization_projects, organization_posts to anon, authenticated;
grant all on organization_projects, organization_posts to service_role;

notify pgrst, 'reload schema';
