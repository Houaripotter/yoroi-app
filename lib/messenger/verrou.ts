/**
 * lib/messenger/verrou.ts : verrouiller Yoroi Chat avec Face ID, Touch ID ou le code du téléphone (18 novembre 2026, Houari)
 *
 * Réglage gardé sur ce téléphone. Une fois déverrouillé, Yoroi Chat reste ouvert tant que l'app est utilisée ;
 * il se reverrouille si l'app passe plus d'une minute en arrière-plan.
 */
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

/* eslint-disable @typescript-eslint/no-require-imports */
const LA = (): typeof import('expo-local-authentication') | null => {
  try { return require('expo-local-authentication') as typeof import('expo-local-authentication'); } catch { return null; }
};

const CLE = 'inro_chat_verrou';
const DELAI_MS = 60 * 1000;
let ouvertJusqua = 0;
let parti: number | null = null;

AppState.addEventListener('change', (e) => {
  if (e === 'background' || e === 'inactive') { if (parti === null) parti = Date.now(); }
  else if (e === 'active') {
    if (parti !== null && Date.now() - parti > DELAI_MS) ouvertJusqua = 0;
    parti = null;
  }
});

export async function verrouActif(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  return (await AsyncStorage.getItem(CLE).catch(() => null)) === '1';
}

/** Ce téléphone sait-il demander Face ID, Touch ID ou son code ? */
export async function verrouPossible(): Promise<boolean> {
  const la = LA();
  if (!la || Platform.OS === 'web') return false;
  try { return (await la.hasHardwareAsync()) && (await la.isEnrolledAsync()); } catch { return false; }
}

export const dejaOuvert = () => ouvertJusqua > 0;
/** Une demande Face ID est affichée (elle fait passer l'app en inactive puis active : à ne pas relancer) */
let demandeEnCours = false;
export const demandeAffichee = () => demandeEnCours;

/** Demande Face ID (ou le code du téléphone). Vrai si c'est bien la bonne personne. */
export async function deverrouiller(): Promise<boolean> {
  const la = LA();
  if (!la) return true;
  // Relecture : si Face ID et le code ont été retirés du téléphone, on ne bloque pas Yoroi Chat pour toujours
  if (!(await verrouPossible())) { ouvertJusqua = Date.now(); return true; }
  if (demandeEnCours) return false;
  demandeEnCours = true;
  try {
    const r = await la.authenticateAsync({ promptMessage: 'Ouvrir Yoroi Chat', cancelLabel: 'Annuler', disableDeviceFallback: false });
    if (r.success) ouvertJusqua = Date.now();
    return r.success;
  } catch { return false; } finally { setTimeout(() => { demandeEnCours = false; }, 800); }
}

/** Activer demande d'abord Face ID, pour être sûr que ça marche avant de verrouiller */
export async function reglerVerrou(oui: boolean): Promise<boolean> {
  if (oui) {
    if (!(await verrouPossible())) return false;
    if (!(await deverrouiller())) return false;
    await AsyncStorage.setItem(CLE, '1');
  } else {
    await AsyncStorage.removeItem(CLE);
  }
  return true;
}
