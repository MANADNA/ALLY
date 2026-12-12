-- =============================================================================
-- Schéma initial (étape 1 : socle)
-- Règles d'argent : montants en CENTIMES ENTIERS (bigint), taux en POINTS DE BASE
-- entiers (10 000 = 100 %). Aucune donnée de carte n'est stockée.
-- Le nom de l'application n'apparaît nulle part dans le schéma (nom provisoire).
-- =============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type app_role as enum ('professional', 'customer', 'ngo_member', 'admin');
create type professional_kind as enum ('artist', 'merchant');
create type verification_status as enum ('pending', 'in_review', 'verified', 'rejected', 'suspended');
-- demande envoyée → en vérification → validée → suspendue → retirée
create type organization_status as enum ('submitted', 'in_review', 'validated', 'suspended', 'removed');
create type tax_receipt_status as enum ('eligible', 'not_eligible', 'unknown');
create type encashment_kind as enum ('product', 'free_amount');
create type encashment_status as enum ('active', 'paused', 'archived');
create type transaction_status as enum ('pending', 'succeeded', 'partially_refunded', 'refunded', 'disputed', 'failed');
create type contribution_mode as enum ('deducted_from_professional', 'added_to_price');
create type stripe_fee_bearer as enum ('professional', 'platform');
create type payout_recipient as enum ('professional', 'organization');
create type payout_status as enum ('pending', 'in_transit', 'paid', 'failed', 'canceled');
create type dispute_kind as enum ('refund', 'chargeback', 'report');
create type dispute_status as enum ('open', 'in_review', 'resolved', 'rejected');

-- ---------------------------------------------------------------------------
-- Utilisateurs et rôles
-- ---------------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  email text,
  created_at timestamptz not null default now()
);

create table user_roles (
  user_id uuid not null references profiles (id) on delete cascade,
  role app_role not null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- Création automatique du profil (rôle client par défaut) à l'inscription.
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email) values (new.id, new.email);
  insert into user_roles (user_id, role) values (new.id, 'customer');
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Vrai si l'utilisateur connecté a ce rôle. Utilisé par les règles RLS.
create function has_role(r app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_roles where user_id = auth.uid() and role = r);
$$;

-- ---------------------------------------------------------------------------
-- ONG et rubriques
-- ---------------------------------------------------------------------------
create table organization_categories (
  id smallint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  position smallint not null default 0
);

create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  logo_url text,
  website text,
  siren text,
  rna text,
  tax_receipt_status tax_receipt_status not null default 'unknown',
  tax_receipt_proof_path text,
  transparency_score smallint check (transparency_score between 0 and 100),
  status organization_status not null default 'submitted',
  label_granted_at timestamptz,
  validated_at timestamptz,
  stripe_account_id text unique,
  is_sample boolean not null default false, -- donnée d'exemple, à purger avant ouverture
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Une ONG ne peut être « habilitée » sans justificatif.
  constraint tax_receipt_needs_proof check (tax_receipt_status <> 'eligible' or tax_receipt_proof_path is not null),
  -- Le label n'existe que pour une ONG validée.
  constraint label_needs_validation check (label_granted_at is null or validated_at is not null)
);

create table organization_category_links (
  organization_id uuid not null references organizations (id) on delete cascade,
  category_id smallint not null references organization_categories (id),
  is_primary boolean not null default false,
  primary key (organization_id, category_id)
);
create unique index one_primary_category on organization_category_links (organization_id) where is_primary;

