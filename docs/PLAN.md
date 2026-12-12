# Plan de développement par étapes

Chaque étape se termine par un rapport (ce qui a été fait, comment tester, ce qui reste).
Les services à souscrire sont signalés par 💳.

| # | Étape | Contenu | Services nécessaires |
|---|-------|---------|----------------------|
| 0 | **Logique de répartition** ✅ | Calcul en centimes entiers, tests unitaires | Aucun |
| 1 | **Socle** 🔶 code prêt, à brancher sur Supabase | Projet Next.js/TypeScript, base PostgreSQL, modèle de données complet, authentification, rôles (pro, client, ONG, admin), journal d'audit | 💳 GitHub (gratuit), 💳 Supabase (gratuit au début), 💳 Vercel (gratuit au début) |
| 2 | **Bibliothèque d'ONG et validation** | Fiches ONG, rubriques, statut fiscal, états (demande → vérification → validée → suspendue → retirée), label, file de validation admin, données d'exemple marquées | — |
| 3 | **Encaissements et liens** | Produits/œuvres et encaissements libres, réglages de reversement, page publique, lien de paiement, QR code (affiche et carte) | — |
| 4 | **Paiement Stripe (mode test)** | Inscription Stripe Connect des pros et ONG, Checkout, choix de l'ONG, don libre, Apple/Google Pay | 💳 Compte Stripe (gratuit, mode test uniquement) |
| 5 | **Répartition branchée sur Stripe** | Webhook signé, transaction figée avec sa décomposition, virements idempotents, remboursements, tests d'intégration et de non-régression | — |
| 6 | **Reçus et transparence** | Reçu client par email, fil public anonymisé avec délai, masquage admin, totaux | 💳 Resend (gratuit jusqu'à 3 000 emails/mois), 💳 nom de domaine (~10–15 €/an) |
| 7 | **Tableau de bord professionnel** | Accueil, encaissements, transactions, reversements, réglages, export CSV, bouton à intégrer | — |
| 8 | **Tableau de bord ONG** | Accueil, dons, reversements, fiche publique, justificatifs, export, page de transparence | — |
| 9 | **Espace administrateur** | Validation, transactions, litiges et remboursements, reversements, journal d'audit | — |
| 10 | **Avant ouverture** | Textes juridiques (CGU, confidentialité, charte ONG), passage Stripe en réel, nom final | 💳 Stripe en mode réel, plans payants si le trafic l'exige |

Hors V1 (architecture prévue, non construit) : Tap to Pay / SumUp, plugin WooCommerce, campagnes d'urgence,
comptes employés et points de vente multiples, application native, reçus fiscaux automatiques.
