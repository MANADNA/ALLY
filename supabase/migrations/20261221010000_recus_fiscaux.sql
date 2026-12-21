-- =============================================================================
-- Reçus fiscaux émis au nom des associations habilitées (dons libres des clients uniquement).
-- L'association déclare être habilitée et mandate la plateforme ; l'équipe valide ; le reçu
-- (mentions du Cerfa 11580) est ensuite émis à la demande du donateur, depuis son espace.
-- La part donnée par le vendeur (mécénat d'entreprise) n'ouvre droit à aucun reçu ici.
-- Peut être relancé sans erreur.
-- =============================================================================

-- Mandat et informations du reçu, déclarés par l'association (vérifiés par l'équipe).
alter table organizations
  add column if not exists tax_receipt_mandate_at timestamptz,
  add column if not exists tax_receipt_mandate_by uuid references profiles (id),
  add column if not exists tax_receipt_org_kind text check (char_length(tax_receipt_org_kind) <= 60),
  add column if not exists tax_receipt_org_kind_detail text check (char_length(tax_receipt_org_kind_detail) <= 200),
  add column if not exists tax_receipt_object text check (char_length(tax_receipt_object) <= 300),
  add column if not exists tax_receipt_signatory_name text check (char_length(tax_receipt_signatory_name) <= 120),
  add column if not exists tax_receipt_signatory_title text check (char_length(tax_receipt_signatory_title) <= 120),
  -- Chemin du document justificatif (rescrit, statuts…) dans l'espace privé « justificatifs ».
  add column if not exists tax_receipt_document_path text check (char_length(tax_receipt_document_path) <= 300);

-- Numérotation continue des reçus, par association et par année d'émission.
create table if not exists tax_receipt_counters (
  organization_id uuid not null references organizations (id) on delete cascade,
  year smallint not null,
  last_number integer not null default 0,
  primary key (organization_id, year)
);
alter table tax_receipt_counters enable row level security;
grant all on tax_receipt_counters to service_role;

-- Un reçu émis. Toutes les informations sont recopiées au moment de l'émission et ne changent plus.
create table if not exists tax_receipts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations (id),
  transaction_id uuid not null unique references transactions (id), -- un seul reçu par paiement
  donor_user_id uuid references profiles (id),
  receipt_number text not null,
  amount_cents bigint not null check (amount_cents > 0),
  donation_date date not null,
  donor_name text not null check (char_length(donor_name) between 2 and 200),
  donor_address_line1 text not null check (char_length(donor_address_line1) between 3 and 200),
  donor_postal_code text not null check (char_length(donor_postal_code) between 2 and 12),
  donor_city text not null check (char_length(donor_city) between 1 and 100),
  donor_country text not null default 'France' check (char_length(donor_country) between 2 and 60),
  donor_email text,
  org_name text not null,
  org_address text not null,
  org_siren text,
  org_rna text,
  org_object text not null,
  org_kind text not null,
  org_kind_detail text,
  signatory_name text not null,
  signatory_title text not null,
  issued_at timestamptz not null default now(),
  cancelled_at timestamptz,
  cancel_reason text,
  unique (organization_id, receipt_number)
);
create index if not exists tax_receipts_org_issued_idx on tax_receipts (organization_id, issued_at desc);
create index if not exists tax_receipts_donor_idx on tax_receipts (donor_user_id);

-- Un reçu émis ne se modifie jamais ; il peut seulement être annulé une fois (motif obligatoire).
create or replace function forbid_tax_receipt_changes() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Un reçu fiscal émis ne peut pas être supprimé';
  end if;
  if (to_jsonb(new) - 'cancelled_at' - 'cancel_reason') is distinct from (to_jsonb(old) - 'cancelled_at' - 'cancel_reason')
     or old.cancelled_at is not null
     or (new.cancelled_at is not null and coalesce(trim(new.cancel_reason), '') = '') then
    raise exception 'Un reçu fiscal émis est figé (seule une annulation motivée est possible)';
  end if;
  return new;
end;
$$;
drop trigger if exists tax_receipts_frozen on tax_receipts;
create trigger tax_receipts_frozen before update or delete on tax_receipts
  for each row execute function forbid_tax_receipt_changes();

alter table tax_receipts enable row level security;
drop policy if exists tax_receipts_read on tax_receipts;
create policy tax_receipts_read on tax_receipts for select
  using (has_role('admin') or is_org_member(organization_id) or donor_user_id = auth.uid());
grant select on tax_receipts to authenticated;
grant all on tax_receipts to service_role;

-- ---------------------------------------------------------------------------
-- Émet le reçu du don libre d'un paiement. Rejouable : renvoie le reçu existant.
-- Appelé par le serveur (clé de service) après avoir vérifié que le paiement appartient au donateur.
-- ---------------------------------------------------------------------------
create or replace function issue_tax_receipt(
  p_transaction uuid,
  p_user uuid,
  p_donor_name text,
  p_address_line1 text,
  p_postal_code text,
  p_city text,
  p_country text,
  p_email text
) returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare
  t transactions%rowtype;
  o organizations%rowtype;
  v_id uuid;
  v_year smallint;
  v_number integer;
