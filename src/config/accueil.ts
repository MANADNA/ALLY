/**
 * Photos du diaporama de la page d'accueil (fichiers dans public/accueil/).
 * Format paysage conseillé (au moins 1600 px de large). Liste vide : fond bleu uni.
 */
export interface HomePhoto {
  src: string;
  /** Description pour les lecteurs d'écran. */
  alt: string;
  /** Petite phrase affichée sur la photo. */
  caption: string;
}

export const HOME_PHOTOS: HomePhoto[] = [
  { src: "/accueil/artiste.jpg", alt: "Une artiste assise au milieu de ses toiles", caption: "Chaque vente d’un artiste soutient une cause." },
  { src: "/accueil/manifestation.jpg", alt: "Une marche pour la nature, banderole « No nature no future »", caption: "Agriculture & Environnement : agir pour demain." },
  { src: "/accueil/galerie.jpg", alt: "Une exposition de grands portraits photographiques", caption: "L’art et le commerce au service des associations." },
  { src: "/accueil/ecole.jpg", alt: "Un enfant marche vers l’école entre des tentes", caption: "Éducation : chaque achat compte." },
  { src: "/accueil/non-violence.jpg", alt: "Sculpture d’un revolver au canon noué", caption: "Droits de l’Homme : soutenez la paix." },
];
