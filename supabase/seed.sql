-- =============================================================================
-- DONNÉES D'EXEMPLE — NE PAS UTILISER EN PRODUCTION
-- Les ONG ci-dessous sont FICTIVES (préfixe [EXEMPLE], is_sample = true).
-- Peut être relancé sans erreur : les lignes déjà présentes sont ignorées.
-- =============================================================================

insert into organization_categories (slug, name, position) values
  ('droits-humains', 'Droits de l''Homme', 1),
  ('justice-animale', 'Justice animale', 2),
  ('agriculture-environnement', 'Agriculture & Environnement', 3),
  ('sante', 'Santé', 4),
  ('education', 'Éducation', 5),
  ('solidarite-internationale', 'Solidarité internationale', 6),
  ('culture', 'Culture', 7)
on conflict (slug) do nothing;

insert into organizations (name, slug, description, tax_receipt_status, tax_receipt_proof_path, status, validated_at, label_granted_at, transparency_score, is_sample) values
  ('[EXEMPLE] Association Santé Fictive', 'exemple-sante', 'ONG fictive pour les tests.', 'eligible', 'exemples/justificatif-fictif.pdf', 'validated', now(), now(), 85, true),
  ('[EXEMPLE] Enfance Fictive', 'exemple-enfance', 'ONG fictive pour les tests.', 'eligible', 'exemples/justificatif-fictif.pdf', 'validated', now(), now(), 78, true),
  ('[EXEMPLE] Petite asso locale', 'exemple-petite-asso', 'Petite association fictive, ne délivre pas de reçu fiscal.', 'not_eligible', null, 'validated', now(), now(), 60, true),
  ('[EXEMPLE] Asso en attente', 'exemple-en-attente', 'Demande en cours de vérification.', 'unknown', null, 'in_review', null, null, null, true)
on conflict (slug) do nothing;

insert into organization_category_links (organization_id, category_id, is_primary)
select o.id, c.id, true from organizations o join organization_categories c on
  (o.slug, c.slug) in (('exemple-sante','sante'), ('exemple-enfance','droits-humains'),
                       ('exemple-petite-asso','agriculture-environnement'), ('exemple-en-attente','education'))
on conflict do nothing;