begin
  select * into t from transactions where id = p_transaction for update;
  if not found then raise exception 'Paiement inconnu'; end if;

  select id into v_id from tax_receipts where transaction_id = p_transaction;
  if v_id is not null then return v_id; end if;

  if t.status not in ('succeeded', 'partially_refunded') then
    raise exception 'Ce paiement n''ouvre pas droit à un reçu fiscal (statut %)', t.status;
  end if;
  if t.free_donation_cents <= 0 then
    raise exception 'Ce paiement ne contient pas de don libre';
  end if;

  select * into o from organizations where id = t.organization_id for update;
  if o.tax_receipt_status <> 'eligible' or o.tax_receipt_mandate_at is null then
    raise exception 'Cette association n''émet pas de reçus fiscaux par la plateforme';
  end if;
  if coalesce(o.tax_receipt_signatory_name, '') = '' or coalesce(o.tax_receipt_object, '') = ''
     or coalesce(o.tax_receipt_org_kind, '') = '' or coalesce(o.address_line1, '') = '' then
    raise exception 'Les informations du reçu de l''association sont incomplètes';
  end if;

  v_year := extract(year from (now() at time zone 'Europe/Paris'))::smallint;
  insert into tax_receipt_counters (organization_id, year, last_number) values (o.id, v_year, 1)
  on conflict (organization_id, year) do update set last_number = tax_receipt_counters.last_number + 1
  returning last_number into v_number;

  insert into tax_receipts (
    organization_id, transaction_id, donor_user_id, receipt_number, amount_cents, donation_date,
    donor_name, donor_address_line1, donor_postal_code, donor_city, donor_country, donor_email,
    org_name, org_address, org_siren, org_rna, org_object, org_kind, org_kind_detail, signatory_name, signatory_title
  ) values (
    o.id, t.id, p_user, v_year || '-' || lpad(v_number::text, 5, '0'), t.free_donation_cents,
    (coalesce(t.succeeded_at, t.created_at) at time zone 'Europe/Paris')::date,
    trim(p_donor_name), trim(p_address_line1), trim(p_postal_code), trim(p_city), coalesce(nullif(trim(p_country), ''), 'France'),
    nullif(trim(p_email), ''),
    o.name, concat_ws(' ', o.address_line1 || ',', o.postal_code, o.city), o.siren, o.rna,
    o.tax_receipt_object, o.tax_receipt_org_kind, o.tax_receipt_org_kind_detail,
    o.tax_receipt_signatory_name, o.tax_receipt_signatory_title
  ) returning id into v_id;

  insert into audit_log (actor_id, action, entity_type, entity_id, after)
  values (p_user, 'tax_receipt.issue', 'tax_receipt', v_id::text,
          jsonb_build_object('transaction_id', t.id, 'organization_id', o.id, 'amount_cents', t.free_donation_cents,
                             'receipt_number', v_year || '-' || lpad(v_number::text, 5, '0')));
  return v_id;
end;
$$;
revoke all on function issue_tax_receipt(uuid, uuid, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function issue_tax_receipt(uuid, uuid, text, text, text, text, text, text) to service_role;

-- ---------------------------------------------------------------------------
-- Décision de l'équipe sur la demande d'une association (habilitée ou non), tracée.
-- ---------------------------------------------------------------------------
create or replace function review_tax_receipts(p_org uuid, p_actor uuid, p_approve boolean, p_proof text, p_note text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare
  v_before organizations%rowtype;
begin
  select * into v_before from organizations where id = p_org for update;
  if not found then raise exception 'Association inconnue'; end if;
  if p_approve and coalesce(trim(p_proof), '') = '' then
    raise exception 'Un justificatif est nécessaire pour déclarer l''association habilitée';
  end if;
  update organizations set
    tax_receipt_status = case when p_approve then 'eligible'::tax_receipt_status else 'not_eligible'::tax_receipt_status end,
    tax_receipt_proof_path = case when p_approve then trim(p_proof) else tax_receipt_proof_path end,
    review_note = coalesce(nullif(trim(p_note), ''), review_note),
    updated_at = now()
  where id = p_org;
  insert into audit_log (actor_id, action, entity_type, entity_id, before, after)
  values (p_actor, case when p_approve then 'organization.tax_receipts_approved' else 'organization.tax_receipts_refused' end,
          'organization', p_org::text,
          jsonb_build_object('tax_receipt_status', v_before.tax_receipt_status, 'tax_receipt_proof_path', v_before.tax_receipt_proof_path),
          jsonb_build_object('tax_receipt_status', case when p_approve then 'eligible' else 'not_eligible' end,
                             'tax_receipt_proof_path', case when p_approve then trim(p_proof) else v_before.tax_receipt_proof_path end,
                             'note', nullif(trim(p_note), '')));
end;
$$;
revoke all on function review_tax_receipts(uuid, uuid, boolean, text, text) from public, anon, authenticated;
grant execute on function review_tax_receipts(uuid, uuid, boolean, text, text) to service_role;

-- Documents justificatifs (rescrit, statuts) : espace PRIVÉ, lu par l'équipe avec un lien temporaire.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('justificatifs', 'justificatifs', false, 4194304, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

notify pgrst, 'reload schema';
