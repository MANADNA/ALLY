-- =============================================================================
-- Étape 5 : répartition branchée sur Stripe (mode test).
-- Webhook signé → transaction définitive (frais Stripe réels) → virements idempotents au pro et à l'ONG.
-- Remboursements : l'ONG garde sa part, le professionnel rembourse (décision du 12 déc. 2026).
-- Peut être relancée sans erreur.
-- =============================================================================

-- Les réglages de répartition appliqués sont figés avec la tentative de paiement, pour que la
-- transaction définitive ne dépende jamais des réglages du moment où le webhook arrive.
-- Valeurs par défaut = réglages en vigueur depuis le 12 déc. 2026 (0 %, contribution prélevée, frais plateforme).
alter table checkout_sessions
  add column if not exists commission_bps integer not null default 0 check (commission_bps between 0 and 10000),
  add column if not exists contribution_mode contribution_mode not null default 'deducted_from_professional',
  add column if not exists stripe_fee_bearer stripe_fee_bearer not null default 'platform';

create or replace function forbid_checkout_amount_changes() returns trigger language plpgsql as $$
begin
  if (new.price_cents, new.ngo_share_bps, new.professional_contribution_cents, new.free_donation_cents,
      new.platform_tip_cents, new.gross_cents, new.ngo_total_cents, new.professional_net_cents,
      new.encashment_id, new.professional_id, new.organization_id,
      new.commission_bps, new.contribution_mode, new.stripe_fee_bearer)
     is distinct from
     (old.price_cents, old.ngo_share_bps, old.professional_contribution_cents, old.free_donation_cents,
      old.platform_tip_cents, old.gross_cents, old.ngo_total_cents, old.professional_net_cents,
      old.encashment_id, old.professional_id, old.organization_id,
      old.commission_bps, old.contribution_mode, old.stripe_fee_bearer) then
    raise exception 'Les montants d''un paiement sont figés et ne peuvent pas être modifiés';
  end if;
  return new;
end;
$$;

