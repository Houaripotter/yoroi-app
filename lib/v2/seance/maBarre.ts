/**
 * « Ma barre et mes disques » (7 decembre 2026, Houari, d'apres les reglages de Hevy).
 * Le poids de ta barre et les disques que ta salle possede, en kg et en lb (chaque unite garde ses choix).
 * Un seul module de stockage, lu par l'aide a la barre de la seance (disques de chaque cote, echauffement) et
 * modifie depuis la feuille « Réglages de la séance » comme depuis Réglages, Séances.
 * Apres chaque changement : l'evenement YOROI_BARRE_CHANGED, que les ecrans qui affichent les disques ecoutent.
 * La partie pure (lireMaBarre, basculerDisque, barreValide) est testee dans __tests__/unit/maBarre.test.ts.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import { useEffect, useState } from 'react';
import { logger } from '@/lib/security/logger';
import { BARRE, DISQUES, type MonMateriel, type Unite } from '@/lib/v2/seance/disques';

export const CLE_MA_BARRE = 'yoroi_ma_barre_v1';
export const BARRE_CHANGED_EVENT = 'YOROI_BARRE_CHANGED';

/** Les barres proposees en un appui (« Autre » permet d'ecrire un poids) */
export const BARRES_PROPOSEES: Record<Unite, number[]> = { kg: [20, 15, 10, 7], lb: [45, 35, 25, 15] };
/** Les disques que l'on peut cocher */
export const DISQUES_PROPOSES: Record<Unite, number[]> = {
  kg: [25, 20, 15, 10, 5, 2.5, 1.25, 0.5],
  lb: [55, 45, 35, 25, 10, 5, 2.5, 1.25],
};

export type MaBarre = Record<Unite, MonMateriel>;

export const MA_BARRE_DEFAUT: MaBarre = {
  kg: { barre: BARRE.kg, disques: DISQUES.kg },
  lb: { barre: BARRE.lb, disques: DISQUES.lb },
};

/**
 * Le poids maximum d'une barre, par unite (7 decembre 2026, relecture : 60 valait aussi en lb, ce qui refusait
 * une barre de 75 lb ; 135 lb est environ 60 kg).
 */
export const BARRE_MAX: Record<Unite, number> = { kg: 60, lb: 135 };

/** Une barre plausible : plus de 0 et au plus BARRE_MAX de l'unite, sinon null */
export function barreValide(v: unknown, u: Unite = 'kg'): number | null {
  const n = typeof v === 'string' ? Number(v.replace(',', '.')) : typeof v === 'number' ? v : NaN;
  if (!Number.isFinite(n) || n <= 0 || n > BARRE_MAX[u]) return null;
  return Math.round(n * 100) / 100;
}

function lireUnite(v: unknown, u: Unite): MonMateriel {
  const o = (v && typeof v === 'object' ? v : {}) as { barre?: unknown; disques?: unknown };
  const barre = barreValide(o.barre, u) ?? MA_BARRE_DEFAUT[u].barre;
  // seulement des disques proposes ; une liste vide reste vide (barre seule), une liste absente reprend la liste habituelle
  const disques = Array.isArray(o.disques)
    ? DISQUES_PROPOSES[u].filter((d) => (o.disques as unknown[]).some((x) => typeof x === 'number' && Math.abs(x - d) < 1e-6))
    : MA_BARRE_DEFAUT[u].disques;
  return { barre, disques };
}

/** Le reglage relu depuis le stockage (texte JSON), toujours complet et propre */
export function lireMaBarre(raw: string | null | undefined): MaBarre {
  let o: unknown = null;
  try {
    o = raw ? JSON.parse(raw) : null;
  } catch {
    o = null;
  }
  const r = (o && typeof o === 'object' ? o : {}) as Partial<Record<Unite, unknown>>;
  return { kg: lireUnite(r.kg, 'kg'), lb: lireUnite(r.lb, 'lb') };
}

/** Coche ou decoche un disque, la liste reste rangee du plus lourd au plus leger */
export function basculerDisque(m: MonMateriel, d: number, u: Unite): MonMateriel {
  const a = m.disques.some((x) => Math.abs(x - d) < 1e-6);
  const l = a ? m.disques.filter((x) => Math.abs(x - d) >= 1e-6) : [...m.disques, d];
  return { ...m, disques: DISQUES_PROPOSES[u].filter((x) => l.some((y) => Math.abs(y - x) < 1e-6)) };
}

/** La barre est elle reglee autrement que la barre olympique, ou les disques autrement que la liste habituelle ? */
export function estPersonnalise(m: MonMateriel, u: Unite): boolean {
  const d = MA_BARRE_DEFAUT[u];
  return m.barre !== d.barre || m.disques.length !== d.disques.length || m.disques.some((x, i) => x !== d.disques[i]);
}

let cache: MaBarre | undefined;
let lecture: Promise<MaBarre> | null = null;

export function chargerMaBarre(): Promise<MaBarre> {
  if (cache) return Promise.resolve(cache);
  if (!lecture) {
    lecture = (async () => {
      try {
        const raw = await AsyncStorage.getItem(CLE_MA_BARRE);
        if (!cache) cache = lireMaBarre(raw);
      } catch (e) {
        logger.warn('[maBarre] lecture', e);
        if (!cache) cache = MA_BARRE_DEFAUT;
      }
      return cache as MaBarre;
    })();
  }
  return lecture;
}

/** Lecture immediate (la barre olympique tant que le reglage n'est pas encore lu) */
export function maBarre(u: Unite): MonMateriel {
  if (!cache) void chargerMaBarre();
  return (cache ?? MA_BARRE_DEFAUT)[u];
}

export async function enregistrerMaBarre(u: Unite, m: MonMateriel): Promise<void> {
  const base = cache ?? (await chargerMaBarre());
  cache = { ...base, [u]: lireUnite(m, u) };
  DeviceEventEmitter.emit(BARRE_CHANGED_EVENT, cache);
  try {
    await AsyncStorage.setItem(CLE_MA_BARRE, JSON.stringify(cache));
  } catch (e) {
    logger.warn('[maBarre] ecriture', e);
  }
}

/** Ta barre et tes disques dans cette unite, a jour des qu'ils changent ailleurs */
export function useMaBarre(u: Unite): MonMateriel {
  const [tout, setTout] = useState<MaBarre>(cache ?? MA_BARRE_DEFAUT);
  useEffect(() => {
    let vivant = true;
    chargerMaBarre().then((v) => vivant && setTout(v), () => {});
    const sub = DeviceEventEmitter.addListener(BARRE_CHANGED_EVENT, (v: MaBarre) => setTout(v));
    return () => {
      vivant = false;
      sub.remove();
    };
  }, []);
  return tout[u];
}
