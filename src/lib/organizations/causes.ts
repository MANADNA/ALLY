/**
 * Causes des associations (reprises de la rubrique « Causes » d'All One Art).
 * La liste fait foi en base (table organization_categories) ; ici, seulement l'icône de chaque cause.
 */
export const CAUSE_ICONS: Record<string, string> = {
  "droits-humains": "⚖️",
  "justice-animale": "🐾",
  "agriculture-environnement": "🌱",
  sante: "🩺",
  education: "📚",
  "solidarite-internationale": "🌍",
  culture: "🎭",
};

/** Icône d'une cause, ou un cœur pour une cause inconnue. */
export function causeIcon(slug: string): string {
  return CAUSE_ICONS[slug] ?? "💙";
}
