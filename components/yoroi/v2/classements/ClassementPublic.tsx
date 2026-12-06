/**
 * Classements publics (étape 2, 5 décembre 2026) : par sport et par catégorie de poids, en saisons d'un mois.
 *
 * Facultatif, éteint par défaut : un interrupteur à part de celui des amis.
 * En public, seulement les chiffres les plus durs à truquer : jours d'entraînement, séances, séances venues
 * d'Apple Santé ou de Health Connect. Jamais le poids, jamais les victoires.
 * La catégorie de poids est proposée à partir du poids du téléphone (jamais envoyé), puis verrouillée 30 jours.
 * Le classement est recalculé toutes les heures par le serveur.
 */
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Chip, useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Pastille, Petites, useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { Sheet } from '@/components/yoroi/v2/seances/ui';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { getLatestWeight } from '@/lib/database';
import { jourMois, traduire, traduirePluriel } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { CATEGORIES, categorieDuPoids, nomCategorie, nomSportPublic, SPORTS_PUBLICS, verrouillee } from '@/lib/v2/social/categories';
import { apparaitreEnPublic, choisirCategorie, codeErreur, lireClassementPublic, messageErreur } from '@/lib/v2/social/compte';
import type { LignePublique, MonProfil } from '@/lib/v2/social/compte';
import { Avatar, BoutonTexte, Carte, Message, tapLeger, TeteCarte } from './kit';
import { FeuilleSignaler } from './FeuilleSignaler';
import type { SignalementOuvert } from './FeuilleSignaler';

const MEDAILLES = ['#C59D45', '#8B8D96', '#9C5B33'];

function nomSaison(d = new Date()): string {
  try {
    return new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(d);
  } catch {
    return `${d.getMonth() + 1}/${d.getFullYear()}`;
  }
}

function Ligne({ l, onSignaler }: { l: LignePublique; onSignaler: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const bleu = useTeinte('bleu');
  const menthe = useTeinte('menthe');
  const jours = traduirePluriel(l.days, l.days > 1, '{0} jour', '{0} jours', l.days);
  const seances = traduirePluriel(l.sessions, l.sessions > 1, '{0} séance', '{0} séances', l.sessions);
  return (
    <Pressable
      onLongPress={l.is_me ? undefined : onSignaler}
      accessibilityLabel={[traduire('rang {0}', l.rank), l.pseudo, l.is_me ? traduire('toi') : '', jours, seances, traduire('{0} points', l.score)].filter(Boolean).join(', ')}
      accessibilityHint={l.is_me ? undefined : traduire('Appui long pour signaler')}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: l.is_me ? bleu.fond : theme.isDark ? 'rgba(255,255,255,0.04)' : c.background }}
    >
      <View style={{ minWidth: 30, height: 30, paddingHorizontal: 4, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: l.rank <= 3 ? MEDAILLES[l.rank - 1] : 'transparent' }}>
        <Ink size={14} weight="black" color={l.rank <= 3 ? '#FFFFFF' : c.textSecondary}>
          {String(l.rank)}
        </Ink>
      </View>
      <Avatar cle={l.avatar_key} taille={42} />
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <Ink size={15.5} weight="extraBold" numberOfLines={1}>
          {l.is_me ? traduire('{0} (toi)', l.pseudo) : l.pseudo}
        </Ink>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Pastille texte={jours} fond={menthe.fond} couleur={menthe.texte} />
          <Pastille texte={seances} fond={bleu.fond} couleur={bleu.texte} />
        </View>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Ink size={17} weight="black" tight>
          {String(l.score)}
        </Ink>
        <Ink size={11} weight="bold" color={c.textMuted}>
          {traduire('points')}
        </Ink>
      </View>
    </Pressable>
  );
}

