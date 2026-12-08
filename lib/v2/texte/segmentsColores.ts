/**
 * Texte à segments colorés (5 décembre 2026, Houari : « les mots importants en couleur »).
 * Une phrase traduite porte un marquage simple : **mot** pour un mot à colorer (chiffre, exercice, verdict).
 * Ici, on la découpe en morceaux ; components/yoroi/v2/ui/TexteColore.tsx les dessine.
 * Une étoile seule, ou un marquage non fermé, reste du texte normal (rien ne disparaît).
 * Données pures, testées dans __tests__/unit/coachPartout.test.ts.
 */
export type Segment = { t: string; fort: boolean; record?: true };

export function segmentsColores(texte: string | null | undefined): Segment[] {
  const s = String(texte ?? '');
  if (!s) return [];
  const out: Segment[] = [];
  // 8 décembre 2026 (bulle du coach, lib/v2/coach/bulleCoach.ts) : !!mot!! pour un record, coloré en doré
  const re = /\*\*([^*]+?)\*\*|!!([^!]+?)!!/g;
  let dernier = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > dernier) out.push({ t: s.slice(dernier, m.index), fort: false });
    if (m[2] !== undefined) out.push({ t: m[2], fort: true, record: true });
    else out.push({ t: m[1], fort: true });
    dernier = m.index + m[0].length;
  }
  if (dernier < s.length) out.push({ t: s.slice(dernier), fort: false });
  return out;
}

/** Le texte sans marquage (lecteur d'écran, partage) */
export function sansMarquage(texte: string | null | undefined): string {
  return segmentsColores(texte).map((x) => x.t).join('');
}
