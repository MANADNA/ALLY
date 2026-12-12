-- =============================================================================
-- DONNÉES D'EXEMPLE — NE PAS UTILISER EN PRODUCTION
-- Les ONG ci-dessous sont FICTIVES (préfixe [EXEMPLE], is_sample = true).
-- Peut être relancé sans erreur : les lignes déjà présentes sont ignorées.
-- =============================================================================

insert into organization_categories (slug, name, position) values
  ('sante', 'Santé', 1),
  ('education', 'Éducation', 2),
  ('protection-enfance', 'Protection de l''enfance', 3),
  ('protection-animale', 'Protection animale', 4),
  ('environnement', 'Protection de l''environnement', 5),
  ('mer-migrants', 'Mer et migrants', 6),
  ('sport', 'Sport', 7),
  ('jeunesse', 'Jeunesse', 8)
on conflict (slug) do nothing;

insert into organizations (name, slug, description, tax_receipt_status, tax_receipt_proof_path, status, validated_at, label_granted_at, transparency_score, is_sample) values
  ('[EXEMPLE] Association Santé Fictive', 'exemple-sante', 'ONG fictive pour les tests.', 'eligible', 'exemples/justificatif-fictif.pdf', 'validated', now(), now(), 85, true),
  ('[EXEMPLE] Enfance Fictive', 'exemple-enfance', 'ONG fictive pour les tests.', 'eligible', 'exemples/justificatif-fictif.pdf', 'validated', now(), now(), 78, true),
  ('[EXEMPLE] Petite asso locale', 'exemple-petite-asso', 'Petite association fictive, ne délivre pas de reçu fiscal.', 'not_eligible', null, 'validated', now(), now(), 60, true),
  ('[EXEMPLE] Asso en attente', 'exemple-en-attente', 'Demande en cours de vérification.', 'unknown', null, 'in_review', null, null, null, true)
on conflict (slug) do nothing;

insert into organization_category_links (organization_id, category_id, is_primary)
select o.id, c.id, true from organizations o join organization_categories c on
  (o.slug, c.slug) in (('exemple-sante','sante'), ('exemple-enfance','protection-enfance'),
                       ('exemple-petite-asso','environnement'), ('exemple-en-attente','jeunesse'))
on conflict do nothing;
