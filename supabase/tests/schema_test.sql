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

-- Étape 5 : paiement confirmé → transaction figée et virements (rejouable)
do $$
declare v_chk uuid; v_tx uuid; v_tx2 uuid; v_pro_payout uuid;
begin
  insert into checkout_sessions (encashment_id, professional_id, organization_id, price_cents, ngo_share_bps,
    professional_contribution_cents, free_donation_cents, platform_tip_cents, gross_cents, ngo_total_cents, professional_net_cents)
  select encashment_id, professional_id, organization_id, 50000, 1000, 0, 2000, 200, 52200, 7000, 45000
  from checkout_sessions limit 1 returning id into v_chk;
  assert (select commission_bps = 0 and contribution_mode = 'deducted_from_professional' and stripe_fee_bearer = 'platform'
          from checkout_sessions where id = v_chk), 'réglages figés par défaut';

  v_tx := record_checkout_payment(v_chk, 'cs_test_5', 'pi_test_5', 'ch_test_5', 808, 0, 5000, 45000, -608);
  v_tx2 := record_checkout_payment(v_chk, 'cs_test_5', 'pi_test_5', 'ch_test_5', 808, 0, 5000, 45000, -608);
  assert v_tx = v_tx2, 'un webhook rejoué renvoie la même transaction';
  assert (select count(*) from transactions where checkout_session_id = v_chk) = 1, 'une seule transaction par paiement';
  assert (select status from checkout_sessions where id = v_chk) = 'completed', 'paiement marqué terminé';
  assert (select count(*) from payouts where transaction_id = v_tx) = 2, 'un virement pour le pro et un pour l''ONG';
  assert (select amount_cents from payouts where transaction_id = v_tx and recipient_type = 'organization') = 7000, 'part ONG';

  select id into v_pro_payout from payouts where transaction_id = v_tx and recipient_type = 'professional';
  assert claim_payout(v_pro_payout), 'premier envoi réservé';
  assert not claim_payout(v_pro_payout), 'un virement en cours ne peut pas être réservé deux fois';
  update payouts set status = 'paid', stripe_transfer_id = 'tr_test_5' where id = v_pro_payout;
  assert not claim_payout(v_pro_payout), 'un virement envoyé ne repart jamais';

  -- Remboursement total : 45 000 repris au pro, 7 000 dus par le pro, 200 rendus par la plateforme
  perform record_refund(v_tx, 're_test_5', 0, 52200, 200, 52000, 45000, 0, 7000, 'trr_test_5', 'needs_review', 'test');
  perform record_refund(v_tx, 're_test_5', 0, 52200, 200, 52000, 45000, 0, 7000, 'trr_test_5', 'needs_review', 'test');
  assert (select count(*) from refunds where transaction_id = v_tx) = 1, 'remboursement compté une fois';
  assert (select status = 'refunded' and refunded_cents = 52200 from transactions where id = v_tx), 'transaction remboursée';
  assert (select reversed_cents from payouts where id = v_pro_payout) = 45000, 'reprise notée sur le virement du pro';
  assert (select reversed_cents from payouts where transaction_id = v_tx and recipient_type = 'organization') = 0, 'l''ONG garde sa part';
end $$;
insert into checkout_sessions (encashment_id, professional_id, organization_id, price_cents, ngo_share_bps,
  gross_cents, ngo_total_cents, professional_net_cents)
select encashment_id, professional_id, organization_id, 1234, 0, 1234, 0, 1234 from checkout_sessions limit 1;
select expect_failure($$ select record_checkout_payment(id, 'cs_x', 'pi_x', 'ch_x', 50, 0, 0, 1234, -49)
  from checkout_sessions where gross_cents = 1234 $$, 'transaction déséquilibrée par le webhook');
do $$ begin
  assert (select count(*) from transactions t join checkout_sessions c on c.id = t.checkout_session_id where c.gross_cents = 1234) = 0,
    'aucune transaction partielle après un refus';
