-- Correctif étape 3 : sur Supabase, l'extension pgcrypto (gen_random_bytes) est installée dans le schéma
-- « extensions ». Le déclencheur qui crée le lien de paiement s'exécute avec search_path = public et ne
-- trouvait donc pas gen_random_bytes : la création d'un encaissement échouait.
-- On fixe le search_path de public_token pour qu'elle trouve la fonction dans les deux cas.
create or replace function public_token(p_bytes int default 9) returns text
language sql volatile set search_path = public, extensions as $$
  select translate(encode(gen_random_bytes(p_bytes), 'base64'), '+/=', '-_');
$$;
