import { APP_NAME } from "@/config/app";
import { LEGAL_DRAFT_VERSION, type LegalDocument } from "./types";

export const charteOng: LegalDocument = {
  slug: "charte-ong",
  title: "Charte des associations",
  shortTitle: "Charte des associations",
  version: LEGAL_DRAFT_VERSION,
  intro: [
    `Cette charte fixe les conditions pour qu'une association reçoive des fonds via ${APP_NAME}, et les engagements de transparence qu'elle prend envers les donateurs, les professionnels et la plateforme. Elle complète les CGU.`,
  ],
  sections: [
    {
      title: "1. Qui peut s'inscrire",
      items: [
        "Association déclarée (loi de 1901 ou droit local d'Alsace-Moselle), fondation, fonds de dotation ou organisme à but non lucratif équivalent [conditions pour les organismes étrangers à définir].",
        "Existence légale depuis au moins [12] mois et au moins un exercice clos [à confirmer].",
        "Objet non lucratif, gestion désintéressée, activité réelle et vérifiable.",
        "Compte bancaire au nom de l'organisme, et inscription réussie auprès de Stripe.",
        "Ne sont pas acceptés : partis et groupements politiques, organismes dont l'activité principale est l'exercice d'un culte [à confirmer], organismes faisant l'objet de poursuites ou de sanctions, toute cause contraire à la loi ou incitant à la haine ou à la discrimination.",
      ],
    },
    {
      title: "2. Pièces à fournir",
      items: [
        "Statuts à jour signés.",
        "Récépissé de déclaration en préfecture ou publication au Journal officiel ; numéro RNA et/ou SIREN.",
        "Liste des dirigeants et pièce d'identité de la personne qui gère le compte (vérifiée par Stripe).",
        "Dernier rapport d'activité et derniers comptes annuels approuvés.",
        "Pour afficher « habilitée aux reçus fiscaux » : justificatif d'éligibilité (rescrit fiscal, reconnaissance d'utilité publique ou analyse documentée de l'intérêt général).",
      ],
    },
    {
      title: "3. Validation",
      paragraphs: [
        `Chaque demande est étudiée manuellement par l'équipe ${APP_NAME}. Les étapes sont : demande reçue, en vérification, validée, et le cas échéant suspendue ou retirée. Chaque décision est enregistrée dans le journal d'audit.`,
        `Une fois validée, l'association reçoit le label ${APP_NAME} et apparaît dans la bibliothèque des associations, où les professionnels peuvent la choisir. ${APP_NAME} peut refuser une demande sans avoir à se justifier en détail, mais en indique le motif principal.`,
      ],
    },
    {
      title: "4. Engagements de transparence",
      paragraphs: ["L'association s'engage à :"],
      items: [
        "utiliser les fonds reçus conformément à son objet et à la cause présentée sur sa fiche ;",
        "tenir sa fiche à jour (description, projets, coordonnées) ;",
        "publier au moins [une fois par an] des nouvelles de ses projets et de leurs résultats ;",
        "transmettre chaque année ses comptes et son rapport d'activité ;",
        "signaler sans délai tout changement important : dirigeants, statuts, statut fiscal, procédure judiciaire ;",
        "répondre aux questions raisonnables des donateurs et des professionnels.",
      ],
    },
    {
      title: "5. Reversements et preuves",
      paragraphs: [
        `Chaque reversement est effectué par Stripe directement sur le compte de l'association. ${APP_NAME} met à sa disposition le détail de chaque montant reçu (date, professionnel, part, don complémentaire) et une preuve de reversement téléchargeable.`,
        `L'association vérifie les reversements reçus et signale toute anomalie dans un délai de [30] jours. En cas de remboursement d'une vente, l'association conserve la part déjà reçue.`,
      ],
    },
    {
      title: "6. Reçus fiscaux",
      paragraphs: [
        `Seule l'association peut émettre des reçus fiscaux, sous sa responsabilité, si elle y est habilitée. ${APP_NAME} n'en émet pas. L'association s'engage à ne délivrer de reçu que pour des sommes qui y ouvrent réellement droit [règles applicables à la part reversée par le professionnel et au don complémentaire du client : à préciser avec l'avocat].`,
      ],
    },
    {
      title: "7. Communication",
      paragraphs: [
        `L'association peut faire connaître sa présence sur ${APP_NAME} et utiliser le label tant qu'elle est validée. Elle ne présente pas ${APP_NAME} comme partenaire financier ou donateur, et ne laisse pas entendre que la contribution volontaire versée à ${APP_NAME} est un don.`,
      ],
    },
    {
      title: "8. Suspension et retrait",
      paragraphs: [
        `En cas de manquement à la charte, d'information inexacte, de doute sérieux sur l'usage des fonds ou à la demande de Stripe ou d'une autorité, ${APP_NAME} peut suspendre l'association (elle n'est plus proposée et les nouveaux paiements sont bloqués) ou la retirer. La suspension ou le retrait enlèvent le label. L'association est informée et peut présenter ses observations.`,
        "Les sommes déjà reversées restent acquises, sauf fraude.",
      ],
    },
  ],
};
