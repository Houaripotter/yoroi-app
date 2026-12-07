/**
 * « Demander à Claude ou ChatGPT » (7 décembre 2026, d'après l'écran Intégrations de Hevy).
 * Hevy branche un connecteur en ligne qui lit ton compte. YOROI reste sur ton téléphone : cet écran prépare un
 * résumé texte de ton entraînement (lib/v2/ia/resumeIA.ts), tu choisis ce qui est inclus, puis tu le copies ou le
 * partages toi même dans l'IA de ton choix. Rien ne part sans ton geste, aucune donnée dans les adresses ouvertes.
 * Le retour (un programme créé par l'IA) s'importe dans app/importer-programme-ia.tsx.
 * Ouvert depuis le Coach (app/coach.tsx) et Mes données (app/settings/donnees.tsx).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter, Pressable, ScrollView, Share, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Icon } from '@/components/yoroi/v2/seances/Icon';
import type { IconName } from '@/components/yoroi/v2/seances/Icon';
import { CarreSticker } from '@/components/yoroi/v2/seances/kitA';
import { OMBRE_CARTE, ton } from '@/components/yoroi/v2/seance/pastel';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { useUnitePoids } from '@/components/yoroi/v2/espace/reglages/prefs';
import { getAllWeights, getTrainings } from '@/lib/database';
import type { Training } from '@/lib/database';
import { getSportName } from '@/lib/sports';
import { getEspace } from '@/lib/v2/espace';
import { profilCoachDe } from '@/lib/v2/programmes/profilCoach';
import { OBJECTIFS_CHOIX } from '@/lib/v2/programmes/choix';
import { EXPERIENCES } from '@/lib/v2/programmes/guide';
import { chargerProgrammesPerso } from '@/lib/v2/programmes/monProgramme';
import { chargerProgrammeActif, libelleSemaine } from '@/lib/v2/programmes/suivi';
import { programmeParId } from '@/lib/v2/programmes/catalogue';
import { nomFr } from '@/lib/v2/seance/rechercheExo';
import { CHOIX_PAR_DEFAUT, DEMANDES, LIENS_IA, fabriquerResume, libelleDemande, texteAEnvoyer } from '@/lib/v2/ia/resumeIA';
import type { ChoixResume, IdDemande, IdIA, PeseeResume, ProfilResume, ProgrammeResume } from '@/lib/v2/ia/resumeIA';
import { safeOpenURL } from '@/lib/security/validators';
import { selectionAsync, notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { logger } from '@/lib/security/logger';
import { traduire } from '@/lib/i18n/tr';

type Donnees = { trainings: Training[]; profil: ProfilResume | null; programme: ProgrammeResume | null; pesees: PeseeResume[] };

async function chargerDonnees(): Promise<Donnees> {
  const [trainings, espace, pesees] = await Promise.all([
    getTrainings().catch(() => [] as Training[]),
    getEspace().catch(() => null),
    getAllWeights().catch(() => []),
  ]);
  let profil: ProfilResume | null = null;
  if (espace) {
    const p = profilCoachDe(espace);
    profil = {
      objectifs: p.objectifs.map((o) => traduire(OBJECTIFS_CHOIX.find((x) => x.key === o)?.label ?? o)),
      experience: p.experience ? traduire(EXPERIENCES.find((x) => x.key === p.experience)?.label ?? '') || null : null,
      sports: (espace.sportsFavoris ?? []).map((s) => getSportName(s)),
      jours: p.jours,
      tempsSeance: p.temps ?? null,
    };
  }
  let programme: ProgrammeResume | null = null;
  try {
    // tes programmes à toi rejoignent le registre avant de chercher le programme en cours
    await chargerProgrammesPerso().catch(() => []);
    const actif = await chargerProgrammeActif();
    const prog = actif ? programmeParId(actif.id) : undefined;
    if (actif && prog) {
      const l = libelleSemaine(actif, prog);
      const ou = traduire(l.gabarit, ...l.valeurs);
      programme = {
        titre: traduire(prog.titre),
        ou: ou.charAt(0).toUpperCase() + ou.slice(1),
        seances: prog.jours.filter((j) => j.exos.length).map((j) => ({ titre: traduire(j.titre), exos: j.exos })),
      };
    }
  } catch (e) {
    logger.warn('[DemanderIA] programme non lu', e);
  }
  return { trainings, profil, programme, pesees: pesees.map((w) => ({ date: w.date, weight: w.weight, fat_percent: w.fat_percent ?? null })) };
}

// 7 décembre 2026 (relecture) : chaque libellé est écrit en toutes lettres dans son appel à traduire, la seule forme
// que l'outil des langues (scripts/i18n/langues.py) sait trouver ; un libellé passé en variable n'était jamais
// proposé à la traduction.
const CASES: { cle: keyof Omit<ChoixResume, 'semaines'>; libelle: () => string; sous: () => string; sante?: boolean }[] = [
  { cle: 'profil', libelle: () => traduire('Mon profil'), sous: () => traduire('Objectif, expérience, sports, jours') },
  { cle: 'seances', libelle: () => traduire('Mes séances'), sous: () => traduire('Exercices, charges et répétitions') },
  { cle: 'records', libelle: () => traduire('Mes records'), sous: () => traduire('Ta meilleure série par exercice') },
  { cle: 'programme', libelle: () => traduire('Mon programme'), sous: () => traduire('Celui que tu suis en ce moment') },
  { cle: 'pesees', libelle: () => traduire('Mes pesées'), sous: () => traduire('Poids et masse grasse'), sante: true },
  { cle: 'cardio', libelle: () => traduire('Cœur et calories'), sous: () => traduire('Fréquence cardiaque et calories des séances'), sante: true },
];

export default function DemanderIAScreen() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const unite = useUnitePoids();
  const [donnees, setDonnees] = useState<Donnees | null>(null);
  const [choix, setChoix] = useState<ChoixResume>(CHOIX_PAR_DEFAUT);
  const [demande, setDemande] = useState<IdDemande>('analyse');
  const [toutVoir, setToutVoir] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  // chargé une fois ; une séance ou une pesée ajoutée ailleurs le met à jour
  useEffect(() => {
    let vivant = true;
    const charger = () => chargerDonnees().then((d) => { if (vivant) setDonnees(d); }).catch((e) => logger.warn('[DemanderIA] chargement', e));
    charger();
    const sub = DeviceEventEmitter.addListener('YOROI_DATA_CHANGED', charger);
    return () => { vivant = false; sub.remove(); };
  }, []);

  const texte = useMemo(() => {
    if (!donnees) return '';
    const resume = fabriquerResume({ ...donnees, unite, maintenant: new Date(), nomSport: getSportName, nomExo: (n) => traduire(nomFr(n)) }, choix);
    return texteAEnvoyer(demande, resume, choix.semaines);
  }, [donnees, choix, demande, unite]);

  const lignes = texte.split('\n');
  const apercu = toutVoir || lignes.length <= 14 ? texte : `${lignes.slice(0, 14).join('\n')}\n…`;

  const dire = (t: string) => {
    setInfo(t);
    notificationAsync(NotificationFeedbackType.Success).catch(() => {});
  };

  const copier = async (): Promise<boolean> => {
    try {
      await Clipboard.setStringAsync(texte);
      return true;
    } catch (e) {
      logger.warn('[DemanderIA] copie', e);
      setInfo(traduire('La copie n’a pas marché. Essaie Partager.'));
      return false;
    }
  };

  const partager = async () => {
    try {
      await Share.share({ message: texte });
    } catch (e) {
      logger.warn('[DemanderIA] partage', e);
    }
  };

  const ouvrir = async (ia: IdIA) => {
    if (!(await copier())) return;
    const ok = await safeOpenURL(LIENS_IA[ia]);
    dire(ok ? traduire('Le texte est copié : colle le dans la conversation.') : traduire('Le texte est copié, mais le lien ne s’ouvre pas. Ouvre l’app toi même et colle le.'));
  };

  const basculer = (cle: keyof Omit<ChoixResume, 'semaines'>) => {
    selectionAsync().catch(() => {});
    setChoix((x) => ({ ...x, [cle]: !x[cle] }));
  };

  const puce = (cle: string, libelle: string, on: boolean, faire: () => void) => (
    <Pressable
      key={cle}
      onPress={() => { selectionAsync().catch(() => {}); faire(); }}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, justifyContent: 'center', backgroundColor: on ? c.primary : pressed ? c.fillSubtle : c.surface, borderWidth: 2, borderColor: on ? c.accentText : 'transparent', ...OMBRE_CARTE })}
    >
      <Ink size={13.5} weight="extraBold" color={on ? c.onPrimary : c.ink}>{libelle}</Ink>
    </Pressable>
  );

  const boutonSecondaire = (cle: string, icone: IconName, libelle: string, faire: () => void) => (
    <Pressable
      key={cle}
      onPress={faire}
      disabled={!texte}
      accessibilityRole="button"
      accessibilityLabel={libelle}
      style={({ pressed }) => ({ flex: 1, minHeight: 52, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: pressed ? c.fillSubtle : c.surface, opacity: texte ? 1 : 0.5, ...OMBRE_CARTE })}
    >
      <Icon name={icone} size={17} color={c.accentText} strokeWidth={2.4} />
      <Ink size={14} weight="extraBold" color={c.ink}>{libelle}</Ink>
    </Pressable>
  );

  const titre = (t: string) => <Ink size={14} weight="black" color={c.textSecondary} style={{ marginTop: 8 }}>{t}</Ink>;

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 18, paddingBottom: insets.bottom + 40, gap: 12 }} showsVerticalScrollIndicator={false}>
        <Pressable
          onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/coach' as never); }}
          accessibilityRole="button"
          accessibilityLabel={traduire('Retour')}
          style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}
        >
          <Icon name="chevronLeft" size={18} color={c.ink} />
        </Pressable>

        <View style={{ alignItems: 'center', gap: 8 }}>
          <CarreSticker nom="cerveau" teinte="lilas" taille={72} />
          <Ink size={26} weight="black" tight style={{ textAlign: 'center' }} accessibilityRole="header">{traduire('Demander à Claude ou ChatGPT')}</Ink>
          <Ink size={14} weight="bold" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 20 }}>{traduire('YOROI prépare le résumé de ton entraînement. Tu le colles dans l’IA de ton choix.')}</Ink>
        </View>

        {/* la promesse, en une phrase, bien visible */}
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 14, borderRadius: 18, backgroundColor: ton('menthe').fond }}>
          <CarreSticker nom="donnees_telephone" teinte="menthe" taille={40} />
          <Ink size={13.5} weight="bold" color={ton('menthe').encre} style={{ flex: 1, lineHeight: 19 }}>{traduire('Rien ne part tout seul : le texte quitte ton téléphone seulement quand tu le copies ou le partages toi même.')}</Ink>
        </View>

        {titre(traduire('Ta demande'))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {DEMANDES.map((d) => puce(d.id, d.id === 'analyse' ? traduire('Analyse mes {0} dernières semaines', choix.semaines) : libelleDemande(d.id), demande === d.id, () => setDemande(d.id)))}
        </View>

        {titre(traduire('Sur combien de temps'))}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {([4, 8] as const).map((n) => puce(`s${n}`, traduire('{0} semaines', n), choix.semaines === n, () => setChoix((x) => ({ ...x, semaines: n }))))}
        </View>

        {titre(traduire('Ce qui est inclus'))}
        <View style={{ borderRadius: 22, backgroundColor: c.surface, paddingHorizontal: 14, ...OMBRE_CARTE }}>
          {CASES.map((k, i) => {
            const on = choix[k.cle];
            return (
              <Pressable
                key={k.cle}
                onPress={() => basculer(k.cle)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={k.libelle()}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderColor: c.border, opacity: pressed ? 0.75 : 1 })}
              >
                <View style={{ width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: on ? c.accentText : c.border, backgroundColor: on ? c.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <Icon name="check" size={15} color={c.onPrimary} strokeWidth={3} /> : null}
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                  <Ink size={15} weight="extraBold" color={c.ink}>{k.libelle()}</Ink>
                  <Ink size={12.5} weight="bold" color={c.textMuted}>{k.sous()}</Ink>
                </View>
                {k.sante ? (
                  <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: ton('peche').fond }}>
                    <Ink size={11} weight="black" color={ton('peche').encre}>{traduire('Santé')}</Ink>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>

        {titre(traduire('Le texte'))}
        <Pressable
          onPress={() => setToutVoir((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={toutVoir ? traduire('Voir moins') : traduire('Voir tout le texte')}
          style={{ borderRadius: 18, backgroundColor: c.surface, padding: 14, gap: 8, ...OMBRE_CARTE }}
        >
          <Ink size={12.5} color={c.ink} style={{ lineHeight: 18 }} selectable>{donnees ? apercu : traduire('Préparation…')}</Ink>
          {lignes.length > 14 ? <Ink size={13} weight="extraBold" color={c.accentText}>{toutVoir ? traduire('Voir moins') : traduire('Voir tout le texte')}</Ink> : null}
        </Pressable>

        <BoutonPrincipal label={traduire('Copier le texte')} confirmer={traduire('Copié')} disabled={!texte} onPress={() => copier()} lignes={1} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {boutonSecondaire('partager', 'share', traduire('Partager'), () => { void partager(); })}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {boutonSecondaire('claude', 'link', traduire('Ouvrir Claude'), () => { void ouvrir('claude'); })}
          {boutonSecondaire('chatgpt', 'link', traduire('Ouvrir ChatGPT'), () => { void ouvrir('chatgpt'); })}
        </View>
        {info ? <Ink size={13} weight="bold" color={c.textSecondary} style={{ textAlign: 'center' }}>{info}</Ink> : null}
        <Ink size={12} color={c.textMuted} style={{ textAlign: 'center', lineHeight: 17 }}>{traduire('« Ouvrir » copie le texte puis ouvre l’app si elle est installée, sinon le site. Il te reste à coller.')}</Ink>

        {/* le retour : un programme créé par l'IA */}
        <Pressable
          onPress={() => router.push('/importer-programme-ia' as never)}
          accessibilityRole="button"
          accessibilityLabel={traduire('Importer un programme de Claude ou ChatGPT')}
          style={({ pressed }) => ({ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, minHeight: 72, borderRadius: 24, backgroundColor: c.surface, transform: [{ scale: pressed ? 0.98 : 1 }], ...OMBRE_CARTE })}
        >
          <CarreSticker nom="carnet" teinte="bleu" taille={48} />
          <View style={{ flex: 1, gap: 2 }}>
            <Ink size={15.5} weight="black" color={c.ink}>{traduire('Importer un programme de Claude ou ChatGPT')}</Ink>
            <Ink size={12.5} weight="bold" color={c.textSecondary}>{traduire('Colle sa réponse : YOROI en fait ton programme')}</Ink>
          </View>
          <Icon name="chevron" size={16} color={c.textMuted} />
        </Pressable>
      </ScrollView>
    </View>
  );
}
