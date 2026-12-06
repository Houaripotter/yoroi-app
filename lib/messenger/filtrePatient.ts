/**
 * lib/messenger/filtrePatient.ts : le filtre avant envoi (13 novembre 2026)
 *
 * La messagerie n'est pas un endroit pour parler des patients. Avant chaque
 * envoi, on cherche ce qui ressemble à une information qui identifie un
 * patient : une civilité suivie d'un nom, « né le », une date complète, un
 * box, une chambre ou un lit suivis d'un nom. Si on trouve, l'app propose
 * Modifier ou Envoyer quand même. Le serveur refait le même contrôle
 * (supabase/migrations, ressemble_patient) et marque le message.
 *
 * Aucun filtre ne peut tout attraper : c'est une aide, pas une garantie.
 * Sans dépendance, pour être testé seul (scripts/messenger/test-filtre.mjs).
 */

export type AlertePatient = { motif: 'civilite' | 'naissance' | 'date' | 'chambre'; extrait: string };

/** Lettres latines, accents compris (sans \\p{L}, pour tous les moteurs JavaScript) */
const L = 'A-Za-zÀ-ÖØ-öø-ÿ';
const LU = 'A-ZÀ-ÖØ-Þ';

const REGLES: { motif: AlertePatient['motif']; re: RegExp }[] = [
  // Mme Dupont, M. Martin, Monsieur Leroy (le nom commence par une majuscule)
  { motif: 'civilite', re: new RegExp(`(?:^|[^${L}])((?:Mme|Mlle|Mr|M\\.|Madame|Monsieur|Mademoiselle)\\s+[${LU}][${L}'-]+)`) },
  // né le 12/03, née le 3.4.1950, naissance 12-03
  { motif: 'naissance', re: /((?:n[ée]e?|naissance)\s+(?:le\s+)?\d{1,2}[/.-]\d{1,2})/i },
  // une date complète : 12/03/1950, 3.4.50
  { motif: 'date', re: /(?:^|[^\d])(\d{1,2}[/.-]\d{1,2}[/.-](?:19|20)?\d{2})(?!\d)/ },
  // box 4 Dupont, chambre 12 : Martin, lit 3B Leroy
  { motif: 'chambre', re: new RegExp(`((?:[Bb]ox|BOX|[Cc]hambre|CHAMBRE|[Cc]h\\.?|[Ll]it|LIT)\\s*\\d+[a-zA-Z]?\\s*[:,-]?\\s*[${LU}][${L}'-]{2,})`) },
];

/** Ce qui ressemble à une info patient dans le texte, ou null */
export function chercherInfoPatient(texte: string): AlertePatient | null {
  for (const r of REGLES) {
    const m = r.re.exec(texte);
    if (m) return { motif: r.motif, extrait: (m[1] ?? m[0]).trim() };
  }
  return null;
}
