-- =============================================================================
-- Étape 4 : comptes Stripe Connect (pros et ONG) et sessions de paiement (Checkout), mode test.
-- =============================================================================

-- État du compte Stripe Express, recopié depuis Stripe à chaque retour d'inscription.
alter table professional_profiles
  add column if not exists stripe_details_submitted boolean not null default false,
  add column if not exists stripe_payouts_enabled boolean not null default false,
  add column if not exists stripe_transfers_active boolean not null default false;
alter table organizations
  add column if not exists stripe_details_submitted boolean not null default false,
  add column if not exists stripe_payouts_enabled boolean not null default false,
  add column if not exists stripe_transfers_active boolean not null default false;

-- Une tentative de paiement. La répartition acceptée par le client est figée ici, calculée par le serveur
-- à partir de la base (jamais à partir du navigateur). La transaction définitive, avec les frais Stripe
-- réels, sera créée à la confirmation du paiement (étape 5, webhook signé).
do $$ begin
  create type checkout_status as enum ('open', 'completed', 'expired', 'failed');
exception when duplicate_object then null;
end $$;
create table if not exists checkout_sessions (
  id uuid primary key default gen_random_uuid(),
  encashment_id uuid not null references encashments (id),
  payment_request_id uuid references payment_requests (id),
  professional_id uuid not null references professional_profiles (id),
  organization_id uuid not null references organizations (id),
  status checkout_status not null default 'open',
  currency text not null default 'eur',
  price_cents bigint not null check (price_cents > 0),
  ngo_share_bps integer not null check (ngo_share_bps between 0 and 10000),
  professional_contribution_cents bigint not null default 0 check (professional_contribution_cents >= 0),
  free_donation_cents bigint not null default 0 check (free_donation_cents >= 0),
  platform_tip_cents bigint not null default 0 check (platform_tip_cents >= 0),
  gross_cents bigint not null check (gross_cents > 0),
  ngo_total_cents bigint not null check (ngo_total_cents >= 0),
  professional_net_cents bigint not null check (professional_net_cents >= 0),
  constraint checkout_gross_consistent check (gross_cents = price_cents + free_donation_cents + platform_tip_cents),
  donor_email text,
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text unique,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists checkout_sessions_professional_id_created_at_idx on checkout_sessions (professional_id, created_at desc);

-- Les montants acceptés ne changent jamais.
create or replace function forbid_checkout_amount_changes() returns trigger language plpgsql as $$
begin
  if (new.price_cents, new.ngo_share_bps, new.professional_contribution_cents, new.free_donation_cents,
      new.platform_tip_cents, new.gross_cents, new.ngo_total_cents, new.professional_net_cents,
      new.encashment_id, new.professional_id, new.organization_id)
     is distinct from
     (old.price_cents, old.ngo_share_bps, old.professional_contribution_cents, old.free_donation_cents,
      old.platform_tip_cents, old.gross_cents, old.ngo_total_cents, old.professional_net_cents,
      old.encashment_id, old.professional_id, old.organization_id) then
    raise exception 'Les montants d''un paiement sont figés et ne peuvent pas être modifiés';
  end if;
  return new;
end;
$$;
drop trigger if exists checkout_amounts_frozen on checkout_sessions;
create trigger checkout_amounts_frozen before update on checkout_sessions
  for each row execute function forbid_checkout_amount_changes();

alter table checkout_sessions enable row level security;
drop policy if exists checkout_sessions_read on checkout_sessions;
create policy checkout_sessions_read on checkout_sessions for select
  using (has_role('admin') or owns_professional(professional_id) or is_org_member(organization_id));
grant select on checkout_sessions to authenticated;
grant all on checkout_sessions to service_role;

notify pgrst, 'reload schema';
