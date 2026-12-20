-- Tests des garde-fous du schéma. Lancer avec : npm run test:db
-- Chaque bloc doit réussir ; un garde-fou qui ne bloque pas fait échouer le test.
\set ON_ERROR_STOP 1

-- Inscription : profil + rôle client créés automatiquement
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000001', 'pro@exemple.test');
do $$ begin
  assert (select count(*) from user_roles where user_id = '00000000-0000-0000-0000-000000000001' and role = 'customer') = 1,
    'le rôle client doit être créé à l''inscription';
end $$;

insert into user_roles values ('00000000-0000-0000-0000-000000000001', 'professional');
insert into professional_profiles (id, user_id, kind, public_name)
  values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'artist', '[EXEMPLE] Artiste');
insert into encashments (id, professional_id, kind, title, price_cents, ngo_share_bps)
  values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'product', '[EXEMPLE] Œuvre', 15000, 3000);

-- Transaction équilibrée (exemple 1 sans commission, 3 € de contribution, 2,60 € de frais)
insert into transactions (id, encashment_id, professional_id, organization_id, gross_cents, price_cents,
  commission_bps, commission_cents, ngo_share_bps, ngo_share_cents, free_donation_cents, ngo_total_cents,
  platform_tip_cents, stripe_fee_cents, professional_net_cents, platform_net_cents, contribution_mode, stripe_fee_bearer)
select '30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001',
  id, 15800, 15000, 0, 0, 3000, 4500, 500, 5000, 300, 260, 10500, 40, 'deducted_from_professional', 'platform'
from organizations where slug = 'exemple-sante';

create function expect_failure(sql text, label text) returns void language plpgsql as $$
begin
  begin
    execute sql;
  exception when others then
    raise notice 'OK (bloqué) : %', label;
    return;
  end;
  raise exception 'ÉCHEC : % aurait dû être bloqué', label;
end $$;

select expect_failure($$
  insert into transactions (encashment_id, professional_id, organization_id, gross_cents, price_cents,
    commission_bps, commission_cents, ngo_share_bps, ngo_share_cents, ngo_total_cents,
    professional_net_cents, platform_net_cents, contribution_mode, stripe_fee_bearer)
  select '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', id,
    15000, 15000, 0, 0, 3000, 4500, 4500, 10501, 0, 'deducted_from_professional', 'platform'
  from organizations where slug = 'exemple-sante' $$, 'transaction déséquilibrée d''un centime');

select expect_failure($$ update transactions set professional_net_cents = 1 where id = '30000000-0000-0000-0000-000000000001' $$,
  'modification d''un montant figé');
update transactions set status = 'succeeded', succeeded_at = now() where id = '30000000-0000-0000-0000-000000000001';

select expect_failure($$ insert into encashments (professional_id, kind, title, price_cents, ngo_share_bps)
  values ('10000000-0000-0000-0000-000000000001', 'product', 'x', 1000, 10001) $$, 'part ONG supérieure à 100 %');
select expect_failure($$ insert into encashments (professional_id, kind, title, price_cents, ngo_share_bps)
  values ('10000000-0000-0000-0000-000000000001', 'free_amount', 'x', 1000, 1000) $$, 'encaissement libre avec un prix fixe');

-- Versements : la même clé ou le même bénéficiaire ne peut pas être payé deux fois
insert into payouts (transaction_id, recipient_type, professional_id, amount_cents, idempotency_key)
  values ('30000000-0000-0000-0000-000000000001', 'professional', '10000000-0000-0000-0000-000000000001', 10500, 'tx_30000000_pro');
select expect_failure($$ insert into payouts (transaction_id, recipient_type, professional_id, amount_cents, idempotency_key)
  values ('30000000-0000-0000-0000-000000000001', 'professional', '10000000-0000-0000-0000-000000000001', 10500, 'tx_30000000_pro_bis') $$,
  'deuxième versement au même bénéficiaire');

-- ONG : pas d'« habilitée » sans justificatif
select expect_failure($$ insert into organizations (name, slug, tax_receipt_status) values ('x', 'x', 'eligible') $$,
  'ONG habilitée sans justificatif');

-- Journal d'audit : ajout seulement
insert into audit_log (actor_id, action, entity_type, entity_id) values (null, 'test.insert', 'test', '1');
select expect_failure($$ delete from audit_log $$, 'suppression dans le journal d''audit');
select expect_failure($$ update audit_log set action = 'x' $$, 'modification du journal d''audit');

-- Donateur : un prénom n'est possible que si le donateur choisit d'être visible
select expect_failure($$ insert into donor_preferences (transaction_id, anonymous, display_name)
  values ('30000000-0000-0000-0000-000000000001', true, 'Marie') $$, 'prénom affiché alors que le donateur est anonyme');

