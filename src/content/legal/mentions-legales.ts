import { APP_DOMAIN, APP_NAME } from "@/config/app";
import { LEGAL_DRAFT_VERSION, type LegalDocument } from "./types";

export const mentionsLegales: LegalDocument = {
  slug: "mentions-legales",
  title: "Mentions légales",
  shortTitle: "Mentions légales",
  version: LEGAL_DRAFT_VERSION,
  intro: [
    "Informations prévues par la loi pour la confiance dans l'économie numérique (LCEN). Les adresses des prestataires sont à vérifier avant publication.",
  ],
  sections: [
    {
      title: "Éditeur du site",
      items: [
        `Service : ${APP_NAME} (${APP_DOMAIN})`,
        "Société : [RAISON SOCIALE], [FORME JURIDIQUE] au capital de [MONTANT] €",
        "Siège social : [ADRESSE COMPLÈTE]",
        "Immatriculation : RCS [VILLE] [NUMÉRO], SIREN [NUMÉRO]",
        "TVA intracommunautaire : [NUMÉRO]",
        "Directeur ou directrice de la publication : [NOM ET PRÉNOM]",
        "Contact : [ADRESSE EMAIL DE CONTACT], [TÉLÉPHONE]",
      ],
    },
    {
      title: "Hébergement",
      items: [
        "Site : Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis (vercel.com).",
        "Base de données : Supabase Inc. (supabase.com), serveurs situés dans l'Union européenne.",
        "Messagerie : Hostinger International Ltd., 61 Lordou Vironos Street, 6023 Larnaca, Chypre (hostinger.com).",
      ],
    },
    {
      title: "Paiements",
      paragraphs: [
        "Les paiements sont traités par Stripe Payments Europe, Limited, 1 Grand Canal Street Lower, Grand Canal Dock, Dublin, D02 H210, Irlande, établissement agréé par la Banque centrale d'Irlande.",
        `${APP_NAME} ne conserve aucune donnée de carte bancaire.`,
      ],
    },
    {
      title: "Propriété intellectuelle",
      paragraphs: [
        `La marque ${APP_NAME}, le logo et les contenus du site sont protégés. Toute reproduction sans autorisation est interdite. [Numéros de dépôt de marque INPI/EUIPO à ajouter.]`,
      ],
    },
    {
      title: "Données personnelles",
      paragraphs: ["Voir la politique de confidentialité."],
    },
  ],
};
