/**
 * Module audio YOROI (6 décembre 2026) : des écouteurs sont ils branchés ? Sans module natif (Expo Go, tests,
 * build pas encore refait) : non, et tout se passe comme avant.
 * Chargé au premier appel, dans un try : les tests et Expo Go n'ont pas le module.
 */
type ModuleNatif = { ecouteursBranches(): boolean };

let natif: ModuleNatif | null | undefined;

function module(): ModuleNatif | null {
  if (natif !== undefined) return natif;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    natif = (require('expo-modules-core') as typeof import('expo-modules-core')).requireOptionalNativeModule<ModuleNatif>('YoroiAudio');
  } catch {
    natif = null;
  }
  return natif ?? null;
}

export function ecouteursBranches(): boolean {
  try {
    return module()?.ecouteursBranches() === true;
  } catch {
    return false;
  }
}
