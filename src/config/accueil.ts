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

export const HOME_PHOTOS: HomePhoto[] = [];
