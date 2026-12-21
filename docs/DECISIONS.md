# Journal des décisions

Format : date — décision — statut. Les plus récentes en haut.

## 21 déc. 2026 — Tableaux de bord simplifiés
- Demande d'Arthur : une plateforme très simple, peu de clics, pas d'options en trop. Les menus passent de 6 entrées à 3 ou 4.
- **Association** : une seule page principale « Mes dons » avec le total reçu, les montants de la semaine et du mois, un histogramme **par semaine** (8 semaines, du lundi au dimanche, heure de Paris) ou **par mois** (6 mois), la liste des 10 derniers dons (bouton « Voir tous les dons ») et le téléchargement de tous les dons. Menu : Mes dons, Ma fiche, Paiements. Projets, résultats et preuves de reversement restent disponibles, repliés dans « Ma fiche » (« Plus d'options »). L'ancienne page « Dons reçus » renvoie vers « Mes dons ».
- **Pro** : 4 chiffres (chiffre d'affaires, 30 derniers jours, ventes, reversé aux associations) et 2 actions (créer un lien, partager mes liens), puis les dernières ventes. Menu : Accueil, Mes liens, Ventes, Paramètres. Mon engagement et Impact sont accessibles depuis Paramètres.
- **Particulier** : 3 chiffres (reversé grâce à lui, achats solidaires, associations soutenues), 2 actions (mes justificatifs, découvrir des associations), les 3 derniers achats et les causes soutenues. Menu : Accueil, Mes achats et justificatifs, Paramètres.
- Aucune page supprimée : les pages retirées du menu gardent leur adresse. Le design viendra plus tard.

## 20 déc. 2026 — Textes juridiques (brouillons)
- Premières versions en ligne : **CGU** (`/cgu`), **politique de confidentialité** (`/confidentialite`), **mentions légales** (`/mentions-legales`) et **charte des associations** (`/charte-ong`), avec liens dans un pied de page présent sur tout le site.
- Chaque page affiche un bandeau « Brouillon, sans valeur juridique » ; les éléments à compléter (raison sociale, médiateur, délais…) sont écrits [entre crochets] et surlignés.
- Les textes sont dans `src/content/legal/` ; nom et domaine viennent de `APP_NAME` et `APP_DOMAIN` (nouvelle constante, `src/config/app.ts`).
- Points à faire trancher par un avocat avant ouverture : `docs/JURIDIQUE-A-VALIDER.md` (statut de paiement, qui est le donateur et reçus fiscaux, TVA de la contribution, DAC7, médiateur, RGPD…).
- Choix rédactionnels repris des décisions existantes : vente conclue entre le pro et le client ; pas de commission ; contribution volontaire jamais appelée « don » ; l'ONG garde sa part en cas de remboursement ; reçus fiscaux émis par l'association seule.

## 20 déc. 2026 — Décidé
- **Nom définitif : Natisse** (écrit « Natisse », domaine principal **natisse.com** ; natisse.fr et natisse.online aussi réservés). Remplace le nom provisoire ALLY, abandonné à cause de la marque européenne Ally Financial et du .com déjà pris. Nom voulu universel, pour une ambition internationale (la Guadeloupe n'est que le marché test).
  - Le nom reste centralisé dans `APP_NAME` (`src/config/app.ts`), jamais en dur.
  - Inchangés pour l'instant (sans effet pour les utilisateurs) : nom du dépôt GitHub, projet Supabase, adresse Vercel `ally-lyart.vercel.app`. Le domaine natisse.com sera relié à Vercel dans une prochaine étape.
  - Dans les entrées plus anciennes ci-dessous, « ALLY » désigne Natisse.

## 12 déc. 2026 — Décidé
- **Trois tableaux de bord en V1, d'après les visuels d'Arthur** : Professionnel (artistes et commerçants), ONG, et **Particulier** (donateur, compte léger). Leurs menus, chiffres clés et fonctions sont listés dans `docs/PLAN.md` (étapes 7, 8 et 8b). Nouveautés par rapport à la spécification : pages « Projets » et « Impact » pour les ONG, actualités des projets pour les donateurs, tableau de bord Particulier complet.
- **Tableau de bord Entreprise (RSE) retiré.**
- **Frais de plateforme : réglables, à fixer plus tard** (les visuels montrent 10 %). Le réglage existe déjà (`commissionBpsByType`) ; valeur actuelle 0 % + contribution volontaire.
- **Identité visuelle** d'après les visuels : logo cœur, bleu vif sur fond blanc, texte bleu nuit, cartes arrondies, boutons de don rapide (+1/+2/+3 € en magasin, +5/+10/+20 € en ligne).
- **Pas de commission ALLY (0 %), pour les artistes comme pour les commerçants.** La plateforme est financée par une **contribution volontaire du client** au paiement, sur le modèle de HelloAsso. *Remplace* la commission de 3 %.
  - La contribution est facultative et clairement présentée comme telle. Jamais pré-remplie ou pré-cochée sans que ce soit visible et modifiable à 0 en un clic.
  - Ce n'est pas un don déductible : ALLY est une plateforme, pas une association. Ne pas l'appeler « don » à ALLY. C'est un revenu pour ALLY, à voir avec un comptable (TVA).
  - Conséquence : ALLY paie les frais Stripe. Une vente sans contribution coûte donc environ 1,5 % + 0,25 € à ALLY. À surveiller dès la bêta (taux de contribution moyen).
- **La part ONG est librement choisie par chaque professionnel** (artiste ou commerçant), de 0 à 100 %, pour chaque encaissement.
- **Stripe Connect : comptes Express pour les pros et les ONG, versement direct par Stripe à chacun.** ALLY ne détient jamais les fonds (pas de compte tampon).
- **Contribution du professionnel : prélevée sur sa part.** Le client paie le prix affiché.
- **Frais Stripe : à la charge d'ALLY.** Ils sont désormais couverts uniquement par les contributions volontaires.
- **Remboursement : l'ONG conserve sa part.** Le professionnel rembourse seul la part ONG au client (logique de remboursement à coder à l'étape 5).

## Décisions techniques (12 déc. 2026)
- Étape 2 : l'inscription et la validation des ONG passent par des fonctions SQL atomiques (`submit_organization_application`, `review_organization`) réservées au serveur. Chaque décision est revérifiée en base (transitions autorisées, rôle admin) et écrite dans le journal d'audit.
- Une ONG ne peut être marquée « habilitée aux reçus fiscaux » qu'avec une référence de justificatif. La suspension ou le retrait enlève le label. Le dépôt de fichiers justificatifs arrivera avec l'espace ONG (étape 8).
- À la validation, les membres de l'ONG reçoivent le rôle « membre d'ONG ».
- Étape 1 : Next.js 16 (TypeScript, Tailwind), Supabase (PostgreSQL + authentification), Vitest.
- Connexion sans mot de passe par lien envoyé par email (moins de risques qu'un mot de passe, limitation des envois gérée par Supabase).
- Rôles stockés en base (`user_roles`) : professionnel, client, membre d'ONG, administrateur. L'administrateur accède à tous les espaces.
- Rôles lus côté serveur avec la clé de service, pour l'identifiant vérifié de l'utilisateur ; droits SQL accordés explicitement aux rôles Supabase (migration `20261212010000_grants.sql`).
- Sécurité : RLS activée sur toutes les tables ; les écritures d'argent (transactions, versements, audit) passent uniquement par le serveur.
- Garde-fous dans la base : une transaction déséquilibrée d'un centime est refusée, ses montants ne peuvent plus être modifiés, un même bénéficiaire ne peut être versé deux fois, le journal d'audit est en ajout seulement.
- Montants stockés en **centimes entiers**, pourcentages en **points de base** entiers (3000 = 30 %). Aucun float.
- Arrondi au demi supérieur sur la commission et la part ONG ; le professionnel reçoit le reste, la somme tombe juste au centime.
- La décomposition complète est calculée une fois et stockée dans la transaction, avec copie des taux appliqués.
- Nom de l'application dans `src/config/app.ts` (`APP_NAME`), modifiable par variable d'environnement.
- Les points ouverts sont des **réglages** (`src/lib/split/config.ts`), pas du code en dur : chaque option est déjà testée.

## Étape 3 — encaissements et liens (12 déc. 2026)
- Chaque encaissement reçoit automatiquement un lien de paiement public (identifiant court aléatoire, impossible à deviner).
- Produit ou œuvre : prix fixe, un QR code imprimable (affiche A5 ou carte 85×55 mm).
- Encaissement libre en magasin : le **commerçant** saisit le montant, un QR code temporaire s'affiche sur son écran (valable 30 minutes). Le client ne choisit jamais le prix.
- Le client peut choisir l'ONG parmi celles proposées par le vendeur (5 au maximum), ajouter un don rapide (+1/+2/+3 € en magasin, +5/+10/+20 € en ligne) et soutenir la plateforme en option, jamais présélectionné.
- La page de paiement n'affiche qu'un aperçu : au paiement (étape 4), le serveur recalcule tout à partir de la base.
- Chaque changement de part ONG ou de contribution d'un encaissement est inscrit au journal d'audit.
- Correctif : sur Supabase, pgcrypto est dans le schéma « extensions ». Les fonctions SQL qui en ont besoin fixent `search_path = public, extensions` ; les tests de schéma reproduisent cette configuration.
- Le nom de marque reste une constante (`APP_NAME`) : il changera sans toucher au code (choix en cours : Soutyen, Lyann Pay, Kenbe Pay…).

## Étape 4 — paiement Stripe en mode test (12 déc. 2026)
- Pros et ONG ouvrent un compte Stripe **Express** : ils reçoivent des virements de la plateforme. Inscription hébergée par Stripe, la plateforme ne voit jamais l'IBAN ni la pièce d'identité. (L'accord « recipient » prévu au départ est refusé par Stripe en France : voir « Comptes Stripe des pros et des ONG ».)
- Le client paie sur la page **Stripe Checkout** (carte, Apple Pay, Google Pay selon les moyens activés dans Stripe).
- Le navigateur n'envoie que les choix du client (ONG, don, contribution facultative). Le serveur relit l'encaissement, recalcule la répartition et la **fige** dans `checkout_sessions` avant d'ouvrir la page Stripe. Don libre plafonné à 10 000 €, contribution à 100 €.
- Un vendeur dont l'inscription Stripe n'est pas terminée ne peut pas encaisser (bouton Payer désactivé).
- La transaction définitive (avec les frais Stripe réels) et les virements au pro et à l'ONG partiront du **webhook signé**, à l'étape 5. Chaque paiement porte un `transfer_group` pour les relier.
- Garde-fou : une clé Stripe réelle (`sk_live_`) est refusée tant que `STRIPE_ALLOW_LIVE` n'est pas à « oui ». `/api/sante` indique le type de clé, jamais sa valeur.
- Point tranché à l'étape 5 (voir plus haut) : si l'ONG n'a pas encore terminé son inscription Stripe, sa part attend sur le compte de la plateforme jusqu'à son inscription.

## Étape 5 — répartition branchée sur Stripe (20 déc. 2026)
- **Webhook signé** `/api/stripe/webhook` : seuls les événements signés par Stripe (`STRIPE_WEBHOOK_SECRET`) sont acceptés ; un événement réel est ignoré tant que `STRIPE_ALLOW_LIVE` n'est pas à « oui ». Chaque événement n'est traité qu'une fois (table `stripe_events`) ; en cas d'erreur, la réponse 500 fait réessayer Stripe.
- **Transaction définitive** créée au paiement confirmé (`checkout.session.completed` payé, ou `async_payment_succeeded`) : on reprend exactement la répartition figée dans `checkout_sessions` et on y ajoute les **frais Stripe réels**. Les réglages appliqués (commission, mode de contribution, payeur des frais) sont désormais figés avec chaque tentative de paiement. Un montant payé ou une devise différents de ce que le client a accepté bloquent l'enregistrement.
- Frais Stripe à la charge de la plateforme (décision du 12 déc.) : le pro et l'ONG reçoivent exactement les montants affichés au client ; la part de la plateforme (contribution − frais) peut être négative.
- **Virements** (charges et virements séparés) : un virement au pro et un à l'ONG, liés au paiement (`source_transaction`, groupe `paiement_<id>`). Chaque virement est réservé en base avant l'envoi, porte une clé d'idempotence Stripe, et en cas de coupure on vérifie chez Stripe qu'il n'est pas déjà parti : **aucun double virement possible**.
- **Tranché : ONG pas encore inscrite chez Stripe** → le pro est payé tout de suite, la part de l'ONG reste sur le compte de la plateforme (virement « en attente », visible sur la page Paiements de l'ONG) et part automatiquement dès que son inscription est terminée (visite de sa page Paiements, événement `account.updated`, ou relance quotidienne à 6 h, heure de Paris en hiver). Exception temporaire et tracée au « pas de compte tampon ».
- **Remboursements** (`charge.refunded`) selon la décision du 12 déc. : l'ONG garde toujours sa part ; la plateforme rend la contribution volontaire ; tout le reste est à la charge du pro : repris sur son virement (annulation partielle Stripe), ou retenu si son virement n'est pas encore parti. Ce qui ne peut pas être repris (la part ONG déjà versée, ou un solde du pro insuffisant) est noté comme **dû par le pro**, remboursement marqué « à vérifier » pour l'espace administrateur (étape 9). Les frais Stripe ne sont pas rendus par Stripe et restent à la charge de la plateforme.
  - **Confirmé par Arthur (20 déc. 2026)** : le pro rembourse aussi le **don libre** du client. L'ONG garde toujours sa part et le don libre ; le pro s'engage à couvrir ces montants pour le client.
- **Litiges** (`charge.dispute.created`) : la transaction passe « contestée » et un litige est ouvert pour l'administrateur.
- Relance quotidienne des virements en attente ou en échec : `/api/stripe/relancer-virements` (Vercel Cron), fermée tant que `CRON_SECRET` n'est pas défini.

## Connexion par lien email (20 déc. 2026)
- Les emails de connexion Supabase utilisent un lien `https://natisse.com/auth/callback?token_hash=…&type=email` (modèles « Magic Link » et « Confirm signup » modifiés dans Supabase). Ce lien fonctionne dans n'importe quel navigateur, même ouvert depuis l'application mail ou un autre appareil ; l'ancien lien par défaut ne marchait que dans le navigateur qui l'avait demandé.
- Après connexion : retour à la page demandée (gardée 1 h dans un cookie), sinon **Mon compte**, qui affiche l'email connecté, ses rôles et des boutons vers ses espaces.
- Un lien expiré ou déjà utilisé renvoie vers la connexion avec une explication, au lieu de l'accueil.
- Le service d'email intégré de Supabase n'envoie que quelques emails par heure et interdit de modifier les modèles. On ajoute donc la **connexion par mot de passe** (facultative) : après une première connexion par lien, chacun peut créer son mot de passe dans Mon compte (8 à 72 caractères) et se connecter ensuite sans email. Le lien par email reste disponible.
- Chaque champ mot de passe a un bouton « Afficher / Masquer » pour éviter les fautes de frappe.
- Pour lever la limite d'envoi, brancher un service d'email (SMTP) dans Supabase : la boîte Hostinger de Natisse en attendant Resend (étape 6).

## Comptes Stripe des pros et des ONG (20 déc. 2026)
- Stripe refuse l'accord de service « recipient » quand la plateforme et le compte sont tous deux en France. Les comptes Express sont donc créés avec l'**accord de service complet**, en demandant les capacités `card_payments` et `transfers`. Le fonctionnement ne change pas : le client paie la plateforme, qui reverse au pro et à l'ONG (charges et virements séparés).

## Tableau de bord professionnel, étape 7 (20 déc. 2026)
- Menu repris des visuels : Accueil, Ventes, Liens de paiement, Mon engagement, Impact, Paramètres. Le compte Stripe (Paiements) est rangé dans Paramètres.
- Chiffres clés : reversé aux associations (mis en avant), chiffre d'affaires (somme des prix de vente), nombre de ventes et revenu net, liens actifs ; courbe du chiffre d'affaires sur 30 jours (jours à l'heure de Paris).
- Une vente vient de la transaction définitive (étape 5) ; tant qu'elle n'existe pas, la session de paiement terminée s'affiche « En confirmation ». Les montants sont relus tels qu'ils ont été figés, jamais recalculés. Ventes remboursées ou échouées : listées mais hors des totaux.
- Export CSV au format des tableurs français (« ; », montants « 12,50 », accents lisibles dans Excel), par période.
- Justificatif de vente imprimable / PDF depuis le détail d'une vente (ce n'est pas un reçu fiscal).
- Bouton à intégrer : simple lien stylé (bleu ou blanc), sans script, compatible avec Wix, WordPress, Shopify, etc.
- « Mon engagement par défaut » (association, part, contribution, cause) pré-remplit les nouveaux liens ; les liens existants ne changent pas.
## Étapes 8 et 8b — espaces association et particulier (20 déc. 2026)
- **Espace association** (`/ong`) : Accueil (reçus via la plateforme, contributeurs, mois en cours, artistes et commerçants engagés, histogramme sur 6 mois), Dons reçus (détail par artiste/commerçant et par campagne, export CSV), Projets (projets avec objectif facultatif, actualités et messages à la communauté), Impact (résultats avec chiffre concret, ex. « 1 200 repas servis »), Preuves (une preuve imprimable par virement Stripe), Paramètres (fiche publique, paiements, export).
- L'association modifie seule sa présentation, son site, son logo, sa photo de couverture et son email de contact. Le nom, les numéros officiels et l'habilitation aux reçus fiscaux restent vérifiés par l'équipe. Chaque modification et publication est inscrite au journal d'audit.
- Une publication n'est jamais supprimée : « Retirer » la masque (traçabilité, modération).
- La fiche publique `/associations/…` devient la **page de transparence** : totaux reçus, contributeurs, vendeurs engagés, date du dernier don, chiffres d'impact, projets et actualités. Uniquement des totaux, jamais de donnée personnelle de donateur.
- L'export CSV est au format Excel français (point-virgule, virgule décimale) et ne contient aucune donnée personnelle des donateurs (la vue filtrée par consentement viendra avec les reçus, étape 6).
- **Espace particulier** (`/mon-espace`, tout compte connecté) : Accueil (achats solidaires, montant contribué, associations soutenues avec photos, nouvelles des associations, découvrir de nouvelles causes), Mes contributions (historique, justificatif imprimable par paiement), Mes artistes, Associations, Impact, Paramètres.
- Un paiement apparaît dans l'espace d'un particulier s'il a été fait **connecté à son compte** ou avec **l'adresse email de son compte** (saisie pour le reçu). Le paiement sans compte reste possible.
- **Reçus fiscaux** (provisoire, en attendant le cadre juridique) : seul le **don libre** du client à une association **habilitée** peut ouvrir droit à un reçu fiscal ; la part prise sur le prix par le vendeur n'est pas un don du client. Le justificatif de Natisse n'est pas un reçu fiscal : il indique de le demander à l'association.
- Tant que la transaction définitive (étape 5, webhook) n'existe pas, les tableaux de bord comptent les paiements confirmés ; une même vente n'est jamais comptée deux fois.

## 21 déc. 2026 : inscription simplifiée par rôle
- Une seule porte d'entrée : « Créer mon compte » → email (lien de connexion, sans mot de passe) → page **Bienvenue** avec un choix unique : « Je suis un pro », « Je représente une association », « Je suis un particulier ». Le choix est gardé dans le compte ; à chaque connexion, la page Bienvenue renvoie à l'étape à terminer ou à l'espace.
- **Pro** en 3 étapes : profil (type + nom affiché ; raison sociale et SIRET retirés, Stripe les demande) → paiements Stripe → premier lien.
- **Association** en 3 étapes : demande courte (nom, SIREN ou RNA dans une seule case, adresse, rubrique unique, email, logo, présentation ; vidéo YouTube/Vimeo, photos et site en facultatif) → vérification par l'équipe → activation des dons chez Stripe.
- Pas de simple RIB : le KYC Stripe reste obligatoire et la plateforme ne détient jamais les fonds. Le compte Stripe de l'association est **pré-rempli** (nom, adresse, SIREN, type association, activité, site = sa fiche publique, MCC 8398) : il ne reste que le RIB, la pièce d'identité du représentant et l'acceptation des conditions. Si Stripe refuse une donnée pré-remplie, le compte est créé sans, et Stripe pose la question.
- Après validation par l'administrateur, l'association reçoit un e-mail avec **un seul bouton** « Activer les dons » (connexion directe). Envoi par Resend dès que `RESEND_API_KEY` et `EMAIL_FROM` sont configurés ; d'ici là, l'administrateur l'envoie en un clic depuis sa messagerie (bouton préparé).
- Les dons reçus avant l'activation restent en attente et partent automatiquement dès l'activation (page d'activation, page Paiements et relance quotidienne).
- Logo, couverture et photos sont **envoyés** (plus d'adresse d'image à coller), réduits dans le navigateur, stockés dans l'espace public `medias` de Supabase. 6 photos au maximum.

## 21 déc. 2026 : QR code, attestation de reversement et reçus fiscaux (à faire valider par un avocat)
- Espace association : nouveau menu **Documents** (QR code, attestation, reçus fiscaux) et bouton « Télécharger mon QR code » sur l'accueil.
- **QR code** : il ouvre la fiche publique de l'association (il n'existe pas de page de don direct). Affiche A5 à imprimer ou enregistrer en PDF, image PNG haute définition, affiche SVG pour un imprimeur. Disponible après validation.
- **Attestation de reversement** (PDF) : total reçu sur une période (cette année, mois dernier, année dernière ou dates libres), part des vendeurs et dons libres des clients, détail par artiste ou commerçant. Donateurs anonymes. Ce n'est pas un reçu fiscal.
- **Reçus fiscaux automatiques** : seulement pour le **don libre** du client à une association habilitée. Le reçu est émis **au nom de l'association** ; Natisse agit comme mandataire. Activation : une case à cocher (habilitation art. 200 CGI + mandat), qualité, objet, signataire, justificatif facultatif ; puis **validation par l'équipe**. Le donateur demande son reçu depuis son espace (nom et adresse demandés seulement à ce moment, avec son accord pour les transmettre à l'association) et le télécharge en PDF. Pas d'envoi par e-mail tant que Resend n'est pas configuré.
- Le reçu reprend les mentions du Cerfa 11580, porte un numéro continu par association et par année, et ne se modifie jamais (annulation motivée seulement).
- Paiements remboursés en totalité ou contestés : pas de reçu.
- La part reversée par le vendeur (**mécénat d'entreprise**) ne génère aucun reçu ici. Point signalé dans `docs/JURIDIQUE-A-VALIDER.md` (section 2 bis), avec l'analyse du modèle Microdon (don facultatif, ligne séparée, sans TVA, reversé en entier, donateur identifié, mandat).
- **Statut : provisoire, à faire valider par un avocat** avant toute ouverture au public.

## Causes des associations (21 déc. 2026)
- Les anciennes « rubriques » deviennent des **causes**, reprises du site All One Art d'Arthur : Droits de l'Homme, Justice animale, Agriculture & Environnement, Santé, Éducation, Solidarité internationale, Culture.
- Une association choisit sa cause à l'inscription ; la page Associations se filtre par cause (`/associations?cause=…`, l'ancien `?rubrique=` marche encore). Une icône par cause.
- Reclassement des anciennes rubriques : Protection de l'enfance → Droits de l'Homme ; Protection animale → Justice animale ; Environnement → Agriculture & Environnement ; Mer et migrants → Solidarité internationale ; Jeunesse → Éducation ; Sport → Culture.

## Page d'accueil inspirée d'All One Art (21 déc. 2026)
- Reprise des idées principales du premier site d'Arthur, adaptées à Natisse : diaporama de grandes photos (photos d'Arthur, liste dans `src/config/accueil.ts`), phrase « Acheter, partager, soutenir. », causes cliquables, bandeau défilant des associations vérifiées, « Comment ça marche » en 3 étapes par profil (commerçant, association, client), derniers paiements réels anonymes, FAQ courte.
- Pas repris (modèle différent) : enchères, chat, livraison, classement des artistes, sponsors. Compteurs d'impact : seulement quand il y aura de vrais chiffres.
- À venir : carte des associations et des commerces partenaires en deux couleurs.

## Carte des partenaires (21 déc. 2026)
- **Masquée pour l'instant** (21 déc. 2026, pas assez esthétique ; `SHOW_HOME_MAP` dans `src/config/accueil-sections.ts`). Code, géocodage et colonnes conservés.
- Sur l'accueil, une carte « Près de chez vous » : **associations en bleu**, **commerces et artistes en orange**. Centrée sur la Guadeloupe quand elle est vide, sinon sur les points.
- Associations : position calculée depuis l'adresse donnée à l'inscription (service public gratuit de l'IGN, sans clé). Les associations déjà inscrites sont rattrapées automatiquement.
- Commerçants et artistes : **seulement s'ils le souhaitent**, en saisissant l'adresse de leur boutique dans Paramètres (champ facultatif). Rien n'est ajouté à l'inscription, pour garder peu de clics.
- Fond de carte : OpenStreetMap avec Leaflet, gratuit (Mapbox, utilisé par le premier site, est payant). Si le trafic devient important, il faudra passer à un fournisseur de fonds de carte (règles d'usage d'OpenStreetMap).

## Logo provisoire (21 déc. 2026)
- Logo d'Arthur (deux mains, bleu marine) en attendant le logo définitif : en-tête, icône d'onglet, affiches et QR codes. Le nom à côté reste tiré de `APP_NAME`. Fichiers : `public/logo-main.png`, `src/app/icon.png`, `src/lib/brand/logo-data.ts`.

## Nouveau style « Lagon » (21 déc. 2026)
- Choisi par Arthur parmi trois palettes (Lagon, Feuillage, Terre) : **fond crème, encre presque noire, bleu Natisse pour agir, vert citron pour mettre en avant**.
- Inspiration : le caractère rétro-minimaliste de journey-digital.com (étiquettes façon machine à écrire, grands chiffres condensés, un mot en italique, grain de papier) mêlé à la lisibilité de zapier.com (grands titres clairs, une seule couleur d'action, boutons évidents).
- Polices : Plus Jakarta Sans (texte et titres), Instrument Serif italique (un ou deux mots par page), IBM Plex Mono (étiquettes), Vina Sans (grands chiffres uniquement, jamais de phrases).
- **Lisibilité d'abord** (demande d'Arthur) : petits textes agrandis partout (14 px minimum, 16 px pour le texte courant) et gris plus foncés.
- Boutons en pilule ; la flèche glisse au survol ; liens discrets entre parenthèses qui s'écartent ; barre animée qui montre le partage commerçant / association au paiement ; écran « merci » vert citron avec un cœur qui bat. Toutes les animations s'arrêtent si l'appareil demande moins d'animations.

## Nouveau style « Commerce de quartier » (21 déc. 2026)

- [Décidé] Arthur n'était pas convaincu par « Lagon ». Nouvelle consigne : faire penser à une institution sérieuse qui gère des paiements et des dons (inspiration microdon.org et SumUp), avec une touche d'humanité et d'imperfection. Sur deux maquettes, il a choisi la B « Commerce de quartier », puis validé sa version « B expliqué », qui reprend ses visuels.
- Style : fond blanc cassé et beige, encre presque noire, boutons noirs aux coins doux (bleu Natisse au survol), titres Inter Tight très gras, texte Inter, quelques notes manuscrites bleues (Caveat). Le grain de papier, les étiquettes « machine à écrire » et les grands chiffres condensés de « Lagon » sont retirés.
- Accueil : le principe en une phrase, trois étapes (créer le lien, le partager, le client paie), deux exemples concrets à cliquer (artiste en ligne, coiffeuse en magasin avec QR code), un espace par profil, les tarifs. Les montants des exemples sont calculés par la vraie logique de répartition.
- Volontairement absent, parce que nous ne le ferons pas pour l'instant : espace Entreprise (RSE), frais de plateforme de 10 %, application mobile.
- [Ouvert] Tap to Pay : Arthur aimerait le garder un jour. Il demande une application mobile Natisse (Stripe Terminal) : l'appli Stripe seule verserait tout au commerçant, sans la part de l'association. En attendant, le QR code fait le même travail en magasin.
- Le tarif des commerçants n'est pas affiché tant qu'il n'est pas décidé (« Sans abonnement », tarif affiché avant l'inscription).

## Points encore ouverts
- Encore ouverts, sans urgence : Tap to Pay (SumUp ou Stripe), cadre juridique des reçus fiscaux et reversements.

## Historique repris de la spécification
- 20 nov. : V1 limitée aux artistes ; commission 3 % ; prototype sans vrai paiement. *Remplacé* par les décisions ci-dessous.
- 12 nov. : nom provisoire ALLY ; catalogue par rubriques ; critère « reçu fiscal » pour les ONG ; présentation en quatre volets.
- Décidé dans la spécification : V1 couvre artistes, commerçants, clients, ONG et administrateur ; choix de l'ONG par le client dans la même transaction ; don libre supplémentaire ; publication anonymisée ; label ALLY après validation manuelle ; commission artistes 3 % en bêta.
- Nom final : à choisir (Cairn, Mano, Soli, Alia ; vérifications INPI, EUIPO, domaine, Instagram).
