-- =============================================================================
-- Correctif RLS : certaines règles interrogeaient d'autres tables (membres d'ONG,
-- profils pro) que le visiteur non connecté n'a pas le droit de lire, ce qui
-- provoquait « permission denied » sur la bibliothèque publique.
-- Les vérifications passent désormais par des fonctions dédiées (security definer).
-- =============================================================================

create or replace function is_org_member(p_org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null
     and exists (select 1 from organization_members where organization_id = p_org and user_id = auth.uid());
$$;

create or replace function owns_professional(p_pro uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null
     and exists (select 1 from professional_profiles where id = p_pro and user_id = auth.uid());
$$;

grant execute on function is_org_member(uuid), owns_professional(uuid) to anon, authenticated, service_role;

drop policy if exists organizations_public on organizations;
create policy organizations_public on organizations for select
  using (status = 'validated' or has_role('admin') or is_org_member(id));

drop policy if exists encashments_public on encashments;
create policy encashments_public on encashments for select
  using (status = 'active' or has_role('admin') or owns_professional(professional_id));

drop policy if exists encashments_owner_write on encashments;
create policy encashments_owner_write on encashments for all
  using (owns_professional(professional_id)) with check (owns_professional(professional_id));

drop policy if exists transactions_parties on transactions;
create policy transactions_parties on transactions for select
  using (has_role('admin') or owns_professional(professional_id) or is_org_member(organization_id));

drop policy if exists payouts_parties on payouts;
create policy payouts_parties on payouts for select
  using (has_role('admin') or owns_professional(professional_id) or is_org_member(organization_id));
