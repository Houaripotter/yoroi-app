/** 6 décembre 2026 : découpe la phrase pour mettre en couleur les chiffres (« 2 séances ») et les prénoms */
export function morceauxPhrase(phrase: string, prenoms: string[]): { texte: string; fort: boolean }[] {
  const noms = prenoms.filter(Boolean).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const motif = new RegExp(`(\\d+(?:[ \u00a0]séances?)?|devant tout le monde${noms.length ? '|' + noms.join('|') : ''})`, 'g');
  const out: { texte: string; fort: boolean }[] = [];
  let dernier = 0;
  for (const m of phrase.matchAll(motif)) {
    const i = m.index ?? 0;
    if (i > dernier) out.push({ texte: phrase.slice(dernier, i), fort: false });
    out.push({ texte: m[0], fort: true });
    dernier = i + m[0].length;
  }
  if (dernier < phrase.length) out.push({ texte: phrase.slice(dernier), fort: false });
  return out;
}

