# Règles du projet

- Langue de l'interface, des commentaires et des documents : français.
- Argent : centimes entiers uniquement, taux en points de base entiers. Jamais de float. Toute transaction stocke sa décomposition complète et ne se recalcule jamais.
- Le nom de l'application est provisoire : toujours `APP_NAME` (`src/config/app.ts`), jamais en dur.
- Stripe en mode test uniquement pendant le développement. Données d'exemple préfixées `[EXEMPLE]`.
- Chaque décision produit est ajoutée à `docs/DECISIONS.md`.
- Next.js 16 : lire `node_modules/next/dist/docs/` avant d'utiliser une API (voir AGENTS.md). `middleware` s'appelle désormais `proxy`.
- Vérifier avant d'envoyer : `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.
