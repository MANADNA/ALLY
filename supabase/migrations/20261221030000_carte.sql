-- =============================================================================
-- Carte des partenaires : coordonnées des associations et adresse facultative
-- de la boutique des professionnels. Un professionnel n'apparaît sur la carte
-- que s'il a lui-même saisi une adresse. Peut être relancé sans erreur.
-- =============================================================================

alter table organizations
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

alter table professional_profiles
  add column if not exists shop_address_line1 text,
  add column if not exists shop_postal_code text,
  add column if not exists shop_city text,
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

-- Coordonnées : toutes les deux ou aucune, dans les bornes terrestres.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'organizations_coords_ok') then
    alter table organizations add constraint organizations_coords_ok check (
      (latitude is null) = (longitude is null)
      and (latitude is null or (latitude between -90 and 90 and longitude between -180 and 180)));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'professional_profiles_coords_ok') then
    alter table professional_profiles add constraint professional_profiles_coords_ok check (
      (latitude is null) = (longitude is null)
      and (latitude is null or (latitude between -90 and 90 and longitude between -180 and 180)));
  end if;
end $$;