-- Lien transaction ↔ tentative de paiement (une seule transaction par paiement) et paiement Stripe source.
alter table transactions
  add column if not exists checkout_session_id uuid unique references checkout_sessions (id),
  add column if not exists stripe_charge_id text unique,
  -- Cumul remboursé au client (ne modifie jamais la décomposition d'origine).
  add column if not exists refunded_cents bigint not null default 0 check (refunded_cents >= 0);
do $$ begin
  alter table transactions add constraint refunded_not_above_gross check (refunded_cents <= gross_cents);
exception when duplicate_object then null;
end $$;

-- Montant repris au bénéficiaire (annulation partielle ou totale du virement Stripe).
alter table payouts
  add column if not exists reversed_cents bigint not null default 0 check (reversed_cents >= 0);

-- ---------------------------------------------------------------------------
-- Remboursements : décomposition figée de chaque remboursement Stripe.
-- amount = platform_cents (contribution volontaire rendue par la plateforme)
--        + professional_cents (à la charge du pro : repris sur son virement, retenu s'il n'est pas parti,
--          ou dû s'il n'a pas pu être repris). L'ONG garde toujours sa part.
-- ---------------------------------------------------------------------------
do $$ begin
  create type refund_status as enum ('done', 'needs_review');
exception when duplicate_object then null;
end $$;
create table if not exists refunds (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references transactions (id),
  stripe_refund_id text not null unique,
  amount_cents bigint not null check (amount_cents > 0),
  platform_cents bigint not null check (platform_cents >= 0),
  professional_cents bigint not null check (professional_cents >= 0),
  reversed_cents bigint not null check (reversed_cents >= 0),
  withheld_cents bigint not null check (withheld_cents >= 0),
  professional_debt_cents bigint not null check (professional_debt_cents >= 0),
  stripe_transfer_reversal_id text unique,
  status refund_status not null,
  note text,
  created_at timestamptz not null default now(),
  constraint refund_balances check (amount_cents = platform_cents + professional_cents),
  constraint refund_professional_balances check (professional_cents = reversed_cents + withheld_cents + professional_debt_cents)
);
create index if not exists refunds_transaction_id_idx on refunds (transaction_id);

alter table refunds enable row level security;
drop policy if exists refunds_parties on refunds;
create policy refunds_parties on refunds for select using (
  has_role('admin')
  or exists (select 1 from transactions t where t.id = refunds.transaction_id
             and (owns_professional(t.professional_id) or is_org_member(t.organization_id)))
);
grant select on refunds to authenticated;
grant all on refunds to service_role;

-- ---------------------------------------------------------------------------
-- Enregistre un paiement confirmé : transaction figée + virements à faire, en une seule opération.
-- Rejouable : un webhook reçu deux fois renvoie la même transaction, sans doublon.
-- ---------------------------------------------------------------------------
create or replace function record_checkout_payment(
  p_checkout_id uuid,
  p_stripe_checkout_session_id text,
  p_stripe_payment_intent_id text,
  p_stripe_charge_id text,
  p_stripe_fee_cents bigint,
  p_commission_cents bigint,
  p_ngo_share_cents bigint,
  p_professional_net_cents bigint,
  p_platform_net_cents bigint
) returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare
  c checkout_sessions%rowtype;
  v_tx uuid;
begin
  select * into c from checkout_sessions where id = p_checkout_id for update;
  if not found then raise exception 'Tentative de paiement inconnue : %', p_checkout_id; end if;

  select id into v_tx from transactions where checkout_session_id = p_checkout_id;
  if v_tx is not null then return v_tx; end if;

  insert into transactions (
    encashment_id, professional_id, organization_id, status, currency,
    gross_cents, price_cents, commission_bps, commission_cents, ngo_share_bps, ngo_share_cents,
    free_donation_cents, professional_contribution_cents, ngo_total_cents, platform_tip_cents,
    stripe_fee_cents, professional_net_cents, platform_net_cents, contribution_mode, stripe_fee_bearer,
    stripe_checkout_session_id, stripe_payment_intent_id, stripe_charge_id, checkout_session_id,
    donor_email, succeeded_at
  ) values (
    c.encashment_id, c.professional_id, c.organization_id, 'succeeded', c.currency,
    c.gross_cents, c.price_cents, c.commission_bps, p_commission_cents, c.ngo_share_bps, p_ngo_share_cents,
    c.free_donation_cents, c.professional_contribution_cents, c.ngo_total_cents, c.platform_tip_cents,
    p_stripe_fee_cents, p_professional_net_cents, p_platform_net_cents, c.contribution_mode, c.stripe_fee_bearer,
    p_stripe_checkout_session_id, p_stripe_payment_intent_id, p_stripe_charge_id, c.id,
    c.donor_email, now()
  ) returning id into v_tx;

  update checkout_sessions set
    status = 'completed',
    completed_at = coalesce(completed_at, now()),
    stripe_payment_intent_id = coalesce(stripe_payment_intent_id, p_stripe_payment_intent_id)
  where id = c.id;

  if p_professional_net_cents > 0 then
    insert into payouts (transaction_id, recipient_type, professional_id, amount_cents, idempotency_key)
    values (v_tx, 'professional', c.professional_id, p_professional_net_cents, 'virement-' || v_tx || '-pro');
  end if;
  if c.ngo_total_cents > 0 then
    insert into payouts (transaction_id, recipient_type, organization_id, amount_cents, idempotency_key)
    values (v_tx, 'organization', c.organization_id, c.ngo_total_cents, 'virement-' || v_tx || '-ong');
  end if;
  return v_tx;
end;
$$;

-- Réserve un virement avant de l'envoyer à Stripe : deux traitements simultanés ne peuvent pas
-- envoyer le même virement. Un virement resté « en cours » plus de 10 minutes (coupure) peut être repris ;
-- l'envoi vérifie alors chez Stripe qu'il n'est pas déjà parti.
create or replace function claim_payout(p_payout_id uuid) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  update payouts set status = 'in_transit', attempts = attempts + 1, updated_at = now()
  where id = p_payout_id
    and (status in ('pending', 'failed') or (status = 'in_transit' and updated_at < now() - interval '10 minutes'));
  return found;
end;
$$;

-- Enregistre un remboursement et ses effets, en une seule opération. Rejouable (même identifiant Stripe).
-- p_expected_refunded_before protège contre deux remboursements traités en même temps.
create or replace function record_refund(
  p_transaction_id uuid,
  p_stripe_refund_id text,
  p_expected_refunded_before bigint,
  p_amount_cents bigint,
  p_platform_cents bigint,
  p_professional_cents bigint,
  p_reversed_cents bigint,
  p_withheld_cents bigint,
  p_professional_debt_cents bigint,
  p_stripe_transfer_reversal_id text,
  p_status refund_status,
  p_note text
) returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare
  t transactions%rowtype;
  v_id uuid;
  v_payout payouts%rowtype;
begin
  select * into t from transactions where id = p_transaction_id for update;
  if not found then raise exception 'Transaction inconnue : %', p_transaction_id; end if;

  select id into v_id from refunds where stripe_refund_id = p_stripe_refund_id;
  if v_id is not null then return v_id; end if;

  if t.refunded_cents <> p_expected_refunded_before then
    raise exception 'Remboursement concurrent détecté sur la transaction %, nouvel essai nécessaire', p_transaction_id;
  end if;

  insert into refunds (transaction_id, stripe_refund_id, amount_cents, platform_cents, professional_cents,
    reversed_cents, withheld_cents, professional_debt_cents, stripe_transfer_reversal_id, status, note)
  values (p_transaction_id, p_stripe_refund_id, p_amount_cents, p_platform_cents, p_professional_cents,
    p_reversed_cents, p_withheld_cents, p_professional_debt_cents, p_stripe_transfer_reversal_id, p_status, p_note)
  returning id into v_id;

  update transactions set
    refunded_cents = refunded_cents + p_amount_cents,
    status = case when refunded_cents + p_amount_cents >= gross_cents then 'refunded'::transaction_status
                  else 'partially_refunded'::transaction_status end
  where id = p_transaction_id;

  if p_reversed_cents > 0 or p_withheld_cents > 0 then
    select * into v_payout from payouts
      where transaction_id = p_transaction_id and recipient_type = 'professional' for update;
    if not found then raise exception 'Virement du professionnel introuvable pour la transaction %', p_transaction_id; end if;
    if p_withheld_cents > 0 and v_payout.status not in ('pending', 'failed') then
      raise exception 'Le virement du professionnel est déjà parti : retenue impossible';
    end if;
    if p_withheld_cents > v_payout.amount_cents then raise exception 'Retenue supérieure au virement'; end if;
    update payouts set
      reversed_cents = reversed_cents + p_reversed_cents,
      amount_cents = case when p_withheld_cents > 0 and p_withheld_cents < amount_cents then amount_cents - p_withheld_cents else amount_cents end,
      status = case when p_withheld_cents > 0 and p_withheld_cents = amount_cents then 'canceled'::payout_status else status end,
      last_error = case when p_withheld_cents > 0 then 'Réduit après remboursement au client' else last_error end,
      updated_at = now()
    where id = v_payout.id;
  end if;
  return v_id;
end;
$$;

-- Fonctions réservées au serveur (clé de service).
revoke all on function record_checkout_payment(uuid, text, text, text, bigint, bigint, bigint, bigint, bigint) from public, anon, authenticated;
revoke all on function claim_payout(uuid) from public, anon, authenticated;
revoke all on function record_refund(uuid, text, bigint, bigint, bigint, bigint, bigint, bigint, bigint, text, refund_status, text) from public, anon, authenticated;
grant execute on function record_checkout_payment(uuid, text, text, text, bigint, bigint, bigint, bigint, bigint) to service_role;
grant execute on function claim_payout(uuid) to service_role;
grant execute on function record_refund(uuid, text, bigint, bigint, bigint, bigint, bigint, bigint, bigint, text, refund_status, text) to service_role;

notify pgrst, 'reload schema';