-- Un utilisateur connecté lit ses propres rôles (droits + RLS), et pas ceux des autres
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000002', 'autre@exemple.test');
set role authenticated;
select set_config('request.jwt.sub', '00000000-0000-0000-0000-000000000001', false);
do $$ begin
  assert (select count(*) from user_roles) = 2, 'l''utilisateur doit voir ses 2 rôles (client + professionnel), et seulement les siens';
  assert (select count(*) from organizations where is_sample) = 3, 'seules les ONG validées sont visibles';
end $$;
select expect_failure($$ insert into transactions (encashment_id) values (null) $$, 'écriture directe d''une transaction par un utilisateur');
reset role;
select set_config('request.jwt.sub', '', false);

-- Étape 2 : demande d'inscription puis validation par un admin
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000009', 'admin@exemple.test');
insert into user_roles values ('00000000-0000-0000-0000-000000000009', 'admin');
select submit_organization_application('00000000-0000-0000-0000-000000000002', '[EXEMPLE] Ocean Care', 'exemple-sante',
  'Description', '', '123456789', '', 'c@exemple.test', true, array[5, 6]::smallint[], 5::smallint);
do $$
declare v_id uuid; v_slug text;
begin
  select id, slug into v_id, v_slug from organizations where name = '[EXEMPLE] Ocean Care';
  assert v_slug = 'exemple-sante-2', 'un slug déjà pris reçoit un suffixe';
  assert (select count(*) from organization_category_links where organization_id = v_id) = 2;
  assert (select count(*) from organization_members where organization_id = v_id) = 1;
end $$;
select expect_failure($$ select review_organization((select id from organizations where name = '[EXEMPLE] Ocean Care'),
  '00000000-0000-0000-0000-000000000009', 'validate', 'validated', '') $$, 'validation sans vérification préalable');
select expect_failure($$ select review_organization((select id from organizations where name = '[EXEMPLE] Ocean Care'),
  '00000000-0000-0000-0000-000000000002', 'start_review', 'in_review', '') $$, 'décision prise par un non-administrateur');
select review_organization((select id from organizations where name = '[EXEMPLE] Ocean Care'),
  '00000000-0000-0000-0000-000000000009', 'start_review', 'in_review', '');
select expect_failure($$ select review_organization((select id from organizations where name = '[EXEMPLE] Ocean Care'),
  '00000000-0000-0000-0000-000000000009', 'validate', 'validated', '', 'eligible', null) $$, 'habilitée sans justificatif');
select review_organization((select id from organizations where name = '[EXEMPLE] Ocean Care'),
  '00000000-0000-0000-0000-000000000009', 'validate', 'validated', '', 'eligible', 'Rescrit fiscal reçu le 12/12');
do $$ begin
  assert (select status = 'validated' and label_granted_at is not null and tax_receipt_status = 'eligible'
          from organizations where name = '[EXEMPLE] Ocean Care'), 'ONG validée avec label et statut fiscal';
  assert exists (select 1 from user_roles where user_id = '00000000-0000-0000-0000-000000000002' and role = 'ngo_member'),
    'le demandeur devient membre d''ONG';
  assert (select count(*) from audit_log where action like 'organization.%') = 3, 'soumission + 2 décisions tracées';
end $$;
select review_organization((select id from organizations where name = '[EXEMPLE] Ocean Care'),
  '00000000-0000-0000-0000-000000000009', 'suspend', 'suspended', 'Comptes non publiés');
do $$ begin
  assert (select label_granted_at is null from organizations where name = '[EXEMPLE] Ocean Care'), 'la suspension retire le label';
end $$;
set role anon;
select set_config('request.jwt.sub', '', false);
do $$ begin
  assert (select count(*) from organizations) = 3, 'un visiteur non connecté lit la bibliothèque (ONG validées seulement)';
  perform count(*) from encashments;
end $$;
reset role;
set role authenticated;
select expect_failure($$ select review_organization(gen_random_uuid(), gen_random_uuid(), 'x', 'validated', '') $$,
  'appel direct de la fonction de validation par un utilisateur');
reset role;

