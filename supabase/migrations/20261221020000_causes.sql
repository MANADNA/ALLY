-- =============================================================================
-- Causes : les rubriques des associations deviennent les 7 causes reprises
-- d'All One Art. Les lignes existantes sont renommées sur place (mêmes id),
-- « Jeunesse » est fusionnée dans « Éducation ». Peut être relancé sans erreur.
-- =============================================================================

-- Les identifiants ne bougent pas : on renomme sur place.
update organization_categories set slug = 'droits-humains', name = 'Droits de l''Homme', position = 1 where slug in ('protection-enfance', 'droits-humains');
update organization_categories set slug = 'justice-animale', name = 'Justice animale', position = 2 where slug in ('protection-animale', 'justice-animale');
update organization_categories set slug = 'agriculture-environnement', name = 'Agriculture & Environnement', position = 3 where slug in ('environnement', 'agriculture-environnement');
update organization_categories set name = 'Santé', position = 4 where slug = 'sante';
update organization_categories set name = 'Éducation', position = 5 where slug = 'education';
update organization_categories set slug = 'solidarite-internationale', name = 'Solidarité internationale', position = 6 where slug in ('mer-migrants', 'solidarite-internationale');
update organization_categories set slug = 'culture', name = 'Culture', position = 7 where slug in ('sport', 'culture');

-- Causes absentes (base neuve) : on les crée.
insert into organization_categories (slug, name, position) values
  ('droits-humains', 'Droits de l''Homme', 1),
  ('justice-animale', 'Justice animale', 2),
  ('agriculture-environnement', 'Agriculture & Environnement', 3),
  ('sante', 'Santé', 4),
  ('education', 'Éducation', 5),
  ('solidarite-internationale', 'Solidarité internationale', 6),
  ('culture', 'Culture', 7)
on conflict (slug) do nothing;

-- « Jeunesse » rejoint « Éducation », puis disparaît.
do $$
declare
  v_old smallint := (select id from organization_categories where slug = 'jeunesse');
  v_new smallint := (select id from organization_categories where slug = 'education');
begin
  if v_old is null then return; end if;
  -- Une association déjà classée « Éducation » garde ce lien ; si « Jeunesse » était sa cause
  -- principale, « Éducation » le devient.
  create temp table jeunesse_principale on commit drop as
    select organization_id from organization_category_links where category_id = v_old and is_primary;
  insert into organization_category_links (organization_id, category_id, is_primary)
    select organization_id, v_new, false from organization_category_links where category_id = v_old
    on conflict do nothing;
  delete from organization_category_links where category_id = v_old;
  update organization_category_links set is_primary = true
    where category_id = v_new and organization_id in (select organization_id from jeunesse_principale);
  update professional_profiles set default_category_id = v_new where default_category_id = v_old;
  delete from organization_categories where id = v_old;
end $$;
