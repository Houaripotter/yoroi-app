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
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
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

/** La valeur chiffrée d'une ligne, pour calculer l'écart avec celui de devant (pas pour le poids) */
function nombre(e: EntreeClassement, m: Metrique): number | null {
  switch (m) {
    case 'seances':
      return e.seances;
    case 'minutes':
      return e.minutes;
    case 'regularite':
      return e.jours;
    case 'rounds':
      return e.rounds;
    case 'victoires':
      return e.victoires;
    case 'poids':
      return null;
  }
}

/** « encore 2 séances », « encore 35 min » : ce qu'il te manque pour passer devant */
function texteEcart(n: number, m: Metrique): string {
  switch (m) {
    case 'seances':
      return traduirePluriel(n, n > 1, 'Encore {0} séance', 'Encore {0} séances', n);
    case 'minutes':
      return traduire('Encore {0} min', n);
    case 'regularite':
      return traduirePluriel(n, n > 1, 'Encore {0} jour', 'Encore {0} jours', n);
    case 'rounds':
      return traduirePluriel(n, n > 1, 'Encore {0} round', 'Encore {0} rounds', n);
    default:
      return traduirePluriel(n, n > 1, 'Encore {0} victoire', 'Encore {0} victoires', n);
  }
}

/** Les jours qui restent avant la fin de la semaine (lundi) ou du mois */
export function joursRestants(periode: Periode, maintenant = new Date()): number {
  const fin = new Date(maintenant);
  fin.setHours(0, 0, 0, 0);
  if (periode === 'semaine') {
    const j = fin.getDay(); // 0 dimanche
    fin.setDate(fin.getDate() + (j === 0 ? 1 : 8 - j));
  } else {
    fin.setMonth(fin.getMonth() + 1, 1);
  }
  return Math.max(1, Math.round((fin.getTime() - new Date(maintenant).setHours(0, 0, 0, 0)) / 86400000));
}

const HAUTEURS = [86, 62, 46];
export const ANNEAUX = ['#E3C47B', '#C9CEDB', '#D9A27A'];

/** Une marche du podium : l'avatar, le pseudo, la valeur, puis la marche avec son numéro */
function Marche({ e, m, place }: { e: EntreeClassement; m: Metrique; place: number }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const taille = place === 0 ? 64 : 54;
  return (
    <View
      accessible
      accessibilityLabel={[traduire('rang {0}', e.rang), e.pseudo, e.moi ? traduire('toi') : '', valeur(e, m)].filter(Boolean).join(', ')}
      style={{ flex: 1, alignItems: 'center', gap: 5, maxWidth: 112 }}
    >
      {place === 0 ? <MaterialCommunityIcons name="crown" size={24} color={ANNEAUX[0]} /> : null}
      <View style={{ borderRadius: taille, borderWidth: 3, borderColor: ANNEAUX[place], padding: 2 }}>
        <Avatar cle={e.avatar} taille={taille} />
      </View>
      <Ink size={13.5} weight="extraBold" numberOfLines={1} style={{ textAlign: 'center' }}>
        {e.moi ? traduire('Toi') : e.pseudo}
      </Ink>
      <Ink size={12} weight="bold" color={c.textSecondary} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ textAlign: 'center' }}>
        {valeur(e, m)}
      </Ink>
      <View style={{ alignSelf: 'stretch', height: HAUTEURS[place], borderTopLeftRadius: 14, borderTopRightRadius: 14, backgroundColor: ANNEAUX[place], alignItems: 'center', justifyContent: 'center' }}>
        <Ink size={place === 0 ? 28 : 22} weight="black" color="#1D2033">
          {String(e.rang)}
        </Ink>
      </View>
    </View>
  );
}

/** Le podium crème (maquette 2A) : 2e à gauche, 1er au milieu, 3e à droite */
function Podium({ top, m }: { top: EntreeClassement[]; m: Metrique }) {
  const creme = useTeinte('creme');
  const ordre = top.length >= 3 ? [1, 0, 2] : top.length === 2 ? [1, 0] : [0];
  return (
    <View style={{ backgroundColor: creme.fond, borderRadius: 22, paddingTop: 16, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 10 }}>
      {ordre.map((i) => (top[i] ? <Marche key={top[i].id} e={top[i]} m={m} place={i} /> : null))}
    </View>
  );
}

/** Ta place, la phrase sur l'écart avec celui juste devant, et ta progression vers lui (aussi pour l'Accueil) */
export function taPlace(entrees: EntreeClassement[], m: Metrique): { place: string; phrase: string; progres: number; rang: number } | null {
  const i = entrees.findIndex((e) => e.moi);
  if (i < 0) return null;
  const moi = entrees[i];
  const devant = i > 0 ? entrees[i - 1] : null;
  const vMoi = nombre(moi, m);
  const vDevant = devant ? nombre(devant, m) : null;
  let phrase: string;
  let progres = 1;
  if (!devant) phrase = traduire('Tu es devant tout le monde. Tiens bon jusqu’à la fin.');
  else if (vMoi === null || vDevant === null) phrase = traduire('Juste derrière {0}.', devant.pseudo);
  else {
    const ecart = Math.max(0, vDevant - vMoi);
    phrase = ecart === 0 ? traduire('À égalité avec {0}. Une séance de plus et tu passes devant.', devant.pseudo) : traduire('{0} pour passer devant {1}.', texteEcart(ecart + 1, m), devant.pseudo);
    progres = vDevant > 0 ? Math.min(1, vMoi / vDevant) : 1;
  }
  const place = moi.rang === 1 ? traduire('1er') : traduire('{0}e', moi.rang);
  return { place, phrase, progres, rang: moi.rang };
}

/** Ta place et l'écart avec celui juste devant toi */
function TaPlace({ entrees, m }: { entrees: EntreeClassement[]; m: Metrique }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const creme = useTeinte('creme');
  const t = taPlace(entrees, m);
  if (!t) return null;
  const { place, phrase, progres } = t;
  return (
    <View accessible accessibilityLabel={traduire('Ta place : {0}. {1}', place, phrase)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, padding: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.divider }}>
      <Ink size={22} weight="black" color={creme.texte}>{place}</Ink>
      <View style={{ flex: 1, gap: 6 }}>
        <Ink size={13.5} weight="bold">{phrase}</Ink>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: creme.fond, overflow: 'hidden' }}>
          <View style={{ width: `${Math.round(progres * 100)}%`, height: '100%', borderRadius: 3, backgroundColor: c.gold }} />
        </View>
      </View>
    </View>
  );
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
        <Petites texte={periode === 'semaine' ? traduire('Classement de la semaine') : traduire('Classement du mois')} teinte="creme" />
        <Ink size={12.5} weight="bold" color={theme.colors.textSecondary} style={{ marginTop: 4 }}>
          {traduirePluriel(joursRestants(periode), joursRestants(periode) > 1, 'Fin dans {0} jour', 'Fin dans {0} jours', joursRestants(periode))}
        </Ink>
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
          {/* 5 décembre 2026 : le podium crème et ta place (maquette 2A), puis la suite de la liste */}
          {entrees.length >= 2 ? <Podium top={entrees.slice(0, 3)} m={metrique} /> : null}
          <TaPlace entrees={entrees} m={metrique} />
          {(entrees.length >= 2 ? entrees.slice(3) : entrees).map((e) => (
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
