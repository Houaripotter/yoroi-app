/**
 * Module balance YOROI (6 décembre 2026) : écoute les annonces Bluetooth d'une balance Xiaomi, sans appairage.
 * Sans module natif (Expo Go, tests, build pas encore refait) : rien n'arrive, et l'écran le dit.
 */
export type MesureBrute = { service: string; donnees: string; appareil: string; signal: number };
export type EtatBluetooth = 'pret' | 'eteint' | 'refuse' | 'absent' | 'inconnu';

type Abonnement = { remove(): void };
type ModuleNatif = {
  demarrer(): void;
  arreter(): void;
  addListener(nom: 'mesure', f: (m: MesureBrute) => void): Abonnement;
  addListener(nom: 'etat', f: (e: { etat: EtatBluetooth }) => void): Abonnement;
};

let natif: ModuleNatif | null | undefined;

function module(): ModuleNatif | null {
  if (natif !== undefined) return natif;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    natif = (require('expo-modules-core') as typeof import('expo-modules-core')).requireOptionalNativeModule<ModuleNatif>('YoroiBalance');
  } catch {
    natif = null;
  }
  return natif ?? null;
}

export function balanceDisponible(): boolean {
  return !!module();
}

/** Écoute la balance. Renvoie de quoi arrêter. */
export function ecouterBalance(surMesure: (m: MesureBrute) => void, surEtat: (e: EtatBluetooth) => void): () => void {
  const m = module();
  if (!m) {
    surEtat('absent');
    return () => undefined;
  }
  const a = m.addListener('mesure', surMesure);
  const b = m.addListener('etat', (e) => surEtat(e.etat));
  try {
    m.demarrer();
  } catch {
    surEtat('inconnu');
  }
  return () => {
    a.remove();
    b.remove();
    try {
      m.arreter();
    } catch {
      // rien
    }
  };
}
