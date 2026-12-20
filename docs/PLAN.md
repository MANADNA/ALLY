# Plan de développement par étapes — Natisse

Chaque étape se termine par un rapport (ce qui a été fait, comment tester, ce qui reste).
Les services à souscrire sont signalés par 💳.

| # | Étape | Contenu | Services nécessaires |
|---|-------|---------|----------------------|
| 0 | **Logique de répartition** ✅ | Calcul en centimes entiers, tests unitaires | Aucun |
| 1 | **Socle** ✅ en ligne | Projet Next.js/TypeScript, base PostgreSQL, modèle de données complet, authentification, rôles (pro, client, ONG, admin), journal d'audit | 💳 GitHub (gratuit), 💳 Supabase (gratuit au début), 💳 Vercel (gratuit au début) |
| 2 | **Bibliothèque d'ONG et validation** ✅ en ligne (PR 6) | Fiches ONG, rubriques, statut fiscal, états (demande → vérification → validée → suspendue → retirée), label, file de validation admin, données d'exemple marquées | — |
| 3 | **Encaissements et liens** ✅ en ligne (PR 7 et 8) | Produits/œuvres et encaissements libres, réglages de reversement, page publique, lien de paiement, QR code (affiche et carte) | — |
| 4 | **Paiement Stripe (mode test)** ✅ en ligne (PR 9), premier paiement test réussi le 20 déc. 2026 | Inscription Stripe Connect des pros et ONG, Checkout, choix de l'ONG, don libre, Apple/Google Pay | 💳 Compte Stripe (gratuit, mode test uniquement) |
| 5 | **Répartition branchée sur Stripe** ✅ code prêt (20 déc. 2026), webhook à créer dans Stripe | Webhook signé, transaction figée avec sa décomposition, virements idempotents, remboursements, tests d'intégration et de non-régression | — |
| 6 | **Reçus et transparence** | Reçu client par email, fil public anonymisé avec délai, masquage admin, totaux | 💳 Resend (gratuit jusqu'à 3 000 emails/mois), nom de domaine natisse.com ✅ déjà acheté, à relier à Vercel |
| 7 | **Tableau de bord professionnel** (artistes et commerçants) ✅ | Menu : Accueil, Ventes, Liens de paiement, Mon engagement, Impact, Paramètres. Chiffres clés : ventes, reversés, CA total + courbe. Créer un lien de paiement en 10 secondes ; suivre ventes et contributions ; voir les reversements à l'ONG ; accès à sa page publique de transparence ; télécharger ses justificatifs ; export CSV, bouton à intégrer | — |
| 8 | **Tableau de bord ONG** ✅ (20 déc. 2026) | Menu : Accueil, Dons reçus, Projets, Impact, Preuves, Paramètres. Chiffres clés : reçus via la plateforme, contributeurs + graphique. Suivre les dons en temps réel ; détail par artiste, commerçant, campagne ; télécharger les preuves de reversement ; publier ses projets et résultats ; communiquer avec la communauté ; fiche publique, justificatifs, export | — |
| 8b | **Tableau de bord Particulier** (donateur, compte léger) ✅ (20 déc. 2026) | Menu : Accueil, Mes contributions, Mes artistes, Associations, Impact, Paramètres. Chiffres clés : achats solidaires, montant contribué, associations soutenues + photos des causes. Suivre ses achats et dons ; voir l'impact de ses contributions ; découvrir de nouvelles causes ; recevoir les actualités et résultats des projets ; obtenir ses reçus si éligibles | — |
| 9 | **Espace administrateur** | Validation, transactions, litiges et remboursements, reversements, journal d'audit | — |
| 10 | **Avant ouverture** | Textes juridiques (CGU, confidentialité, mentions légales, charte ONG : brouillons en ligne le 20 déc. 2026, relecture avocat à faire, voir `docs/JURIDIQUE-A-VALIDER.md`), passage Stripe en réel (nom final ✅ Natisse, décidé le 20 déc. 2026) | 💳 Stripe en mode réel, plans payants si le trafic l'exige |

Retiré : tableau de bord Entreprise (RSE), décision du 12 déc. 2026.

Hors V1 (architecture prévue, non construit) : Tap to Pay / SumUp, plugin WooCommerce, campagnes d'urgence,
comptes employés et points de vente multiples, application native, reçus fiscaux automatiques.
