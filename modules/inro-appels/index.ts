/**
 * Accès au module natif des appels (CallKit et PushKit, iPhone seulement).
 * Absent sur Android, sur le web, en Chine et dans les builds qui ne l'embarquent pas :
 * tout passe alors par la sonnerie habituelle de lib/messenger/appels/appel.ts.
 */
import { requireOptionalNativeModule } from 'expo-modules-core';

export type InfosAppelNatif = { appel?: string; conv?: string; autre?: string; muet?: boolean; jeton?: string; evenement?: string };

export interface InroAppelsNative {
  disponible(): boolean;
  jeton(): string | null;
  prendreEnAttente(): InfosAppelNatif[];
  entrant(appel: string, conv: string, autre: string, nom: string, video: boolean): Promise<void>;
  sortant(appel: string, conv: string, autre: string, nom: string, video: boolean): Promise<void>;
  connecte(appel: string): Promise<void>;
  decrocher(appel: string): Promise<void>;
  finir(appel: string, raison: string): Promise<void>;
  hautParleur(oui: boolean): Promise<void>;
  addListener(evenement: 'jeton' | 'entrant' | 'repondre' | 'raccrocher' | 'muet' | 'fin', f: (e: InfosAppelNatif) => void): { remove(): void };
}

export const InroAppels = requireOptionalNativeModule<InroAppelsNative>('InroAppels');
