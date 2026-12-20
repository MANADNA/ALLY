# Natisse

Couche de paiement solidaire : chaque vente est répartie entre le professionnel et une ONG choisie.
La plateforme ne prend pas de commission ; elle est financée par la contribution volontaire des clients.

Site : natisse.com (domaine pas encore relié à Vercel).

- Plan : `docs/PLAN.md` · Journal des décisions : `docs/DECISIONS.md`
- Calcul de la répartition : `src/lib/split/`
- Rôles et espaces protégés : `src/lib/auth/`, `src/proxy.ts`
- Base de données : `supabase/migrations/` (schéma), `supabase/seed.sql` (données d'exemple fictives)

## Démarrer en local

```bash
npm install
cp .env.example .env.local   # puis remplir les clés Supabase
npm run dev                  # http://localhost:3000
```

## Vérifications

```bash
npm test            # tests unitaires (répartition, rôles)
npm run typecheck   # TypeScript
npm run lint
npm run build
DATABASE_URL=postgres://...base-vide... npm run test:db   # garde-fous du schéma SQL
```

Aucun vrai paiement ni vraie clé Stripe en développement.
