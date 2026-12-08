/**
 * Réglages, Confidentialité (8 décembre 2026) : « Cacher le début et la fin de mes parcours ».
 * Allumé par défaut, à 300 m ; choix 200, 300 ou 500 m, ou éteint (0). Sert aux cartes « Ton parcours » : le tracé
 * partagé perd ses premiers et derniers mètres, sans fond de carte ni nom de lieu, et aucune coordonnée ne quitte le téléphone.
 * Logique : lib/v2/cartes/parcoursPrive.ts.
 */
import React, { useEffect, useState } from 'react';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Card, Segmented, SectionTitle, ToggleRow } from '@/components/yoroi/v2/espace/ui';
import { CACHER_DEFAUT } from '@/lib/v2/cartes/parcoursPrive';
import { ecrireCacherParcoursM, lireCacherParcoursM } from '@/lib/v2/cartes/reglageParcours';
import { traduire } from '@/lib/i18n/tr';

export function CacherParcours() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [m, setM] = useState<number>(CACHER_DEFAUT);

  useEffect(() => {
    lireCacherParcoursM().then(setM).catch(() => setM(CACHER_DEFAUT));
  }, []);

  const changer = (v: number) => {
    setM(v);
    void ecrireCacherParcoursM(v);
  };

  return (
    <>
      <SectionTitle title={traduire('Tes parcours')} sub={traduire('Course, marche, vélo')} />
      <Card style={{ padding: 16, gap: 10 }}>
        <ToggleRow first icon="shield" label={traduire('Cacher le début et la fin de mes parcours')} sub={m > 0 ? traduire('Activé') : traduire('Coupé')} value={m > 0} onChange={(v) => changer(v ? CACHER_DEFAUT : 0)} />
        {m > 0 ? (
          <Segmented<number>
            options={[{ key: 200, label: '200 m' }, { key: 300, label: '300 m' }, { key: 500, label: '500 m' }]}
            value={m}
            onChange={changer}
          />
        ) : null}
        <Ink size={13} color={c.textSecondary}>
          {traduire('Sur la carte de ton parcours, les premiers et les derniers mètres du tracé sont retirés, pour que personne ne voie où tu habites.')}
        </Ink>
        <Ink size={13} color={c.textSecondary}>
          {traduire('Jamais de fond de carte ni de nom de lieu. Seule l’image de la carte est publiée, jamais tes points GPS.')}
        </Ink>
      </Card>
    </>
  );
}
