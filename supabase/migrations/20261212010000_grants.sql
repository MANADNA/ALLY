-- =============================================================================
-- Droits d'accès explicites pour les rôles Supabase.
-- Les nouveaux projets Supabase n'accordent plus forcément ces droits par défaut :
-- sans eux, l'utilisateur connecté ne peut pas lire ses propres rôles et les espaces
-- protégés le refusent. La RLS continue de filtrer ligne par ligne.
-- Peut être relancé sans erreur.
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Serveur (clé de service) : accès complet, la RLS ne s'applique pas à ce rôle.
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Lecture publique (visiteurs non connectés) : bibliothèque d'ONG et pages de paiement.
grant select on organization_categories, organizations, organization_category_links,
  encashments, encashment_suggested_organizations, payment_links to anon;

-- Utilisateurs connectés : lecture filtrée par la RLS.
grant select on profiles, user_roles, organization_categories, organizations, organization_category_links,
  organization_members, professional_profiles, encashments, encashment_suggested_organizations,
  payment_links, transactions, payouts, disputes, audit_log to authenticated;
-- Écritures autorisées par la RLS (le reste passe par le serveur).
grant update on profiles, professional_profiles to authenticated;
grant insert, update, delete on encashments to authenticated;

grant execute on function has_role(app_role) to anon, authenticated;
