-- =============================================================================
-- Inscription simplifiée : adresse de l'association (pré-remplie chez Stripe),
-- vidéo de présentation, photos, et espace de stockage des images (logo, photos).
-- Peut être relancé sans erreur.
-- =============================================================================

alter table organizations
  add column if not exists address_line1 text check (char_length(address_line1) <= 200),
  add column if not exists postal_code text check (postal_code ~ '^\d{5}$'),
  add column if not exists city text check (char_length(city) <= 100),
  add column if not exists video_url text check (char_length(video_url) <= 300),
  add column if not exists photo_urls text[] not null default '{}' check (cardinality(photo_urls) <= 6);

-- Images publiques (logo, couverture, photos). Lecture publique ; écriture par le serveur
-- uniquement (clé de service), après vérification du format et de la taille.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('medias', 'medias', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

notify pgrst, 'reload schema';