create table organization_members (
  organization_id uuid not null references organizations (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  primary key (organization_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Professionnels
-- ---------------------------------------------------------------------------
create table professional_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references profiles (id) on delete cascade,
  kind professional_kind not null,
  public_name text not null,
  legal_name text,
  siret text,
  verification_status verification_status not null default 'pending',
  stripe_account_id text unique,
  default_organization_id uuid references organizations (id),
  default_category_id smallint references organization_categories (id),
  default_ngo_share_bps integer not null default 0 check (default_ngo_share_bps between 0 and 10000),
  default_contribution_cents bigint not null default 0 check (default_contribution_cents >= 0),
  cause_message text,
  logo_url text,
  allow_public_mention boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
  -- V2 : points de vente et comptes employés (table à part, liée à ce profil).
);

-- ---------------------------------------------------------------------------
-- Encaissements et liens de paiement
-- ---------------------------------------------------------------------------
create table encashments (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references professional_profiles (id) on delete restrict,
  kind encashment_kind not null,
  title text not null,
  description text,
  photo_paths text[] not null default '{}',
  price_cents bigint check (price_cents > 0),
  default_organization_id uuid references organizations (id),
  ngo_share_bps integer not null check (ngo_share_bps between 0 and 10000),
  contribution_cents bigint not null default 0 check (contribution_cents >= 0),
  cause text,
  message text,
  allow_customer_choice boolean not null default true,
  status encashment_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Un produit a un prix fixe ; un encaissement libre n'en a pas (montant saisi à la vente).
  constraint price_matches_kind check ((kind = 'product') = (price_cents is not null))
);

create table encashment_suggested_organizations (
  encashment_id uuid not null references encashments (id) on delete cascade,
  organization_id uuid not null references organizations (id),
  position smallint not null default 0,
  primary key (encashment_id, organization_id)
);

create table payment_links (
  id uuid primary key default gen_random_uuid(),
  encashment_id uuid not null references encashments (id) on delete cascade,
  public_id text not null unique default encode(gen_random_bytes(9), 'base64'),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Transactions : photographie figée de la répartition (voir src/lib/split)
-- ---------------------------------------------------------------------------
create table transactions (
  id uuid primary key default gen_random_uuid(),
  encashment_id uuid not null references encashments (id),
  professional_id uuid not null references professional_profiles (id),
  organization_id uuid not null references organizations (id),
  status transaction_status not null default 'pending',
  currency text not null default 'eur',
  -- Décomposition complète, copiée au moment du paiement
  gross_cents bigint not null check (gross_cents > 0),
  price_cents bigint not null check (price_cents > 0),
  commission_bps integer not null check (commission_bps between 0 and 10000),
  commission_cents bigint not null check (commission_cents >= 0),
  ngo_share_bps integer not null check (ngo_share_bps between 0 and 10000),
  ngo_share_cents bigint not null check (ngo_share_cents >= 0),
  free_donation_cents bigint not null default 0 check (free_donation_cents >= 0),
  professional_contribution_cents bigint not null default 0 check (professional_contribution_cents >= 0),
  ngo_total_cents bigint not null check (ngo_total_cents >= 0),
  platform_tip_cents bigint not null default 0 check (platform_tip_cents >= 0),
  stripe_fee_cents bigint not null default 0 check (stripe_fee_cents >= 0),
  professional_net_cents bigint not null check (professional_net_cents >= 0),
  platform_net_cents bigint not null, -- peut être négatif (la plateforme paie les frais)
  contribution_mode contribution_mode not null,
  stripe_fee_bearer stripe_fee_bearer not null,
  -- Références Stripe (aucune donnée de carte)
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text unique,
  donor_email text, -- seulement si le client l'a donné pour son reçu
  created_at timestamptz not null default now(),
  succeeded_at timestamptz,
  -- Chaque centime payé est attribué une et une seule fois.
  constraint split_balances check (
    gross_cents = ngo_total_cents + professional_net_cents + platform_net_cents + stripe_fee_cents
  ),
  constraint ngo_total_consistent check (
    ngo_total_cents = ngo_share_cents + free_donation_cents + professional_contribution_cents
  )
);
create index on transactions (professional_id, created_at desc);
create index on transactions (organization_id, created_at desc);

-- Les montants d'une transaction ne changent jamais après création.
create function forbid_amount_changes() returns trigger language plpgsql as $$
begin
  if (new.gross_cents, new.price_cents, new.commission_bps, new.commission_cents, new.ngo_share_bps,
      new.ngo_share_cents, new.free_donation_cents, new.professional_contribution_cents, new.ngo_total_cents,
      new.platform_tip_cents, new.stripe_fee_cents, new.professional_net_cents, new.platform_net_cents,
      new.encashment_id, new.professional_id, new.organization_id)
     is distinct from
     (old.gross_cents, old.price_cents, old.commission_bps, old.commission_cents, old.ngo_share_bps,
      old.ngo_share_cents, old.free_donation_cents, old.professional_contribution_cents, old.ngo_total_cents,
      old.platform_tip_cents, old.stripe_fee_cents, old.professional_net_cents, old.platform_net_cents,
      old.encashment_id, old.professional_id, old.organization_id) then
    raise exception 'Les montants d''une transaction sont figés et ne peuvent pas être modifiés';
  end if;
  return new;
end;
$$;
create trigger transactions_amounts_frozen before update on transactions
  for each row execute function forbid_amount_changes();

-- ---------------------------------------------------------------------------
-- Versements (idempotents)
-- ---------------------------------------------------------------------------
create table payouts (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references transactions (id),
  recipient_type payout_recipient not null,
  professional_id uuid references professional_profiles (id),
  organization_id uuid references organizations (id),
  amount_cents bigint not null check (amount_cents > 0),
  status payout_status not null default 'pending',
  -- Clé envoyée à Stripe : un webhook rejoué réutilise la même clé, donc aucun double versement.
  idempotency_key text not null unique,
  stripe_transfer_id text unique,
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Un seul versement par bénéficiaire et par transaction.
  unique (transaction_id, recipient_type),
  constraint recipient_matches check (
    (recipient_type = 'professional' and professional_id is not null and organization_id is null) or
    (recipient_type = 'organization' and organization_id is not null and professional_id is null)
  )
);

-- Événements Stripe déjà traités (idempotence des webhooks).
create table stripe_events (
  id text primary key, -- identifiant d'événement Stripe (evt_...)
  type text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Transparence, préférences donateur, litiges
-- ---------------------------------------------------------------------------
create table donor_preferences (
  transaction_id uuid primary key references transactions (id) on delete cascade,
  anonymous boolean not null default true,
  display_name text, -- prénom ou pseudo, seulement si anonymous = false
  receipt_email_consent boolean not null default false,
  marketing_consent boolean not null default false,
  share_email_with_ngo boolean not null default false,
  constraint name_only_if_public check (anonymous = false or display_name is null)
);

create table public_posts (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null unique references transactions (id),
  publish_after timestamptz not null, -- délai de vérification de quelques minutes
  hidden boolean not null default false, -- masqué, jamais supprimé
  hidden_reason text,
  hidden_by uuid references profiles (id),
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);

create table disputes (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references transactions (id),
  kind dispute_kind not null,
  status dispute_status not null default 'open',
  amount_cents bigint check (amount_cents > 0),
  reason text,
  opened_by uuid references profiles (id),
  resolved_by uuid references profiles (id),
  resolution text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Journal d'audit : ajout seulement, jamais de modification ni de suppression
-- ---------------------------------------------------------------------------
create table audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references profiles (id),
  action text not null, -- ex. organization.validate, encashment.share_changed, post.hide, payout.manual
  entity_type text not null,
  entity_id text not null,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);
create function forbid_audit_changes() returns trigger language plpgsql as $$
begin
  raise exception 'Le journal d''audit ne peut être ni modifié ni supprimé';
end;
$$;
create trigger audit_log_append_only before update or delete on audit_log
  for each row execute function forbid_audit_changes();

-- ---------------------------------------------------------------------------
-- Sécurité au niveau des lignes (RLS)
-- Toutes les tables sont fermées par défaut. Les écritures sensibles (transactions,
-- versements, audit) passent uniquement par le serveur avec la clé de service.
-- ---------------------------------------------------------------------------
alter table profiles enable row level security;
alter table user_roles enable row level security;
alter table organization_categories enable row level security;
alter table organizations enable row level security;
alter table organization_category_links enable row level security;
alter table organization_members enable row level security;
alter table professional_profiles enable row level security;
alter table encashments enable row level security;
alter table encashment_suggested_organizations enable row level security;
alter table payment_links enable row level security;
alter table transactions enable row level security;
alter table payouts enable row level security;
alter table stripe_events enable row level security;
alter table donor_preferences enable row level security;
alter table public_posts enable row level security;
alter table disputes enable row level security;
alter table audit_log enable row level security;

-- Profil et rôles : chacun voit les siens, l'admin voit tout.
create policy own_profile on profiles for select using (id = auth.uid() or has_role('admin'));
create policy own_profile_update on profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy own_roles on user_roles for select using (user_id = auth.uid() or has_role('admin'));

-- Bibliothèque publique : rubriques et ONG validées visibles par tous.
create policy categories_public on organization_categories for select using (true);
create policy organizations_public on organizations for select
  using (status = 'validated' or has_role('admin')
         or exists (select 1 from organization_members m where m.organization_id = organizations.id and m.user_id = auth.uid()));
create policy category_links_public on organization_category_links for select using (true);
create policy own_membership on organization_members for select using (user_id = auth.uid() or has_role('admin'));

-- Professionnels : chacun gère son profil ; l'admin voit tout.
create policy own_pro_profile on professional_profiles for select using (user_id = auth.uid() or has_role('admin'));
create policy own_pro_profile_update on professional_profiles for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Encaissements : le pro gère les siens ; les encaissements actifs sont publics (page de paiement).
create policy encashments_public on encashments for select
  using (status = 'active'
         or has_role('admin')
         or exists (select 1 from professional_profiles p where p.id = professional_id and p.user_id = auth.uid()));
create policy encashments_owner_write on encashments for all
  using (exists (select 1 from professional_profiles p where p.id = professional_id and p.user_id = auth.uid()))
  with check (exists (select 1 from professional_profiles p where p.id = professional_id and p.user_id = auth.uid()));
create policy suggested_public on encashment_suggested_organizations for select using (true);
create policy payment_links_public on payment_links for select using (active or has_role('admin'));

-- Transactions : visibles par le pro concerné, les membres de l'ONG concernée et l'admin.
-- (Les ONG verront l'email du donateur via une vue filtrée par consentement, étape 8.)
create policy transactions_parties on transactions for select using (
  has_role('admin')
  or exists (select 1 from professional_profiles p where p.id = professional_id and p.user_id = auth.uid())
  or exists (select 1 from organization_members m where m.organization_id = transactions.organization_id and m.user_id = auth.uid())
);
create policy payouts_parties on payouts for select using (
  has_role('admin')
  or exists (select 1 from professional_profiles p where p.id = professional_id and p.user_id = auth.uid())
  or exists (select 1 from organization_members m where m.organization_id = payouts.organization_id and m.user_id = auth.uid())
);
create policy disputes_admin on disputes for select using (has_role('admin'));
create policy audit_admin on audit_log for select using (has_role('admin'));
-- public_posts, donor_preferences, stripe_events : aucun accès direct ;
-- le fil public passera par une vue anonymisée (étape 6).
