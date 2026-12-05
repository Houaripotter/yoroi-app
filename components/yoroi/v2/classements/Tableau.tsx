/**
 * Classements entre amis : le classement de la semaine ou du mois.
 * Séances, minutes, régularité, rounds, victoires, poids en %. Les kilos ne s'affichent que pour l'ami qui les
 * partage, à côté du %, jamais à la place.
 */
import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Chip, SegmentedControl, useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Pastille, Petites, useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { DECIMAL, traduire, traduirePluriel } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { codeErreur, lireClassement, messageErreur } from '@/lib/v2/social/compte';
import type { Ami, MonProfil } from '@/lib/v2/social/compte';
import type { EntreeClassement, Metrique, Periode } from '@/lib/v2/social/classement';
import { Avatar, Carte, Message } from './kit';

const METRIQUES: { k: Metrique; l: string }[] = [
  { k: 'seances', l: traduire('Séances') },
  { k: 'minutes', l: traduire('Minutes') },
  { k: 'regularite', l: traduire('Régularité') },
  { k: 'rounds', l: traduire('Rounds') },
  { k: 'victoires', l: traduire('Victoires') },
  { k: 'poids', l: traduire('Poids') },
];

const MEDAILLES = ['#C59D45', '#8B8D96', '#9C5B33'];

function decimal(n: number): string {
  return String(Math.abs(n)).replace('.', DECIMAL);
}

/** « moins 1,2 % », « plus 0,4 % », « stable » : jamais de signe moins dessiné */
export function textePourcent(p: number): string {
  if (p === 0) return traduire('stable');
  return p < 0 ? traduire('moins {0} %', decimal(p)) : traduire('plus {0} %', decimal(p));
}

export function texteKilos(kg: number): string {
  if (kg === 0) return traduire('stable');
  return kg < 0 ? traduire('moins {0} kg', decimal(kg)) : traduire('plus {0} kg', decimal(kg));
}

function valeur(e: EntreeClassement, m: Metrique): string {
  switch (m) {
    case 'seances':
      return traduirePluriel(e.seances, e.seances > 1, '{0} séance', '{0} séances', e.seances);
    case 'minutes':
      return traduire('{0} min', e.minutes);
    case 'regularite':
      return traduirePluriel(e.jours, e.jours > 1, '{0} jour', '{0} jours', e.jours);
    case 'rounds':
      return traduirePluriel(e.rounds, e.rounds > 1, '{0} round', '{0} rounds', e.rounds);
    case 'victoires':
      return traduirePluriel(e.victoires, e.victoires > 1, '{0} victoire', '{0} victoires', e.victoires);
    case 'poids':
      return e.poidsPct === null ? '' : textePourcent(e.poidsPct);
  }
}

function Ligne({ e, m }: { e: EntreeClassement; m: Metrique }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const menthe = useTeinte('menthe');
  const bleu = useTeinte('bleu');
  const v = valeur(e, m);
  const details: string[] = [];
  if (m === 'poids' && e.poidsKg !== null) details.push(texteKilos(e.poidsKg));
  return (
    <View
      accessible
      accessibilityLabel={[traduire('rang {0}', e.rang), e.pseudo, e.moi ? traduire('toi') : '', v, ...details].filter(Boolean).join(', ')}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: e.moi ? bleu.fond : theme.isDark ? 'rgba(255,255,255,0.04)' : c.background }}
    >
      <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: e.rang <= 3 ? MEDAILLES[e.rang - 1] : 'transparent' }}>
        <Ink size={14} weight="black" color={e.rang <= 3 ? '#FFFFFF' : c.textSecondary}>
          {String(e.rang)}
        </Ink>
      </View>
      <Avatar cle={e.avatar} taille={42} />
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <Ink size={15.5} weight="extraBold" numberOfLines={1}>
          {e.moi ? traduire('{0} (toi)', e.pseudo) : e.pseudo}
        </Ink>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {details.map((d) => (
            <Pastille key={d} texte={d} fond={menthe.fond} couleur={menthe.texte} />
          ))}
          {m === 'poids' && e.balance ? <Pastille texte={traduire('balance connectée')} fond={bleu.fond} couleur={bleu.texte} /> : null}
        </View>
      </View>
      <Ink size={16} weight="black" tight numberOfLines={1} style={{ maxWidth: '40%' }} adjustsFontSizeToFit minimumFontScale={0.75}>
        {v}
      </Ink>
    </View>
  );
}

export function Tableau({ moi, amis, lundi, rafraichir }: { moi: MonProfil; amis: Ami[]; lundi: string; rafraichir: number }) {
  const { theme } = useYoroiTheme();
  const [periode, setPeriode] = useState<Periode>('semaine');
  const [metrique, setMetrique] = useState<Metrique>('seances');
  const [entrees, setEntrees] = useState<EntreeClassement[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    let vivant = true;
    setErreur(null);
    lireClassement(lundi, periode, metrique, moi, amis)
      .then((r) => vivant && setEntrees(r))
      .catch((e) => {
        logger.warn('[classements] lecture du classement', e);
        if (vivant) setErreur(messageErreur(codeErreur(e)));
      });
    return () => {
      vivant = false;
    };
  }, [lundi, periode, metrique, moi, amis, rafraichir]);

  return (
    <Carte style={{ gap: 14 }}>
      <View style={{ alignItems: 'center' }}>
        <Petites texte={periode === 'semaine' ? traduire('Classement de la semaine') : traduire('Classement du mois')} teinte="lilas" />
      </View>
      <SegmentedControl<Periode>
        options={[
          { value: 'semaine', label: traduire('Semaine') },
          { value: 'mois', label: traduire('Mois') },
        ]}
        value={periode}
        onChange={setPeriode}
        accessibilityLabel={traduire('Période du classement')}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 2 }}>
        {METRIQUES.map((x) => (
          <Chip key={x.k} label={x.l} selected={metrique === x.k} onPress={() => setMetrique(x.k)} />
        ))}
      </ScrollView>

      <Message texte={erreur} erreur />

      {entrees && entrees.length > 0 ? (
        <View style={{ gap: 8 }}>
          {entrees.map((e) => (
            <Ligne key={e.id} e={e} m={metrique} />
          ))}
        </View>
      ) : entrees ? (
        <Ink size={14} weight="medium" color={theme.colors.textSecondary} style={{ textAlign: 'center', lineHeight: 20, paddingVertical: 8 }}>
          {metrique === 'poids'
            ? traduire('Pas encore de variation de poids partagée sur cette période.')
            : traduire('Rien encore sur cette période. Ta semaine part une fois par jour.')}
        </Ink>
      ) : null}

      {amis.length === 0 ? (
        <Ink size={13.5} weight="bold" color={theme.colors.textSecondary} style={{ textAlign: 'center' }}>
          {traduire('Ajoute un ami avec son code pour vous comparer.')}
        </Ink>
      ) : null}
    </Carte>
  );
}
