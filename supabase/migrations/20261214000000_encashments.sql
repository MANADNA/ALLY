-- =============================================================================
-- Étape 3 : professionnels, encaissements, liens de paiement, encaissement en magasin.
-- =============================================================================

-- Identifiants publics sans caractères gênants dans une adresse (+ / =).
create or replace function public_token(p_bytes int default 9) returns text
language sql volatile as $$
  select translate(encode(gen_random_bytes(p_bytes), 'base64'), '+/=', '-_');
$$;
alter table payment_links alter column public_id set default public_token();
update payment_links set public_id = translate(public_id, '+/=', '-_') where public_id ~ '[+/=]';

-- Un lien de paiement est créé automatiquement pour chaque encaissement.
create or replace function create_payment_link() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into payment_links (encashment_id) values (new.id);
  return new;
end;
$$;
drop trigger if exists encashment_payment_link on encashments;
create trigger encashment_payment_link after insert on encashments
  for each row execute function create_payment_link();

-- Encaissement en magasin : le professionnel saisit le montant, le client scanne le QR.
create type payment_request_status as enum ('open', 'paid', 'expired', 'canceled');
create table payment_requests (
  id uuid primary key default gen_random_uuid(),
  encashment_id uuid not null references encashments (id) on delete cascade,
  public_id text not null unique default public_token(),
  amount_cents bigint not null check (amount_cents > 0),
  status payment_request_status not null default 'open',
  expires_at timestamptz not null default now() + interval '30 minutes',
  created_at timestamptz not null default now()
);
alter table payment_requests enable row level security;
create policy payment_requests_owner on payment_requests for select
  using (has_role('admin') or exists (select 1 from encashments e where e.id = encashment_id and owns_professional(e.professional_id)));
grant select on payment_requests to authenticated;
grant all on payment_requests to service_role;

-- Devenir professionnel : profil + rôle + audit, en une seule opération.
create or replace function become_professional(
  p_user uuid, p_kind professional_kind, p_public_name text, p_legal_name text, p_siret text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  insert into professional_profiles (user_id, kind, public_name, legal_name, siret)
  values (p_user, p_kind, p_public_name, nullif(p_legal_name, ''), nullif(p_siret, ''))
  returning id into v_id;
  insert into user_roles (user_id, role) values (p_user, 'professional') on conflict do nothing;
  insert into audit_log (actor_id, action, entity_type, entity_id, after)
  values (p_user, 'professional.create', 'professional', v_id::text,
          jsonb_build_object('kind', p_kind, 'public_name', p_public_name));
  return v_id;
end;
$$;
revoke all on function become_professional(uuid, professional_kind, text, text, text) from public, anon, authenticated;
grant execute on function become_professional(uuid, professional_kind, text, text, text) to service_role;

-- Les pourcentages reversés sont des actions sensibles : chaque changement est tracé.
create or replace function audit_encashment_share() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.ngo_share_bps is distinct from old.ngo_share_bps
     or new.contribution_cents is distinct from old.contribution_cents
     or new.default_organization_id is distinct from old.default_organization_id then
    insert into audit_log (actor_id, action, entity_type, entity_id, before, after)
    select p.user_id, 'encashment.share_changed', 'encashment', new.id::text,
           jsonb_build_object('ngo_share_bps', old.ngo_share_bps, 'contribution_cents', old.contribution_cents,
                              'organization_id', old.default_organization_id),
           jsonb_build_object('ngo_share_bps', new.ngo_share_bps, 'contribution_cents', new.contribution_cents,
                              'organization_id', new.default_organization_id)
    from professional_profiles p where p.id = new.professional_id;
  end if;
  return new;
end;
$$;
drop trigger if exists encashment_share_audit on encashments;
create trigger encashment_share_audit after update on encashments
  for each row execute function audit_encashment_share();