end $$;
select expect_failure($$ select record_refund(id, 're_trop', refunded_cents, 1, 0, 1, 0, 0, 1, null, 'done', null)
  from transactions where status = 'refunded' limit 1 $$, 'rembourser plus que le montant payé');
select expect_failure($$ select record_refund(id, 're_desequilibre', refunded_cents, 100, 0, 90, 0, 0, 90, null, 'done', null)
  from transactions where status = 'partially_refunded' or status = 'succeeded' limit 1 $$, 'remboursement déséquilibré');
select expect_failure($$ update checkout_sessions set commission_bps = 300 $$, 'modification des réglages figés d''un paiement');
set role authenticated;
select set_config('request.jwt.sub', '00000000-0000-0000-0000-000000000099', false);
select expect_failure($$ select claim_payout(id) from payouts limit 1 $$, 'réservation d''un virement par un utilisateur');
select expect_failure($$ select record_checkout_payment(id, 'a', 'b', 'c', 0, 0, 0, 0, 0) from checkout_sessions limit 1 $$,
  'enregistrement d''un paiement par un utilisateur');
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


-- Reçus fiscaux : mandat + validation obligatoires, numérotation continue, reçu figé
select expect_failure($$ select issue_tax_receipt('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
  'Jean Exemple', '1 rue Fictive', '97110', 'Pointe-à-Pitre', 'France', null) $$, 'reçu sans mandat de l''association');
update organizations set tax_receipt_mandate_at = now(), tax_receipt_org_kind = 'interet_general', tax_receipt_object = 'Aide aux malades',
  tax_receipt_signatory_name = 'Marie Fictive', tax_receipt_signatory_title = 'Présidente',
  address_line1 = '2 rue des Tests', postal_code = '97110', city = 'Pointe-à-Pitre'
  where slug = 'exemple-sante';
do $$
declare v1 uuid; v2 uuid;
begin
  v1 := issue_tax_receipt('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
    'Jean Exemple', '1 rue Fictive', '97110', 'Pointe-à-Pitre', '', 'jean@exemple.test');
  v2 := issue_tax_receipt('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
    'Autre Nom', '1 rue Fictive', '97110', 'Pointe-à-Pitre', '', null);
  assert v1 = v2, 'un seul reçu par paiement';
  assert (select amount_cents from tax_receipts where id = v1) = 500, 'le reçu porte seulement le don libre';
  assert (select receipt_number from tax_receipts where id = v1) like '%-00001', 'numérotation continue';
  assert (select donor_name from tax_receipts where id = v1) = 'Jean Exemple', 'nom du premier envoi conservé';
  assert (select count(*) from audit_log where action = 'tax_receipt.issue') = 1, 'émission tracée';
end $$;
select expect_failure($$ update tax_receipts set amount_cents = 1 $$, 'modification d''un reçu émis');
select expect_failure($$ delete from tax_receipts $$, 'suppression d''un reçu émis');
select expect_failure($$ update tax_receipts set cancelled_at = now() $$, 'annulation sans motif');
set role authenticated;
select set_config('request.jwt.sub', '00000000-0000-0000-0000-000000000001', false);
do $$ begin
  assert (select count(*) from tax_receipts) = 1, 'le donateur voit son reçu';
end $$;
select expect_failure($$ select issue_tax_receipt('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
  'X', 'Y', '1', 'Z', '', null) $$, 'émission directe par un utilisateur');
select set_config('request.jwt.sub', '00000000-0000-0000-0000-000000000099', false);
do $$ begin
  assert (select count(*) from tax_receipts) = 0, 'reçu invisible pour un autre compte';
end $$;
reset role;
update tax_receipts set cancelled_at = now(), cancel_reason = 'Test';
select expect_failure($$ update tax_receipts set cancel_reason = 'Autre' $$, 'seconde modification après annulation');

\echo 'TOUS LES TESTS DU SCHÉMA SONT PASSÉS'
