/**
 * 6 décembre 2026 : la sauvegarde avec ton compte se fait toute seule.
 *  1. Chaque changement de tes données (les événements standards de l'app) est noté.
 *  2. Quand tu quittes l'app ou que tu y reviens, une sauvegarde part si quelque chose a changé, au plus une fois
 *     par heure (lib/v2/sauvegarde/enLigne.ts, apresChangementDue). La sauvegarde du jour au lancement reste.
 * Sans compte ou avec la sauvegarde éteinte : rien ne part, aucun réseau.
 */
import { AppState, DeviceEventEmitter } from 'react-native';
import type { AppStateStatus } from 'react-native';

const EVENEMENTS = ['YOROI_DATA_CHANGED', 'YOROI_PROFILE_CHANGED', 'YOROI_PARTNERS_CHANGED', 'YOROI_CLUBS_CHANGED'];

let demarre = false;

export function demarrerSauvegardeAuto(): () => void {
  if (demarre) return () => undefined;
  demarre = true;
  const enLigne = () => import('@/lib/v2/sauvegarde/enLigne');
  const subs = EVENEMENTS.map((ev) =>
    DeviceEventEmitter.addListener(ev, () => {
      void enLigne().then((m) => m.noterChangement()).catch(() => undefined);
    }),
  );
  let avant: AppStateStatus = AppState.currentState;
  const app = AppState.addEventListener('change', (etat) => {
    const quitte = avant === 'active' && etat !== 'active';
    const revient = avant !== 'active' && etat === 'active';
    avant = etat;
    if (quitte || revient) void enLigne().then((m) => m.sauvegardeApresChangement()).catch(() => undefined);
  });
  return () => {
    subs.forEach((s) => s.remove());
    app.remove();
    demarre = false;
  };
}
