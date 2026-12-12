-- =============================================================================
-- Étape 2 : demandes d'inscription des ONG et validation par l'administrateur.
-- Les opérations sensibles sont des fonctions SQL atomiques (tout ou rien),
-- réservées au serveur (clé de service), qui écrivent aussi le journal d'audit.
-- =============================================================================

alter table organizations
  add column if not exists submitted_by uuid references profiles (id),
  add column if not exists contact_email text,
  add column if not exists review_note text,         -- dernière note de l'administrateur (visible par l'ONG)
  add column if not exists claims_tax_receipts boolean not null default false; -- déclaré par l'ONG, à vérifier

-- Dépôt d'une demande : crée l'ONG (état « demande envoyée »), ses rubriques et le lien avec le demandeur.
create or replace function submit_organization_application(
  p_user uuid, p_name text, p_slug text, p_description text, p_website text,
  p_siren text, p_rna text, p_contact_email text, p_claims_tax_receipts boolean,
  p_category_ids smallint[], p_primary_category_id smallint
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_slug text := p_slug;
  v_n int := 1;
begin
  if not (p_primary_category_id = any (p_category_ids)) then
    raise exception 'La rubrique principale doit faire partie des rubriques choisies';
  end if;
  while exists (select 1 from organizations where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := p_slug || '-' || v_n;
  end loop;

  insert into organizations (name, slug, description, website, siren, rna, contact_email,
                             claims_tax_receipts, submitted_by, status)
  values (p_name, v_slug, p_description, nullif(p_website, ''), nullif(p_siren, ''), nullif(p_rna, ''),
          p_contact_email, p_claims_tax_receipts, p_user, 'submitted')
  returning id into v_id;

  insert into organization_category_links (organization_id, category_id, is_primary)
  select v_id, c, c = p_primary_category_id from unnest(p_category_ids) as c;

  insert into organization_members (organization_id, user_id) values (v_id, p_user);

  insert into audit_log (actor_id, action, entity_type, entity_id, after)
  values (p_user, 'organization.submit', 'organization', v_id::text,
          jsonb_build_object('name', p_name, 'slug', v_slug, 'claims_tax_receipts', p_claims_tax_receipts));
  return v_id;
end;
$$;

-- Décision de l'administrateur. L'état suivant est calculé côté serveur
-- (src/lib/organizations/status.ts) et revérifié ici.
create or replace function review_organization(
  p_org uuid, p_actor uuid, p_action text, p_next organization_status, p_note text,
  p_tax_status tax_receipt_status default null, p_tax_proof text default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_before organizations%rowtype;
  v_after organizations%rowtype;
begin
  if not exists (select 1 from user_roles where user_id = p_actor and role = 'admin') then
    raise exception 'Action réservée aux administrateurs';
  end if;
  select * into v_before from organizations where id = p_org for update;
  if not found then raise exception 'ONG introuvable'; end if;

  if not (
    (p_action = 'start_review' and v_before.status = 'submitted' and p_next = 'in_review') or
    (p_action = 'request_info' and v_before.status in ('submitted', 'in_review') and p_next = 'in_review') or
    (p_action = 'validate' and v_before.status = 'in_review' and p_next = 'validated') or
    (p_action = 'reject' and v_before.status in ('submitted', 'in_review', 'validated', 'suspended') and p_next = 'removed') or
    (p_action = 'suspend' and v_before.status = 'validated' and p_next = 'suspended') or
    (p_action = 'reinstate' and v_before.status = 'suspended' and p_next = 'validated')
  ) then
    raise exception 'Transition interdite : % depuis %', p_action, v_before.status;
  end if;

  update organizations set
    status = p_next,
    review_note = coalesce(nullif(p_note, ''), review_note),
    tax_receipt_status = coalesce(p_tax_status, tax_receipt_status),
    tax_receipt_proof_path = case when p_tax_status = 'eligible' then coalesce(nullif(p_tax_proof, ''), tax_receipt_proof_path)
                                  when p_tax_status is not null then null
                                  else tax_receipt_proof_path end,
    validated_at = case when p_action = 'validate' then now() else validated_at end,
    label_granted_at = case when p_action = 'validate' then now()
                            when p_next in ('suspended', 'removed') then null
                            when p_action = 'reinstate' then now()
                            else label_granted_at end,
    updated_at = now()
  where id = p_org
  returning * into v_after;

  -- Validation : les membres de l'ONG reçoivent le rôle « membre d'ONG ».
  if p_action = 'validate' then
    insert into user_roles (user_id, role)
    select m.user_id, 'ngo_member' from organization_members m where m.organization_id = p_org
    on conflict do nothing;
  end if;

  insert into audit_log (actor_id, action, entity_type, entity_id, before, after)
  values (p_actor, 'organization.' || p_action, 'organization', p_org::text,
          jsonb_build_object('status', v_before.status, 'tax_receipt_status', v_before.tax_receipt_status,
                             'label', v_before.label_granted_at is not null),
          jsonb_build_object('status', v_after.status, 'tax_receipt_status', v_after.tax_receipt_status,
                             'label', v_after.label_granted_at is not null, 'note', nullif(p_note, '')));
end;
$$;

-- Réservées au serveur.
revoke all on function submit_organization_application(uuid, text, text, text, text, text, text, text, boolean, smallint[], smallint) from public, anon, authenticated;
revoke all on function review_organization(uuid, uuid, text, organization_status, text, tax_receipt_status, text) from public, anon, authenticated;
grant execute on function submit_organization_application(uuid, text, text, text, text, text, text, text, boolean, smallint[], smallint) to service_role;
grant execute on function review_organization(uuid, uuid, text, organization_status, text, tax_receipt_status, text) to service_role;

-- Les colonnes ajoutées suivent les droits déjà accordés sur la table.
