/**
 * 7 décembre 2026 : les véhicules de la course.
 *  - useMonVehicule : ton choix local (null si jamais choisi), suivi en direct (VEHICULE_CHANGED_EVENT) ;
 *  - useVehiculesCourse : le véhicule de chaque coureur. Toi : ton choix, sinon celui par défaut.
 *    Tes amis : leur choix lu sur le serveur (quand la colonne existera), sinon celui par défaut,
 *    tiré de leur identifiant (toujours le même, sur tous les téléphones).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { vehiculeDe, vehiculePropre } from '@/lib/v2/social/course';
import type { Vehicule } from '@/lib/v2/social/course';
import { ecrireMonVehicule, lireMonVehicule, VEHICULE_CHANGED_EVENT } from '@/lib/v2/social/vehiculeCourse';
import { envoyerMonVehicule, lireVehiculesServeur } from '@/lib/v2/social/vehiculeServeur';

export function useMonVehicule(): { vehicule: Vehicule | null; choisir: (v: Vehicule) => void } {
  const [vehicule, setVehicule] = useState<Vehicule | null>(null);
  useEffect(() => {
    let vivant = true;
    void lireMonVehicule().then((v) => vivant && setVehicule(v));
    const sub = DeviceEventEmitter.addListener(VEHICULE_CHANGED_EVENT, (v: unknown) => {
      const p = vehiculePropre(v);
      if (p) setVehicule(p);
    });
    return () => {
      vivant = false;
      sub.remove();
    };
  }, []);
  const choisir = useCallback((v: Vehicule) => {
    setVehicule(v);
    void ecrireMonVehicule(v);
  }, []);
  return { vehicule, choisir };
}

/** Ton choix n'est renvoyé au serveur qu'une fois par session s'il y diffère */
let resynchroFaite = false;

/** sansServeur : rien n'est lu sur le serveur (course de démo du Studio, coureurs fictifs) */
export function useVehiculesCourse(coureurs: readonly { id: string; moi: boolean }[], sansServeur = false): Record<string, Vehicule> {
  const { vehicule: mien } = useMonVehicule();
  const [serveur, setServeur] = useState<Record<string, Vehicule>>({});
  const ids = useMemo(() => coureurs.map((c) => c.id).sort().join(','), [coureurs]);
  const monId = coureurs.find((c) => c.moi)?.id ?? null;
  const mienRef = useRef(mien);
  mienRef.current = mien;

  useEffect(() => {
    let vivant = true;
    if (sansServeur) return undefined;
    const liste = ids ? ids.split(',') : [];
    void lireVehiculesServeur(liste).then((r) => {
      if (!vivant) return;
      setServeur(r.vehicules);
      // ton choix fait avant que le serveur ait la colonne : on le renvoie une fois
      const local = mienRef.current;
      if (r.ok && monId && local && r.vehicules[monId] !== local && !resynchroFaite) {
        resynchroFaite = true;
        void envoyerMonVehicule(local);
      }
    });
    return () => {
      vivant = false;
    };
  }, [ids, monId, sansServeur]);

  return useMemo(() => {
    const res: Record<string, Vehicule> = {};
    for (const c of coureurs) res[c.id] = vehiculeDe(c.id, c.moi ? mien ?? serveur[c.id] : serveur[c.id]);
    return res;
  }, [coureurs, mien, serveur]);
}
