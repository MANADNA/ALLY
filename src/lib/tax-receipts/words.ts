/**
 * Montant en toutes lettres, en français (mention obligatoire du reçu fiscal, Cerfa 11580).
 * Orthographe traditionnelle : « vingt et un », « quatre-vingts », « deux cents », « mille » invariable.
 * Logique pure, testée.
 */

const UNITS = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix",
  "onze", "douze", "treize", "quatorze", "quinze", "seize"];
const TENS: Record<number, string> = { 2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante" };

/** 0 à 99. */
function below100(n: number): string {
  if (n <= 16) return UNITS[n];
  if (n < 20) return `dix-${UNITS[n - 10]}`;
  const ten = Math.floor(n / 10);
  const unit = n % 10;
  if (ten === 7 || ten === 9) {
    const base = ten === 7 ? "soixante" : "quatre-vingt";
    const rest = 10 + unit;
    if (ten === 7 && unit === 1) return "soixante et onze";
    return `${base}-${below100(rest)}`;
  }
  if (ten === 8) return unit === 0 ? "quatre-vingts" : `quatre-vingt-${UNITS[unit]}`;
  if (unit === 0) return TENS[ten];
  if (unit === 1) return `${TENS[ten]} et un`;
  return `${TENS[ten]}-${UNITS[unit]}`;
}

/** 0 à 999. */
function below1000(n: number): string {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  if (hundreds === 0) return below100(rest);
  const head = hundreds === 1 ? "cent" : `${UNITS[hundreds]} cent${rest === 0 ? "s" : ""}`;
  return rest === 0 ? head : `${head} ${below100(rest)}`;
}

/** Entier positif ou nul en toutes lettres (jusqu'à 999 999 999 999). */
export function integerToFrenchWords(n: number): string {
  if (!Number.isSafeInteger(n) || n < 0 || n >= 1e12) throw new RangeError(`Nombre hors limites : ${n}`);
  if (n === 0) return "zéro";
  const billions = Math.floor(n / 1e9);
  const millions = Math.floor((n % 1e9) / 1e6);
  const thousands = Math.floor((n % 1e6) / 1000);
  const rest = n % 1000;
  const parts: string[] = [];
  if (billions) parts.push(`${below1000(billions)} milliard${billions > 1 ? "s" : ""}`);
  if (millions) parts.push(`${below1000(millions)} million${millions > 1 ? "s" : ""}`);
  if (thousands) {
    // « mille » est invariable, et « vingt » / « cent » perdent leur « s » devant lui.
    parts.push(thousands === 1 ? "mille" : `${below1000(thousands).replace(/(vingt|cent)s$/, "$1")} mille`);
  }
  if (rest) parts.push(below1000(rest));
  return parts.join(" ");
}

/** Centimes → « cent vingt-trois euros et cinquante centimes ». */
export function centsToFrenchWords(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents < 0) throw new RangeError(`Montant invalide : ${cents}`);
  const euros = Math.floor(cents / 100);
  const c = cents % 100;
  const parts: string[] = [];
  if (euros > 0 || c === 0) {
    // « un million d’euros », mais « un million deux cents euros ».
    const de = euros > 0 && euros % 1e6 === 0 ? "d’" : "";
    parts.push(`${integerToFrenchWords(euros)} ${de}euro${euros > 1 ? "s" : ""}`);
  }
  if (c > 0) parts.push(`${integerToFrenchWords(c)} centime${c > 1 ? "s" : ""}`);
  return parts.join(" et ");
}
