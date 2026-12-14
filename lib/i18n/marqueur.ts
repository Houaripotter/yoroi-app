/**
 * Marqueur de phrase française à traduire : ne change rien à l'exécution (rend le texte tel quel).
 * Sert à montrer à l'outil des langues (scripts/i18n/langues.py) et au test languesCompletes que cette phrase,
 * écrite dans une constante, un tableau ou un objet, sera passée à traduire() plus loin pour l'affichage.
 *   const TITRE = aTraduire('Prendre du muscle');  puis, à l'affichage : traduire(TITRE)
 * Règle et exemples : scripts/i18n/LISEZMOI.md, rubrique « Phrases passées par des constantes ».
 */
export function aTraduire<T extends string>(fr: T): T {
  return fr;
}
