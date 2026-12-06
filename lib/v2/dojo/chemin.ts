/**
 * 6 décembre 2026 (maquette 18B « Le chemin ») : les prochaines récompenses du Dojo, dans l'ordre où on les montre.
 * Une seule liste, calculée ici sans rien afficher, pour que l'écran reste simple et que ce soit testable.
 * Le coffre du jour d'abord (le geste à faire maintenant), puis la pièce de la tenue, le sceau le plus proche,
 * le grand coffre, la scène gagnée avec la série, le niveau de sport le plus proche, et le rang suivant.
 */

export type EtapeCheminKind = 'coffre' | 'piece' | 'sceau' | 'grand_coffre' | 'scene' | 'niveau' | 'rang';
export type EtatEtape = 'maintenant' | 'proche' | 'plus_tard';

export type EtapeChemin = {
  kind: EtapeCheminKind;
  etat: EtatEtape;
  /** progression de 0 à 1 quand on la connaît */
  progres?: number;
};

export type EntreeChemin = {
  coffre?: { etat: 'verrouille' | 'pret' | 'ouvert'; grandDans: number } | null;
  piece?: { resteXp: number; progres: number } | null;
  sceau?: { current: number; target: number } | null;
  scene?: { reste: number } | null;
  niveau?: { remaining: number; progress: number } | null;
  rang?: { resteXp: number } | null;
};

export function etapesDuChemin(e: EntreeChemin): EtapeChemin[] {
  const out: Omit<EtapeChemin, 'etat'>[] = [];
  const coffreAFaire = !!e.coffre && e.coffre.etat !== 'ouvert';
  if (coffreAFaire) out.push({ kind: 'coffre' });
  if (e.piece && e.piece.resteXp > 0) out.push({ kind: 'piece', progres: e.piece.progres });
  if (e.sceau && e.sceau.target > 0 && e.sceau.current < e.sceau.target) out.push({ kind: 'sceau', progres: e.sceau.current / e.sceau.target });
  // le grand coffre seulement s'il n'est pas déjà celui du jour
  if (e.coffre && e.coffre.grandDans > 0) out.push({ kind: 'grand_coffre' });
  if (e.scene && e.scene.reste > 0) out.push({ kind: 'scene' });
  if (e.niveau && e.niveau.remaining > 0) out.push({ kind: 'niveau', progres: e.niveau.progress });
  if (e.rang && e.rang.resteXp > 0) out.push({ kind: 'rang' });
  // le geste du jour est « maintenant », les deux suivantes sont « proches », le reste « plus tard »
  let proches = 0;
  return out.map((x) => {
    if (x.kind === 'coffre') return { ...x, etat: 'maintenant' as const };
    if (proches < 2) {
      proches++;
      return { ...x, etat: 'proche' as const };
    }
    return { ...x, etat: 'plus_tard' as const };
  });
}

/** le niveau de sport le plus proche du suivant (le moins de séances qui restent) */
export function niveauLePlusProche<T extends { next: unknown; remaining: number }>(belts: T[]): T | null {
  return belts.filter((b) => b.next && b.remaining > 0).sort((a, b) => a.remaining - b.remaining)[0] ?? null;
}
