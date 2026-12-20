/** Règles du mot de passe (logique pure, testée). Renvoie un message d'erreur en français, ou null. */
export const PASSWORD_MIN_LENGTH = 8;

export function passwordProblem(password: unknown, confirmation: unknown): string | null {
  if (typeof password !== "string" || password.length < PASSWORD_MIN_LENGTH) {
    return `Le mot de passe doit faire au moins ${PASSWORD_MIN_LENGTH} caractères.`;
  }
  if (password.length > 72) return "Le mot de passe doit faire au plus 72 caractères.";
  if (password !== confirmation) return "Les deux mots de passe ne sont pas identiques.";
  return null;
}
