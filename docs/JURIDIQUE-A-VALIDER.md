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

## 2 bis. Reçus fiscaux émis par la plateforme au nom des associations (codé le 21 déc. 2026) 🔴
Fonctionnement codé (désactivé tant qu'aucune association n'est validée par l'équipe) :
- L'association coche une case : elle certifie être habilitée (intérêt général, art. 200 CGI) et **mandate
  Natisse** pour émettre en son nom les reçus des dons libres. Elle indique sa qualité (cases du Cerfa 11580),
  son objet, le nom et la fonction du signataire, et peut joindre un justificatif (rescrit, décret, statuts).
  L'équipe vérifie puis active. L'association peut retirer son mandat à tout moment.
- Le donateur demande son reçu depuis son espace (nom, adresse, accord pour transmettre ces données à
  l'association). Le reçu reprend les mentions du Cerfa 11580 (numéro d'ordre continu par association et par
  année, montant en chiffres et en lettres, date du don, art. 200, déclaration de don manuel, numéraire, carte
  bancaire, nom et fonction du signataire). Il est figé et ne peut être qu'annulé avec motif.
- **Seul le don libre** du client figure sur le reçu. Le prix et la part reversée par le vendeur n'y figurent pas.
- L'association voit le registre des reçus émis à son nom (duplicatas).

Questions pour l'avocat :
- Validité du **mandat d'émission** donné par une simple case à cocher (faut-il une convention signée ?) et
  responsabilité de la plateforme en cas de reçu indu (amende de l'art. 1740 A CGI pour l'organisme).
- Signature : un reçu électronique avec le nom et la fonction imprimés du signataire suffit-il ?
- **Don désintéressé lors d'un achat** (question d'Arthur, modèle Microdon, arrondi en caisse) : d'après une
  recherche web du 21 déc. 2026, à faire confirmer : le don libre du client relève de l'art. 200 s'il est
  **facultatif**, sur une **ligne séparée** du prix, **sans TVA**, **reversé en entier** à l'association, avec un
  **donateur identifié** (nom et adresse) et une plateforme qui agit comme **mandataire** de l'association.
  Le paiement en même temps qu'un achat ne crée pas de contrepartie si le prix reste le même avec ou sans don.
  C'est ce que fait Natisse : le don libre est un montant distinct, facultatif, reversé à 100 %.
- **Reçu annuel récapitulatif** (un reçu par an et par donateur au lieu d'un par don) : admis selon la même
  recherche. Pas encore codé ; à prévoir si l'avocat le recommande.
- **RGPD** : la transmission des nom et adresse du donateur à l'association repose sur son consentement
  (case cochée au moment de la demande). Durée de conservation des reçus (6 ans ?) à fixer.
- Obligations de l'association : **déclaration annuelle** du montant des dons et du nombre de reçus émis
  (art. 222 bis CGI) ; un **rescrit fiscal** est conseillé avant d'activer les reçus.
- Dons faits en Guadeloupe et donateurs domiciliés hors de France : mêmes règles ?

Part reversée par le vendeur (**mécénat d'entreprise**, produit-partage) : **aucun reçu n'est généré** pour elle.
D'après la même recherche, à confirmer : le client n'a droit à rien (il achète un produit) ; le **vendeur** est le
donateur, au titre du mécénat (art. 238 bis CGI), avec un reçu au nom du vendeur si les contreparties restent
modestes (BOI-BIC-RICI-20-30-10-20) ; sinon c'est une charge de parrainage (art. 39-1-7° CGI). La même somme ne
peut pas être déduite deux fois. Questions : qui émet ce reçu (l'association, sur la base de l'attestation de
reversement ?), un reçu annuel par vendeur suffit-il, et que faire pour les artistes non assujettis à l'IS ?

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
