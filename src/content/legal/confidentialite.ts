import { APP_DOMAIN, APP_NAME } from "@/config/app";
import { LEGAL_DRAFT_VERSION, type LegalDocument } from "./types";

export const confidentialite: LegalDocument = {
  slug: "confidentialite",
  title: "Politique de confidentialité",
  shortTitle: "Confidentialité",
  version: LEGAL_DRAFT_VERSION,
  intro: [
    `Cette politique explique quelles données personnelles ${APP_NAME} collecte, pourquoi, combien de temps elle les garde et comment exercer vos droits, conformément au Règlement général sur la protection des données (RGPD) et à la loi Informatique et Libertés.`,
  ],
  sections: [
    {
      title: "1. Responsable du traitement",
      paragraphs: [
        "[RAISON SOCIALE], [ADRESSE DU SIÈGE], joignable à [ADRESSE EMAIL DE CONTACT].",
        `Contact pour les données personnelles : [ADRESSE EMAIL DÉDIÉE, ex. confidentialite@${APP_DOMAIN}].`,
      ],
    },
    {
      title: "2. Données collectées",
      items: [
        "Compte : adresse email, mot de passe (enregistré sous forme chiffrée, jamais lisible), rôles (client, professionnel, membre d'association, administrateur), dates de connexion.",
        "Professionnels : nom ou nom d'artiste, activité, informations de la page publique, produits et liens de paiement, réglages de reversement.",
        "Associations : nom, objet, rubrique, coordonnées, justificatifs fournis pour la validation, identité des personnes qui gèrent le compte.",
        "Paiements : montants, répartition, association choisie, date, identifiants techniques Stripe. Nous ne voyons ni ne stockons jamais votre numéro de carte, votre IBAN ni votre pièce d'identité : ils sont traités directement par Stripe.",
        "Journal d'audit : trace des actions sensibles (changement de réglages, validation d'une association) pour la sécurité et la preuve.",
        "Données techniques : journaux de connexion de l'hébergeur (adresse IP, navigateur), conservés pour la sécurité.",
      ],
    },
    {
      title: "3. Pourquoi et sur quelle base",
      items: [
        "Fournir le service (compte, paiement, répartition, virements, suivi) : exécution du contrat (CGU).",
        "Tenir la comptabilité et répondre aux obligations fiscales et de lutte contre la fraude : obligation légale.",
        "Sécuriser le service, prévenir la fraude, conserver la preuve des opérations : intérêt légitime.",
        "Afficher un fil public des contributions : anonymisé, avec un délai, sans nom ni montant permettant d'identifier un client : intérêt légitime.",
        "Envoyer des actualités des associations soutenues : uniquement avec votre accord, retirable à tout moment. [Fonction à venir.]",
      ],
    },
    {
      title: "4. Destinataires et sous-traitants",
      paragraphs: [
        "Vos données ne sont jamais vendues. Elles sont accessibles à l'équipe habilitée, et transmises uniquement aux prestataires nécessaires au service :",
      ],
      items: [
        "Supabase (base de données et authentification) : données hébergées dans l'Union européenne (région Europe de l'Ouest).",
        "Vercel (hébergement du site) : société américaine ; des données techniques peuvent transiter hors de l'Union européenne, encadrées par les clauses contractuelles types de la Commission européenne et/ou le cadre de protection des données UE–États-Unis.",
        "Stripe (paiements, vérification d'identité des professionnels et associations, virements) : Stripe agit en partie comme responsable de traitement distinct pour ses propres obligations (lutte contre le blanchiment, fraude). Voir la politique de confidentialité de Stripe.",
        "Hostinger (messagerie email de l'équipe et envoi des emails de connexion) : données hébergées dans l'Union européenne [à vérifier].",
        "Le professionnel payé reçoit les informations nécessaires à la vente ; l'association choisie reçoit le montant reçu, [et le nom du donateur uniquement si celui-ci le demande, par exemple pour un reçu fiscal].",
      ],
    },
    {
      title: "5. Durées de conservation",
      items: [
        "Compte : tant qu'il est actif, puis suppression ou anonymisation après 3 ans sans connexion.",
        "Pièces comptables et données de transaction : 10 ans (obligation comptable).",
        "Journal d'audit : [durée à fixer, proposée : 6 ans].",
        "Journaux techniques : 12 mois au plus.",
        "Données de vérification traitées par Stripe : selon la politique de Stripe.",
      ],
    },
    {
      title: "6. Cookies",
      paragraphs: [
        `${APP_NAME} n'utilise que des cookies strictement nécessaires : maintien de votre connexion et mémorisation, pendant une heure, de la page à laquelle vous revenir après connexion. Ils ne nécessitent pas votre consentement. Aucun cookie publicitaire ni de mesure d'audience n'est utilisé à ce jour. Stripe dépose ses propres cookies sur sa page de paiement, pour la sécurité et la lutte contre la fraude.`,
      ],
    },
    {
      title: "7. Vos droits",
      paragraphs: [
        "Vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation, de portabilité et d'opposition, ainsi que du droit de définir des directives sur le sort de vos données après votre décès. Certaines données ne peuvent pas être effacées tant qu'une obligation légale impose de les conserver.",
        "Pour exercer vos droits : [ADRESSE EMAIL DÉDIÉE]. Une réponse vous est apportée sous un mois.",
        "Vous pouvez aussi adresser une réclamation à la CNIL (www.cnil.fr).",
      ],
    },
    {
      title: "8. Sécurité",
      paragraphs: [
        "Connexions chiffrées (HTTPS), contrôle d'accès strict à chaque table de la base de données, opérations d'argent réservées au serveur, journal d'audit non modifiable, aucune donnée bancaire stockée chez nous.",
      ],
    },
    {
      title: "9. Modifications",
      paragraphs: ["Cette politique peut évoluer ; la date de version figure en haut de la page."],
    },
  ],
};