-- Étape 3 : professionnel, lien automatique, audit du pourcentage, encaissement en magasin
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000003', 'coiffeuse@exemple.test');
select become_professional('00000000-0000-0000-0000-000000000003', 'merchant', '[EXEMPLE] Salon Coiffure', '', '');
do $$
declare v_pro uuid; v_enc uuid; v_link text;
begin
  assert exists (select 1 from user_roles where user_id = '00000000-0000-0000-0000-000000000003' and role = 'professional');
  select id into v_pro from professional_profiles where user_id = '00000000-0000-0000-0000-000000000003';
  insert into encashments (professional_id, kind, title, ngo_share_bps, contribution_cents)
    values (v_pro, 'free_amount', '[EXEMPLE] Prestation', 1000, 200) returning id into v_enc;
  select public_id into v_link from payment_links where encashment_id = v_enc;
  assert v_link is not null, 'un lien de paiement est créé automatiquement';
  assert v_link !~ '[+/=]', 'l''identifiant public ne contient pas de caractère gênant';
  update encashments set ngo_share_bps = 1500 where id = v_enc;
  assert exists (select 1 from audit_log where action = 'encashment.share_changed' and entity_id = v_enc::text
                 and (after->>'ngo_share_bps')::int = 1500), 'changement de pourcentage tracé';
  insert into payment_requests (encashment_id, amount_cents) values (v_enc, 4000);
end $$;
select expect_failure($$ insert into payment_requests (encashment_id, amount_cents)
  select id, 0 from encashments where title = '[EXEMPLE] Prestation' $$, 'encaissement en magasin à 0 €');

-- Étape 4 : tentative de paiement figée
do $$
declare v_enc uuid; v_pro uuid; v_org uuid; v_id uuid;
begin
  select id, professional_id into v_enc, v_pro from encashments where title = '[EXEMPLE] Prestation';
  select id into v_org from organizations where status = 'validated' limit 1;
  insert into checkout_sessions (encashment_id, professional_id, organization_id, price_cents, ngo_share_bps,
    professional_contribution_cents, free_donation_cents, platform_tip_cents, gross_cents, ngo_total_cents, professional_net_cents)
  values (v_enc, v_pro, v_org, 4000, 1500, 200, 500, 100, 4600, 1300, 3200) returning id into v_id;
  update checkout_sessions set status = 'completed', stripe_payment_intent_id = 'pi_test_1' where id = v_id;
  assert (select status from checkout_sessions where id = v_id) = 'completed', 'le statut d''un paiement peut évoluer';
end $$;
select expect_failure($$ update checkout_sessions set gross_cents = gross_cents + 1, price_cents = price_cents + 1 $$,
  'modification des montants d''un paiement');
select expect_failure($$ insert into checkout_sessions (encashment_id, professional_id, organization_id, price_cents, ngo_share_bps,
    gross_cents, ngo_total_cents, professional_net_cents)
  select encashment_id, professional_id, organization_id, 4000, 0, 4001, 0, 4000 from checkout_sessions limit 1 $$,
  'paiement dont le total ne correspond pas au détail');
set role anon;
select set_config('request.jwt.sub', '', false);
select expect_failure($$ select count(*) from checkout_sessions $$, 'lecture des paiements par un visiteur');
reset role;

-- Étapes 8 et 8b : projets et publications des associations
do $$
declare v_org uuid; v_hidden uuid;
begin
  select id into v_org from organizations where status = 'validated' limit 1;
  insert into organization_projects (organization_id, title, goal_cents) values (v_org, '[EXEMPLE] Cantine solidaire', 500000);
  insert into organization_posts (organization_id, kind, title, impact_value, impact_unit) values (v_org, 'result', '[EXEMPLE] Bilan', 1200, 'repas servis');
  insert into organization_posts (organization_id, kind, title, hidden) values (v_org, 'news', '[EXEMPLE] Retirée', true) returning id into v_hidden;
  update checkout_sessions set customer_user_id = '00000000-0000-0000-0000-000000000001' where status = 'completed';
end $$;
select expect_failure($$ insert into organization_posts (organization_id, kind, title, impact_value)
  select id, 'result', 'Chiffre sans unité', 10 from organizations limit 1 $$, 'chiffre d''impact sans unité');
select expect_failure($$ insert into organization_projects (organization_id, title, goal_cents)
  select id, 'Objectif nul', 0 from organizations limit 1 $$, 'objectif de projet à 0 €');
set role anon;
select set_config('request.jwt.sub', '', false);
do $$ begin
  assert (select count(*) from organization_posts where title = '[EXEMPLE] Bilan') = 1, 'résultat public visible';
  assert (select count(*) from organization_posts where hidden) = 0, 'publication retirée invisible du public';
  assert (select count(*) from organization_projects) >= 1, 'projets publics visibles';
end $$;
select expect_failure($$ insert into organization_posts (organization_id, kind, title) select id, 'news', 'Pirate' from organizations limit 1 $$,
  'publication écrite par un visiteur');
reset role;

\echo 'TOUS LES TESTS DU SCHÉMA SONT PASSÉS'
