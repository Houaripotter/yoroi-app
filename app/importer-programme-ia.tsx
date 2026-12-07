/**
 * « Importer un programme de Claude ou ChatGPT » (7 décembre 2026). Tu colles la réponse de l'IA (celle de la
 * demande « Crée moi un programme », app/demander-ia.tsx) ; YOROI lit son bloc json (lib/v2/ia/programmeIA.ts),
 * rapproche chaque exercice de la bibliothèque, crée tes exercices inconnus (machinesPerso.ts) et enregistre un
 * programme perso, comme la reprise Hevy (enregistrerReprise.ts). Un aperçu d'abord ; rien n'est écrit avant
 * « Enregistrer ». Un texte mal formé donne un message clair, jamais un plantage. Tout reste sur le téléphone.
 */
import React, { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';
import { Ink } from '@/components/yoroi/v2/Ink';
import { fontStyle } from '@/components/yoroi/fonts';
import { Icon } from '@/components/yoroi/v2/seances/Icon';
import { CarreSticker } from '@/components/yoroi/v2/seances/kitA';
import { OMBRE_CARTE, ton, tonDuRang } from '@/components/yoroi/v2/seance/pastel';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { EXERCISE_LIBRARY } from '@/constants/exerciseLibrary';
import { reconnaitreHevy, MUSCLES_CHOIX } from '@/lib/v2/import/repriseHevy';
import { reconnaitreExo } from '@/lib/v2/import/vocabulaire';
import { ajouterExosAToi, autreProgrammeEnCours, enregistrerRoutine, muscleBibliotheque } from '@/lib/v2/import/enregistrerReprise';
import { chargerMachinesPerso } from '@/lib/v2/seances/machinesPerso';
import { nomFr } from '@/lib/v2/seance/rechercheExo';
import type { ExoCherchable } from '@/lib/v2/seance/rechercheExo';
import { niceGroup } from '@/lib/v2/seance/format';
import { choixFinal, dureeDe, exosACreer, lireProgrammeIA, musclesComplets, rapprocher, versProgrammePersoIA } from '@/lib/v2/ia/programmeIA';
import type { ExoLuIA, ProgrammeLuIA, Rapprochement } from '@/lib/v2/ia/programmeIA';
import { selectionAsync } from '@/lib/v2/vibrations';
import { logger } from '@/lib/security/logger';
import { traduire } from '@/lib/i18n/tr';

const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

let BIBLIO: ExoCherchable[] | null = null;
const biblio = (): ExoCherchable[] =>
  (BIBLIO ??= EXERCISE_LIBRARY.filter((e) => e.category === 'musculation' || e.unit === 'reps' || e.unit === 'time' || e.category === 'cardio').map((e, rang) => ({ name: e.name, autre: nomFr(e.name) !== e.name ? nomFr(e.name) : undefined, muscle: e.muscle, rang })));
const reconnaitre = (n: string) => reconnaitreHevy(n, (x) => reconnaitreExo(x, biblio()), biblio());

/** « 4 × 6 à 8, repos 2 min » */
function texteExo(e: ExoLuIA): string {
  const reps = e.repsMin === e.repsMax ? `${e.repsMin}` : traduire('{0} à {1}', e.repsMin, e.repsMax);
  const repos = e.reposSec >= 60 && e.reposSec % 60 === 0 ? traduire('{0} min', e.reposSec / 60) : traduire('{0} s', e.reposSec);
  return traduire('{0} × {1}{2}, repos {3}', e.series, reps, e.secondes ? ' s' : '', repos);
}

export default function ImporterProgrammeIAScreen() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [texte, setTexte] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [prog, setProg] = useState<ProgrammeLuIA | null>(null);
  const [liste, setListe] = useState<Rapprochement[]>([]);
  const [gardeNom, setGardeNom] = useState<Set<string>>(new Set());
  const [muscles, setMuscles] = useState<Record<string, string>>({});
  const [nom, setNom] = useState('');
  const [autre, setAutre] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  const coller = async () => {
    try {
      const t = await Clipboard.getStringAsync();
      if (t) setTexte(t);
      else setErreur(traduire('Le presse papiers est vide. Copie d’abord la réponse de l’IA.'));
    } catch (e) {
      logger.warn('[ImportIA] coller', e);
    }
  };

  const lire = async () => {
    setErreur(null);
    const r = lireProgrammeIA(texte);
    if (!r.ok) {
      setProg(null);
      setErreur(r.erreur);
      return;
    }
    try {
      const machines = await chargerMachinesPerso().catch(() => []);
      setListe(rapprocher(r.programme, reconnaitre, machines, muscleBibliotheque));
      setAutre(await autreProgrammeEnCours().catch(() => null));
    } catch (e) {
      logger.warn('[ImportIA] rapprochement', e);
      setListe(rapprocher(r.programme, reconnaitre, [], muscleBibliotheque));
    }
    setGardeNom(new Set());
    setMuscles({});
    setNom(r.programme.nom);
    setProg(r.programme);
  };

  const final = liste.map((r) => choixFinal(r, gardeNom, muscles));
  const pret = !!prog && musclesComplets(final);

  const enregistrer = async (suivre: boolean): Promise<boolean> => {
    if (!prog || !pret || enCours) return false;
    setEnCours(true);
    try {
      const pp = versProgrammePersoIA(prog, final, { nom });
      if (!pp) {
        setErreur(traduire('Le programme est vide.'));
        return false;
      }
      const nouveaux = exosACreer(final);
      if (nouveaux.length) await ajouterExosAToi(nouveaux);
      const sauve = await enregistrerRoutine(pp, { suivre });
      if (!sauve) {
        setErreur(traduire('Le programme n’a pas pu être enregistré. Réessaie.'));
        return false;
      }
      setTimeout(() => router.replace('/coach' as never), 900);
      return true;
    } catch (e) {
      logger.warn('[ImportIA] enregistrement', e);
      setErreur(traduire('Le programme n’a pas pu être enregistré. Réessaie.'));
      return false;
    } finally {
      setEnCours(false);
    }
  };

  const puce = (cle: string, libelle: string, on: boolean, faire: () => void) => (
    <Pressable
      key={cle}
      onPress={() => { selectionAsync().catch(() => {}); faire(); }}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 12, borderRadius: 14, justifyContent: 'center', backgroundColor: on ? c.primary : pressed ? c.fillSubtle : c.background, borderWidth: 2, borderColor: on ? c.accentText : 'transparent' })}
    >
      <Ink size={13} weight="extraBold" color={on ? c.onPrimary : c.ink}>{libelle}</Ink>
    </Pressable>
  );

  const titre = (t: string) => <Ink size={14} weight="black" color={c.textSecondary} style={{ marginTop: 8 }}>{t}</Ink>;
  const carte = { borderRadius: 22, backgroundColor: c.surface, padding: 14, ...OMBRE_CARTE };
  const parSaisi = new Map(final.map((r) => [r.saisi, r]));
  const duree = prog ? dureeDe(prog.semaines) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 18, paddingBottom: insets.bottom + 40, gap: 12 }} showsVerticalScrollIndicator={false}>
        <Pressable
          onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/coach' as never); }}
          accessibilityRole="button"
          accessibilityLabel={traduire('Retour')}
          style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}
        >
          <Icon name="chevronLeft" size={18} color={c.ink} />
        </Pressable>

        <View style={{ alignItems: 'center', gap: 8 }}>
          <CarreSticker nom="carnet" teinte="bleu" taille={72} />
          <Ink size={26} weight="black" tight style={{ textAlign: 'center' }} accessibilityRole="header">{traduire('Importer un programme de Claude ou ChatGPT')}</Ink>
          <Ink size={14} weight="bold" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 20 }}>{traduire('Colle la réponse de l’IA en entier. YOROI y trouve le programme et te le montre avant de l’enregistrer.')}</Ink>
        </View>

        {!prog ? (
          <>
            <TextInput
              value={texte}
              onChangeText={(t) => { setTexte(t); setErreur(null); }}
              multiline
              placeholder={traduire('Colle ici la réponse de Claude ou ChatGPT')}
              placeholderTextColor={c.textMuted}
              accessibilityLabel={traduire('Réponse de l’IA')}
              textAlignVertical="top"
              style={[fontStyle('medium'), { minHeight: 180, maxHeight: 320, borderRadius: 18, padding: 14, fontSize: 13.5, color: c.ink, backgroundColor: c.surface, ...OMBRE_CARTE }]}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={() => { void coller(); }}
                accessibilityRole="button"
                style={({ pressed }) => ({ flex: 1, minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSubtle : c.surface, ...OMBRE_CARTE })}
              >
                <Ink size={14} weight="extraBold" color={c.accentText}>{traduire('Coller')}</Ink>
              </Pressable>
              {texte ? (
                <Pressable
                  onPress={() => { setTexte(''); setErreur(null); }}
                  accessibilityRole="button"
                  style={({ pressed }) => ({ flex: 1, minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSubtle : c.surface, ...OMBRE_CARTE })}
                >
                  <Ink size={14} weight="extraBold" color={c.textSecondary}>{traduire('Effacer')}</Ink>
                </Pressable>
              ) : null}
            </View>
            {erreur ? <Ink size={13.5} weight="bold" color={c.danger} style={{ textAlign: 'center', lineHeight: 19 }}>{erreur}</Ink> : null}
            <BoutonPrincipal label={traduire('Lire le programme')} disabled={!texte.trim()} onPress={() => { void lire(); }} lignes={1} />
            <Pressable onPress={() => router.push('/demander-ia' as never)} accessibilityRole="button" style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Ink size={13} weight="extraBold" color={c.accentText} style={{ textAlign: 'center' }}>{traduire('Pas encore de réponse ? Prépare ta demande')}</Ink>
            </Pressable>
          </>
        ) : (
          <>
            {titre(traduire('Son nom'))}
            <TextInput
              value={nom}
              onChangeText={(t) => setNom(t.slice(0, 40))}
              placeholder={traduire('Programme de l’IA')}
              placeholderTextColor={c.textMuted}
              accessibilityLabel={traduire('Nom du programme')}
              style={[fontStyle('bold'), { height: 54, borderRadius: 18, paddingHorizontal: 16, fontSize: 16, color: c.ink, backgroundColor: c.surface, ...OMBRE_CARTE }]}
            />
            <Ink size={12.5} weight="bold" color={c.textMuted}>
              {duree ? traduire('Sur {0} semaines, ta semaine type se répète.', duree) : traduire('Sans fin : ta semaine type se répète.')}
            </Ink>

            {prog.avertissements.length ? (
              <View style={{ padding: 12, borderRadius: 16, backgroundColor: ton('creme').fond, gap: 4 }}>
                {prog.avertissements.map((a, i) => <Ink key={i} size={12.5} weight="bold" color={ton('creme').encre}>{a}</Ink>)}
              </View>
            ) : null}

            {titre(traduire('Ta semaine'))}
            {prog.jours.map((j, ji) => (
              <View key={j.jour} style={[carte, { gap: 8 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: tonDuRang(ji).fond }}>
                    <Ink size={12} weight="black" color={tonDuRang(ji).encre}>{traduire(JOURS[j.jour])}</Ink>
                  </View>
                  <Ink size={15.5} weight="black" color={c.ink} style={{ flex: 1 }}>{j.titre}</Ink>
                </View>
                {j.exos.map((e, i) => {
                  const r = parSaisi.get(e.saisi);
                  return (
                    <View key={`${e.saisi}${i}`} style={{ gap: 1 }}>
                      <Ink size={14} weight="extraBold" color={c.ink}>{traduire(nomFr(r?.nom ?? e.saisi))}</Ink>
                      <Ink size={12.5} weight="bold" color={c.textSecondary}>{texteExo(e)}</Ink>
                      {e.note ? <Ink size={12} color={c.textMuted}>{e.note}</Ink> : null}
                    </View>
                  );
                })}
              </View>
            ))}

            {titre(traduire('Les exercices'))}
            <View style={[carte, { gap: 0, paddingVertical: 4 }]}>
              {liste.map((r0, i) => {
                const r = choixFinal(r0, gardeNom, muscles);
                const garde = gardeNom.has(r0.saisi);
                const memeNom = nomFr(r0.nom) === r0.saisi || r0.nom === r0.saisi;
                return (
                  <View key={r0.saisi} style={{ paddingVertical: 10, gap: 6, borderTopWidth: i ? 1 : 0, borderColor: c.border }}>
                    <Ink size={14} weight="extraBold" color={c.ink}>{r0.saisi}</Ink>
                    {r0.source === 'bibliotheque' ? (
                      <>
                        <Ink size={12.5} weight="bold" color={c.textSecondary}>
                          {garde ? traduire('Gardé comme exercice à toi') : memeNom ? traduire('Dans la bibliothèque YOROI') : traduire('Relié à « {0} »', traduire(nomFr(r0.nom)))}
                        </Ink>
                        {!memeNom ? (
                          <View style={{ flexDirection: 'row' }}>
                            {puce(`g${r0.saisi}`, traduire('Garder le nom de l’IA'), garde, () => setGardeNom((s) => { const n = new Set(s); if (garde) n.delete(r0.saisi); else n.add(r0.saisi); return n; }))}
                          </View>
                        ) : null}
                      </>
                    ) : r0.source === 'a_toi' ? (
                      <Ink size={12.5} weight="bold" color={c.textSecondary}>{traduire('Déjà dans tes exercices')}</Ink>
                    ) : (
                      <Ink size={12.5} weight="bold" color={c.textSecondary}>{traduire('Nouvel exercice à toi, créé à l’enregistrement')}</Ink>
                    )}
                    {r.source === 'nouveau' && !r0.muscle ? (
                      <>
                        <Ink size={12.5} weight="black" color={c.danger}>{traduire('Quel muscle ?')}</Ink>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                          {MUSCLES_CHOIX.map((m) => puce(`${r0.saisi}${m}`, traduire(niceGroup(m)), muscles[r0.saisi] === m, () => setMuscles((x) => ({ ...x, [r0.saisi]: m }))))}
                        </View>
                      </>
                    ) : null}
                  </View>
                );
              })}
            </View>

            {erreur ? <Ink size={13.5} weight="bold" color={c.danger} style={{ textAlign: 'center' }}>{erreur}</Ink> : null}
            {!pret ? <Ink size={12.5} weight="bold" color={c.textMuted} style={{ textAlign: 'center' }}>{traduire('Choisis le muscle des nouveaux exercices pour enregistrer.')}</Ink> : null}
            <BoutonPrincipal label={traduire('Enregistrer et le suivre')} confirmer={traduire('Programme enregistré')} disabled={!pret} loading={enCours} onPress={() => enregistrer(true)} lignes={1} />
            {autre ? <Ink size={12} color={c.textMuted} style={{ textAlign: 'center', marginTop: -4 }}>{traduire('Il devient ton programme en cours, à la place de l’actuel.')}</Ink> : null}
            <Pressable
              onPress={() => { void enregistrer(false); }}
              disabled={!pret || enCours}
              accessibilityRole="button"
              style={({ pressed }) => ({ minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSubtle : c.surface, opacity: pret ? 1 : 0.5, ...OMBRE_CARTE })}
            >
              <Ink size={14} weight="extraBold" color={c.ink}>{traduire('Garder dans Mes programmes')}</Ink>
            </Pressable>
            <Pressable onPress={() => { setProg(null); setErreur(null); }} accessibilityRole="button" style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Ink size={13} weight="extraBold" color={c.accentText}>{traduire('Coller un autre texte')}</Ink>
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  );
}