export function ClassementPublic({ moi, onChange }: { moi: MonProfil; onChange: (p: Partial<MonProfil>) => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const lilas = useTeinte('lilas');
  const [sport, setSport] = useState<string>('musculation');
  const [categorie, setCategorie] = useState<string>('toutes');
  const [lignes, setLignes] = useState<LignePublique[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [choix, setChoix] = useState(false);
  const [proposee, setProposee] = useState<string | null>(null);
  const [signalement, setSignalement] = useState<SignalementOuvert>(null);
  const [recharge, setRecharge] = useState(0);
  const actif = !!moi.public_ranking;

  useEffect(() => {
    if (!actif) return;
    let vivant = true;
    setErreur(null);
    lireClassementPublic(sport, categorie)
      .then((r) => vivant && setLignes(r))
      .catch((e) => {
        logger.warn('[classements] classement public', e);
        if (vivant) setErreur(messageErreur(codeErreur(e)));
      });
    return () => {
      vivant = false;
    };
  }, [actif, sport, categorie, recharge]);

  // la catégorie proposée à partir du dernier poids du téléphone (jamais envoyé)
  useEffect(() => {
    getLatestWeight()
      .then((w) => setProposee(categorieDuPoids(w?.weight ?? null)))
      .catch(() => setProposee(null));
  }, []);

  const basculer = async (on: boolean) => {
    setOccupe(true);
    setErreur(null);
    try {
      await apparaitreEnPublic(on);
      onChange({ public_ranking: on });
    } catch (e) {
      setErreur(messageErreur(codeErreur(e)));
    } finally {
      setOccupe(false);
    }
  };

  const choisir = (cat: string) => {
    const confirmer = async () => {
      setOccupe(true);
      try {
        const r = await choisirCategorie(cat);
        onChange({ weight_class: r.weight_class, weight_class_locked_until: r.locked_until });
        setChoix(false);
        setRecharge((n) => n + 1);
      } catch (e) {
        appAlert(traduire('Action impossible'), messageErreur(codeErreur(e)));
      } finally {
        setOccupe(false);
      }
    };
    appAlert(traduire('Choisir {0} ?', nomCategorie(cat)), traduire('Ta catégorie sera verrouillée 30 jours. Ton poids reste sur ton téléphone.'), [
      { text: traduire('Annuler'), style: 'cancel' },
      { text: traduire('Choisir'), onPress: () => void confirmer() },
    ]);
  };

  if (!actif) {
    return (
      <Carte>
        <TeteCarte
          sticker="trophee"
          teinte="lilas"
          titre={traduire('Classements publics')}
          texte={traduire('Mesure toi à tous les membres YOROI, par sport et par catégorie de poids. Une saison par mois.')}
        />
        <View style={{ gap: 6 }}>
          <Ink size={13.5} weight="bold" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 19 }}>
            {traduire('Visible de tous : ton pseudo, ton avatar, tes jours d’entraînement et tes séances.')}
          </Ink>
          <Ink size={13.5} weight="bold" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 19 }}>
            {traduire('Jamais en public : ton poids, tes victoires, le détail de tes séances.')}
          </Ink>
        </View>
        <Message texte={erreur} erreur />
        <BoutonPrincipal label={traduire('Apparaître dans les classements publics')} onPress={() => void basculer(true)} loading={occupe} disabled={occupe} />
      </Carte>
    );
  }

  const verrou = verrouillee(moi.weight_class_locked_until);

  return (
    <Carte style={{ gap: 14 }}>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Petites texte={traduire('Classement public')} teinte="lilas" />
        <Ink size={13} weight="bold" color={c.textSecondary}>
          {traduire('Saison : {0}', nomSaison())}
        </Ink>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 2 }}>
        {SPORTS_PUBLICS.map((s) => (
          <Chip key={s} label={nomSportPublic(s)} selected={sport === s} onPress={() => setSport(s)} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 2 }}>
        {['toutes', ...CATEGORIES].map((k) => (
          <Chip key={k} label={nomCategorie(k)} selected={categorie === k} onPress={() => setCategorie(k)} />
        ))}
      </ScrollView>

      <Pressable
        onPress={() => {
          tapLeger();
          setChoix(true);
        }}
        accessibilityRole="button"
        style={({ pressed }) => ({ borderRadius: 18, padding: 14, gap: 4, alignItems: 'center', backgroundColor: pressed ? c.fillSoft : lilas.fond })}
      >
        <Ink size={12.5} weight="bold" color={lilas.texte}>
          {traduire('Ta catégorie')}
        </Ink>
        <Ink size={17} weight="black" color={lilas.texte}>
          {moi.weight_class ? nomCategorie(moi.weight_class) : traduire('Choisir ma catégorie')}
        </Ink>
        {moi.weight_class && verrou && moi.weight_class_locked_until ? (
          <Ink size={12} weight="medium" color={lilas.texte}>
            {traduire('Verrouillée jusqu’au {0}', jourMois(new Date(moi.weight_class_locked_until)))}
          </Ink>
        ) : null}
      </Pressable>

      <Message texte={erreur} erreur />

      {lignes && lignes.length > 0 ? (
        <View style={{ gap: 8 }}>
          {lignes.map((l) => (
            <Ligne key={l.user_id} l={l} onSignaler={() => setSignalement({ cible: { type: 'ranking', id: l.user_id }, auteurId: l.user_id, pseudo: l.pseudo })} />
          ))}
        </View>
      ) : lignes ? (
        <Ink size={14} weight="medium" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 20, paddingVertical: 8 }}>
          {traduire('Personne encore ce mois ci dans ce classement. Ta semaine part une fois par jour, le classement se recalcule toutes les heures.')}
        </Ink>
      ) : null}

      <Ink size={12.5} weight="medium" color={c.textMuted} style={{ textAlign: 'center', lineHeight: 18 }}>
        {traduire('Points : 10 par jour d’entraînement, 1 par séance, 1 de plus si la séance vient d’une montre ou d’Apple Santé.')}
      </Ink>
      <BoutonTexte label={traduire('Ne plus apparaître en public')} danger onPress={() => void basculer(false)} disabled={occupe} />

      <Sheet visible={choix} onClose={() => setChoix(false)}>
        <View style={{ gap: 12, paddingBottom: 6 }}>
          <TeteCarte
            sticker="balance"
            teinte="lilas"
            titre={traduire('Ta catégorie de poids')}
            texte={verrou ? traduire('Ta catégorie est verrouillée 30 jours après chaque choix.') : traduire('Ton poids reste sur ton téléphone. Seule la catégorie part.')}
          />
          {CATEGORIES.map((k) => {
            const actuelle = moi.weight_class === k;
            const conseillee = proposee === k;
            return (
              <Pressable
                key={k}
                disabled={verrou || occupe || actuelle}
                onPress={() => choisir(k)}
                accessibilityRole="button"
                accessibilityState={{ selected: actuelle, disabled: verrou || actuelle }}
                style={({ pressed }) => ({
                  minHeight: 52,
                  borderRadius: 16,
                  paddingHorizontal: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: actuelle ? lilas.fond : pressed ? c.fillSoft : theme.isDark ? 'rgba(255,255,255,0.05)' : c.background,
                  opacity: verrou && !actuelle ? 0.45 : 1,
                })}
              >
                <Ink size={16} weight={actuelle ? 'black' : 'bold'} color={actuelle ? lilas.texte : c.ink}>
                  {nomCategorie(k)}
                </Ink>
                {actuelle ? (
                  <Pastille texte={traduire('la tienne')} fond={lilas.texte} couleur="#FFFFFF" />
                ) : conseillee ? (
                  <Pastille texte={traduire('d’après ta pesée')} fond={lilas.fond} couleur={lilas.texte} />
                ) : null}
              </Pressable>
            );
          })}
          <BoutonTexte label={traduire('Fermer')} onPress={() => setChoix(false)} />
        </View>
      </Sheet>
      <FeuilleSignaler ouvert={signalement} onClose={() => setSignalement(null)} onBloque={() => setRecharge((n) => n + 1)} />
    </Carte>
  );
}
