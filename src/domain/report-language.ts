/** User-facing vocabulary only. Never change equations, numbers or the scope of a check. */
export function professionalReportText(text: string): string {
  return text
    .replace(/\bdes skills fournis\b/gi, "des méthodes de calcul retenues")
    .replace(/\bdu skill\s+ec[127]-[a-z0-9-]+/gi, "de la méthode de calcul")
    .replace(/\b(le|ce) skill\b/gi, "la méthode")
    .replace(/\bdu skill\b/gi, "de la méthode")
    .replace(/\bde ce skill\b/gi, "de cette méthode")
    .replace(/\bskills?\b/gi, "méthode de calcul")
    .replace(/\bmoteur local\b/gi, "calcul")
    .replace(/\bmoteur d’interaction\b/gi, "calcul d’interaction")
    .replace(/\bmoteur\b/gi, "calcul")
    .replace(/\badaptateur\b/gi, "méthode intégrée")
    .replace(/\b(non )?implémenté(e?s?)\b/gi, "$1calculé$2")
    .replace(/\bimplémentation\b/gi, "méthode de calcul")
    .replace(/\bde ce module\b/gi, "de cette méthode")
    .replace(/\bpar ce module\b/gi, "par cette méthode");
}
