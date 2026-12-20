# Points juridiques à faire valider par un avocat

Brouillon du 20 déc. 2026. Les textes (CGU, confidentialité, mentions légales, charte des associations)
sont en ligne sur `/cgu`, `/confidentialite`, `/mentions-legales` et `/charte-ong`, marqués « brouillon ».
Ils sont rédigés dans `src/content/legal/`. Rien ne doit être ouvert au public, ni Stripe passé en mode réel,
avant la relecture d'un avocat (idéalement spécialisé en droit bancaire/paiement et en droit des associations).

Classement : 🔴 bloquant avant ouverture · 🟠 important · 🟢 à prévoir.

## 1. Réglementation des services de paiement 🔴
- Le client paie la plateforme (charges et virements séparés Stripe Connect), puis la plateforme reverse
  au professionnel et à l'association. Encaisser des fonds pour le compte de tiers est en principe une activité
  réservée (Code monétaire et financier, art. L.521-1 et suivants ; directive DSP2).
- Question : le schéma Stripe Connect (Stripe agréé, plateforme « marchand de référence ») suffit-il, ou faut-il
  une exemption (agent commercial, réseau limité), un statut d'agent de prestataire de paiement, ou changer de
  type de paiement Stripe (ex. « destination charges » ou « direct charges ») ? Avis ACPR éventuel.
- Point aggravant : la part d'une association pas encore inscrite chez Stripe attend sur le compte de la
  plateforme (détention temporaire de fonds de tiers). Délai maximal et sort des fonds non réclamés à fixer.
- Lutte contre le blanchiment (LCB-FT) : obligations propres à la plateforme en plus des contrôles de Stripe.

## 2. Qui est le donateur, et reçus fiscaux 🔴
- La **part association** prise sur le prix : don du professionnel (mécénat d'entreprise, réduction de 60 %
  pour une société, art. 238 bis CGI) ou du client ? Le client paie un prix, pas un don : à confirmer.
- Le **don complémentaire** du client : don d'un particulier (art. 200 CGI) si l'association est éligible.
  Comment l'association connaît-elle l'identité du donateur pour émettre le reçu (consentement RGPD) ?
- Formulations autorisées dans l'interface (« don », « reversé », « soutien ») et règles du « produit-partage »
  (communication loyale sur la part reversée, pratiques commerciales trompeuses).
- Appel public à la générosité : obligations de déclaration des associations au-delà du seuil légal ; la
  plateforme a-t-elle un rôle ou une obligation ?
- Critères de la charte : ancienneté minimale, cultes, organismes étrangers, contrôle de l'usage des fonds.

## 3. Contribution volontaire à la plateforme 🟠
- Qualification (prix d'un service, pourboire ?) et **TVA** (taux de 8,5 % en Guadeloupe, 20 % en métropole).
  À voir aussi avec un expert-comptable.
- Présentation conforme au droit de la consommation (jamais présélectionnée, clairement facultative) :
  vérifier l'écran de paiement.

## 4. Statut de plateforme en ligne et obligations fiscales 🟠
- Opérateur de plateforme (Code de la consommation, art. L.111-7) : information loyale sur le fonctionnement,
  le classement des associations et la relation avec les professionnels.
- **DAC7 / art. 1649 ter A CGI** : la plateforme pourrait devoir déclarer chaque année à l'administration
  fiscale les revenus des vendeurs (professionnels). Vérifier et prévoir la collecte des données.
- Mise en relation : informer les clients que la vente est conclue avec le professionnel (fait dans les CGU).

## 5. Droit de la consommation 🟠
- Ventes à distance par lien de paiement : droit de rétractation de 14 jours et information précontractuelle,
  à la charge du professionnel. La plateforme doit-elle afficher des informations sur la page de paiement ?
- **Médiateur de la consommation** obligatoire pour le service rendu aux consommateurs : à désigner.
- Validité des clauses de responsabilité et des modifications de CGU face aux consommateurs.
- Mécanisme d'acceptation des CGU (case à cocher à l'inscription, version acceptée enregistrée) : à coder.

## 6. Données personnelles (RGPD) 🟠
- Contrats de sous-traitance (DPA) avec Supabase, Vercel, Hostinger ; Stripe responsable distinct.
- Transferts hors UE (Vercel, États-Unis) : clauses types / cadre UE–États-Unis à vérifier.
- Registre des traitements, durées de conservation (journal d'audit), fil public anonymisé (délai, risque de
  réidentification sur un petit territoire comme la Guadeloupe).

## 7. Société et contrats 🟢
- Création de la société éditrice (forme, capital, siège) et mentions légales complètes.
- Assurance responsabilité civile professionnelle.
- Contrats avec Stripe (plateforme responsable des pertes en Connect Express : prévoir les recours contre les
  professionnels en cas d'impayé ou de contestation).
- Dépôt de la marque Natisse (INPI, EUIPO, puis États-Unis via le protocole de Madrid).

## 8. Développement international 🟢
- États-Unis : enregistrement des plateformes de collecte caritative dans plusieurs États et lois sur les
  « commercial co-venturers » (ventes dont une part va à une cause), statut 501(c)(3) des bénéficiaires.
- Adapter les textes par pays (langue, droit applicable, fiscalité des dons).
