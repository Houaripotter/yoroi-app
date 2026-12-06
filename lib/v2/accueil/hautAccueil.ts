/**
 * 6 décembre 2026 (Houari : « je veux pouvoir personnaliser et organiser mon accueil comme je veux ») :
 * tu choisis les cartes affichées en haut de l'accueil, et leur ordre. Les autres restent derrière « Voir plus ».
 * Par défaut, comme la maquette 11D : Ta journée, puis le podium de tes amis.
 * Mémorisé dans AsyncStorage, partagé entre écrans par un événement (règle 3b du guide).
 */
import { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { traduire } from '@/lib/i18n/tr';

export type CarteHaut = 'journee' | 'podium' | 'poids' | 'seance' | 'semaine' | 'motivation' | 'outils';

export const CARTES_HAUT: { id: CarteHaut; titre: string; aide: string }[] = [
  { id: 'journee', titre: traduire('Ta journée'), aide: traduire('pesée, séance et conseil à cocher') },
  { id: 'podium', titre: traduire('Tes amis'), aide: traduire('le podium de la semaine') },
  { id: 'poids', titre: traduire('Ton poids'), aide: traduire('ta tendance et ton objectif') },
  { id: 'seance', titre: traduire('Ta séance'), aide: traduire('ta prochaine séance en détail') },
  { id: 'semaine', titre: traduire('Ta semaine'), aide: traduire('tes pas, tes calories, tes anneaux') },
  { id: 'motivation', titre: traduire('Le mot du coach'), aide: traduire('une phrase tirée de tes chiffres') },
  { id: 'outils', titre: traduire('Tes outils'), aide: traduire('chrono, eau, raccourcis') },
];

export const HAUT_DEFAUT: CarteHaut[] = ['journee', 'podium'];

const IDS = new Set<string>(CARTES_HAUT.map((c) => c.id));
const CLE = 'yoroi.accueil.haut.v1';
const EVENEMENT = 'YOROI_ACCUEIL_HAUT';

/** Nettoie une liste lue : cartes inconnues et doublons retirés */
export function propreHaut(v: unknown): CarteHaut[] {
  if (!Array.isArray(v)) return [...HAUT_DEFAUT];
  return Array.from(new Set(v.filter((x): x is CarteHaut => typeof x === 'string' && IDS.has(x))));
}

/** Les cartes de « Voir plus » : toutes celles qui ne sont pas en haut, dans l'ordre de l'app */
export function cartesDeVoirPlus(haut: readonly CarteHaut[]): CarteHaut[] {
  return CARTES_HAUT.map((c) => c.id).filter((id) => !haut.includes(id));
}

/** Monte (-1) ou descend (+1) une carte du haut */
export function deplacer(haut: readonly CarteHaut[], id: CarteHaut, sens: -1 | 1): CarteHaut[] {
  const i = haut.indexOf(id);
  const j = i + sens;
  if (i < 0 || j < 0 || j >= haut.length) return [...haut];
  const out = [...haut];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

/** Met une carte en haut (à la fin) ou la renvoie dans « Voir plus » */
export function basculer(haut: readonly CarteHaut[], id: CarteHaut): CarteHaut[] {
  return haut.includes(id) ? haut.filter((x) => x !== id) : [...haut, id];
}

let memo: CarteHaut[] | null = null;

export function useHautAccueil(): { haut: CarteHaut[]; changer: (h: CarteHaut[]) => void } {
  const [haut, setHaut] = useState<CarteHaut[]>(memo ?? HAUT_DEFAUT);
  useEffect(() => {
    let vivant = true;
    if (!memo) {
      AsyncStorage.getItem(CLE)
        .then((raw) => {
          memo = raw ? propreHaut(JSON.parse(raw)) : [...HAUT_DEFAUT];
          if (vivant) setHaut(memo);
        })
        .catch(() => undefined);
    }
    const sub = DeviceEventEmitter.addListener(EVENEMENT, (h: CarteHaut[]) => setHaut(h));
    return () => {
      vivant = false;
      sub.remove();
    };
  }, []);
  const changer = useCallback((h: CarteHaut[]) => {
    memo = propreHaut(h);
    setHaut(memo);
    DeviceEventEmitter.emit(EVENEMENT, memo);
    AsyncStorage.setItem(CLE, JSON.stringify(memo)).catch(() => undefined);
  }, []);
  return { haut, changer };
}
