import { APP_DOMAIN, APP_NAME } from "@/config/app";
import { LEGAL_DRAFT_VERSION, type LegalDocument } from "./types";

export const cgu: LegalDocument = {
  slug: "cgu",
  title: "Conditions générales d'utilisation",
  shortTitle: "CGU",
  version: LEGAL_DRAFT_VERSION,
  intro: [
    `Les présentes conditions générales d'utilisation (les « CGU ») encadrent l'utilisation du service ${APP_NAME}, accessible notamment sur le site ${APP_DOMAIN}, édité par [RAISON SOCIALE] (voir les mentions légales).`,
    `En créant un compte ou en payant par l'intermédiaire de ${APP_NAME}, vous acceptez les présentes CGU.`,
  ],
  sections: [
    {
      title: "1. Objet du service",
      paragraphs: [
        `${APP_NAME} est une plateforme de paiement solidaire. Elle permet à des professionnels (artistes, artisans, commerçants, prestataires) d'encaisser leurs ventes tout en reversant automatiquement une part choisie de chaque vente à une association validée.`,
        `${APP_NAME} n'est ni le vendeur des produits et prestations, ni une association, ni un établissement bancaire. Elle fournit l'outil technique d'encaissement, de répartition et de suivi.`,
      ],
    },
    {
      title: "2. Définitions",
      items: [
        "Professionnel : personne physique ou morale qui vend un produit ou une prestation via un lien de paiement ou un QR code.",
        "Association (ou ONG) : organisme à but non lucratif validé selon la charte des associations.",
        "Client : toute personne qui paie un professionnel par l'intermédiaire du service.",
        "Part association : pourcentage du prix choisi par le professionnel, reversé à l'association.",
        "Don complémentaire : montant facultatif ajouté par le client au profit de l'association.",
        `Contribution volontaire : montant facultatif ajouté par le client pour soutenir le fonctionnement de ${APP_NAME}.`,
        "Prestataire de paiement : Stripe, qui traite les paiements et effectue les virements.",
      ],
    },
    {
      title: "3. Compte et accès",
      paragraphs: [
        "La création d'un compte est gratuite. Vous vous connectez par un lien reçu par email ou par un mot de passe. Vous êtes responsable de la confidentialité de vos accès et de l'exactitude des informations fournies.",
        "Payer un professionnel ne nécessite pas obligatoirement de compte.",
        "Les professionnels et les associations doivent en outre ouvrir un compte auprès de Stripe (compte « Express ») pour recevoir leurs fonds. Ils acceptent pour cela le contrat de compte connecté de Stripe, qui s'ajoute aux présentes CGU. La vérification d'identité est réalisée par Stripe.",
        "Vous devez être majeur et capable de contracter pour créer un compte professionnel ou associatif.",
      ],
    },
    {
      title: "4. Fonctionnement d'un paiement",
      paragraphs: [
        `Le client paie le prix affiché sur la page de paiement de Stripe. Au moment du paiement, ${APP_NAME} calcule et enregistre la répartition complète : part du professionnel, part de l'association, don complémentaire et contribution volontaire. Cette répartition est figée et ne change plus ensuite.`,
        `Les fonds sont encaissés par ${APP_NAME} via Stripe, puis virés par Stripe au professionnel et à l'association, chacun sur son propre compte. La date de mise à disposition dépend des délais de Stripe et des banques.`,
        `Si une association n'a pas encore terminé son inscription auprès de Stripe, sa part peut être conservée temporairement sur le compte de la plateforme jusqu'à la fin de son inscription. [Délai maximal et sort des fonds non réclamés à définir.]`,
      ],
    },
    {
      title: "5. Gratuité et contribution volontaire",
      paragraphs: [
        `${APP_NAME} ne prélève aucune commission sur les ventes des professionnels. Les frais du prestataire de paiement sont pris en charge par ${APP_NAME}.`,
        `Le service est financé par la contribution volontaire des clients. Elle est facultative, n'est jamais présélectionnée et peut être ramenée à 0 € en un clic. Elle rémunère le service ${APP_NAME} : ce n'est pas un don à une association et elle n'ouvre droit à aucune réduction d'impôt.`,
        "[Ces conditions tarifaires pourront évoluer. Toute évolution sera annoncée aux professionnels au moins 30 jours à l'avance.]",
      ],
    },
    {
      title: "6. La vente reste entre le professionnel et le client",
      paragraphs: [
        `Le contrat de vente est conclu directement entre le professionnel et le client. Le professionnel est seul responsable de ses produits et prestations, de leur conformité, de leur livraison, de ses factures, de sa TVA et du respect du droit de la consommation (information du client, droit de rétractation lorsqu'il s'applique, garanties légales).`,
        `${APP_NAME} n'intervient pas dans l'exécution de la vente.`,
      ],
    },
    {
      title: "7. Part association et dons",
      paragraphs: [
        "Le professionnel choisit librement, pour chaque encaissement, la ou les associations proposées (cinq au maximum) et la part reversée, de 0 à 100 %. Le client choisit l'association parmi celles proposées.",
        "Le professionnel s'engage à présenter cette part de façon exacte et loyale. Il ne doit pas annoncer un reversement supérieur à celui réellement paramétré.",
        `Les reçus fiscaux ne sont pas émis par ${APP_NAME}. Seule l'association, si elle y est habilitée, peut en délivrer, selon les règles fiscales applicables. L'affichage « habilitée aux reçus fiscaux » repose sur les justificatifs fournis par l'association.`,
      ],
    },
    {
      title: "8. Remboursements et litiges",
      paragraphs: [
        "Une demande de remboursement est d'abord adressée au professionnel. En cas de remboursement, l'association conserve la part déjà reversée : le professionnel rembourse seul l'intégralité du prix au client, y compris la part association.",
        `En cas de contestation de paiement (« chargeback »), ${APP_NAME} peut récupérer auprès du professionnel les sommes débitées par Stripe. [Modalités précises à définir.]`,
      ],
    },
    {
      title: "9. Obligations des utilisateurs",
      paragraphs: ["Il est interdit d'utiliser le service pour :"],
      items: [
        "vendre des produits ou services illicites, contrefaits, dangereux ou interdits par les conditions de Stripe ;",
        "blanchir de l'argent, financer une activité illicite ou contourner une sanction ;",
        "tromper les clients sur le prix, la cause soutenue ou la part reversée ;",
        "usurper l'identité d'une personne, d'un professionnel ou d'une association ;",
        "perturber le service ou tenter d'accéder aux données d'autrui.",
      ],
    },
    {
      title: "10. Suspension et résiliation",
      paragraphs: [
        "Vous pouvez fermer votre compte à tout moment en écrivant à [ADRESSE EMAIL DE CONTACT]. Les données de transactions sont toutefois conservées pendant les durées légales (voir la politique de confidentialité).",
        `${APP_NAME} peut suspendre ou fermer un compte en cas de manquement aux CGU, de fraude suspectée ou à la demande de Stripe ou d'une autorité, après information de l'utilisateur sauf urgence.`,
      ],
    },
    {
      title: "11. Responsabilité",
      paragraphs: [
        `${APP_NAME} met tout en œuvre pour assurer un service fiable et une répartition exacte au centime. Elle n'est pas responsable des produits vendus, de l'usage des fonds par les associations, ni des interruptions dues à Stripe, aux banques ou à l'hébergeur.`,
        "[Plafond et exclusions de responsabilité à rédiger avec l'avocat, sans pouvoir limiter les droits des consommateurs.]",
      ],
    },
    {
      title: "12. Propriété intellectuelle",
      paragraphs: [
        `La marque ${APP_NAME}, le logo, le site et ses contenus appartiennent à [RAISON SOCIALE]. Les professionnels et associations restent propriétaires de leurs textes et images ; ils autorisent ${APP_NAME} à les afficher sur le service pour son fonctionnement.`,
      ],
    },
    {
      title: "13. Données personnelles",
      paragraphs: ["Le traitement de vos données est décrit dans la politique de confidentialité."],
    },
    {
      title: "14. Modification des CGU",
      paragraphs: [
        "Les CGU peuvent évoluer. Les utilisateurs inscrits sont informés de toute modification importante avant son entrée en vigueur. La version applicable est celle en ligne au jour du paiement.",
      ],
    },
    {
      title: "15. Droit applicable et litiges",
      paragraphs: [
        "Les CGU sont soumises au droit français. En cas de litige, une solution amiable est recherchée en priorité en écrivant à [ADRESSE EMAIL DE CONTACT].",
        "Le client consommateur peut recourir gratuitement au médiateur de la consommation : [NOM ET COORDONNÉES DU MÉDIATEUR]. À défaut d'accord, les tribunaux compétents sont ceux prévus par la loi.",
      ],
    },
  ],
};
