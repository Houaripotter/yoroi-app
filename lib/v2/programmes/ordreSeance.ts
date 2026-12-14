/**
 * L'ordre réel d'une séance de programme (14 décembre 2026), le même partout : la séance (app/seance/muscu.tsx),
 * la carte du jour et le plan du coach de l'onglet Séances, les pages de programme et Tes prochaines séances.
 *
 * Dans cet ordre :
 * 1. les exercices ajoutés au bloc et les supersets gardés pour ce jour du programme (enchainements.ts) ;
 * 2. le rangement par poste, gros mouvements d'abord (ordrePostes.ts) ;
 * 3. l'ordre que tu as choisi de garder pour ce jour (ordreGarde.ts), qui a toujours le dernier mot.
 * Pur : les blocs et les ordres gardés sont lus par l'écran (chargerEnchainements, chargerOrdres).
 */
import type { ExoProgramme } from './types';
import { appliquerEnchainements, blocDuJour, type Enchainements } from './enchainements';
import { appliquerOrdreGarde, ordreDuJour, type OrdresGardes } from './ordreGarde';
import { ordonnerParPoste } from './ordrePostes';

export type ContexteOrdre = {
  /** les blocs gardés (chargerEnchainements), absents : aucun ajout ni lien */
  blocs?: Enchainements | null;
  /** les ordres gardés (chargerOrdres), absents : l'ordre par poste seul */
  ordres?: OrdresGardes | null;
  programme?: string | null;
  jour?: string | null;
};

export function ordreDeLaSeance<E extends ExoProgramme>(exos: readonly E[], ctx: ContexteOrdre = {}): (E & { ajoutBloc?: true })[] {
  const bloc = ctx.blocs ? blocDuJour(ctx.blocs, ctx.programme, ctx.jour) : null;
  const avecBloc = appliquerEnchainements(exos, bloc);
  const ordre = ctx.ordres ? ordreDuJour(ctx.ordres, ctx.programme, ctx.jour) : null;
  return appliquerOrdreGarde(ordonnerParPoste(avecBloc), ordre);
}
