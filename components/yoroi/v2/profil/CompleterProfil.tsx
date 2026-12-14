/**
 * Carte « Complète ton profil en 30 secondes » de l'Accueil (5 décembre 2026, agent 4 de la nuit).
 * Houari : le coach doit pouvoir conseiller selon ton objectif (perdre du gras, prendre du muscle, force,
 * recomposition...), et les utilisateurs déjà inscrits sont questionnés à la prochaine ouverture s'il manque des infos.
 *
 * - Ne pose QUE ce qui manque (lib/v2/profil/manques.ts), une question par écran, gros boutons avec sticker, un toucher
 *   enregistre et passe à la suivante. « Plus tard » à chaque écran.
 * - Enregistre là où l'app range déjà ces infos, rien de neuf à côté :
 *     objectif : espace.objectifs (+ espace.objectifsCoach pour la force), profile.weight_goal, réglages goal ;
 *     expérience, temps par séance : espace.experience, espace.tempsSeance (champs optionnels ajoutés à l'espace) ;
 *     séances par semaine : espace.objectifSemaine (marqué choisi) ; lieu : ton matériel (yoroi_materiel_v1) ;
 *     sport : espace.sportsFavoris ; sexe : réglages gender (+ profile.avatar_gender s'il est vide) ;
 *     âge : réglages trancheAge (jamais l'âge exact, comme l'onboarding) ; taille : profile.height_cm et réglages height.
 * - Émet YOROI_PROFILE_CHANGED après chaque réponse.
 * - Jamais en démo. « Plus tard » la cache, et elle ne revient pas avant 3 jours (yoroi_completer_profil_v1).
 * - Une seule carte d'invitation à la fois : l'Accueil la montre à la place de la carte du corps, après
 *   « Tu viens d'une autre app ? » (app/(tabs)/index.tsx).
 */
import React, { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, Image, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ink } from '@/components/yoroi/v2/Ink';
import { paletteSombre } from '@/components/yoroi/livePalette';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { CarteInvitation, BLEU_ACTION, TRAITS } from '@/components/yoroi/v2/accueil/CarteInvitation';
import { P, tap } from '@/components/yoroi/v2/accueil/kit';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { getProfile, saveProfile } from '@/lib/database';
import type { Profile } from '@/lib/database';
import { getUserSettings, saveUserSettings } from '@/lib/storage';
import { ESPACE_CHANGED_EVENT, getEspace, saveEspace } from '@/lib/v2/espace';
import { chargerMateriel, chargerProgrammeActif, enregistrerMateriel, materielDuLieu, PROGRAMME_CHANGED_EVENT } from '@/lib/v2/programmes/suivi';
import { demoActive } from '@/lib/v2/demo/garde';
import { DATA_CHANGED_EVENT } from '@/lib/v2/useWeightData';
import { carteVisible, genreVersReglages, manques, reponseObjectif, TAILLE_DEPART, TAILLE_MAX, TAILLE_MIN, tailleValide } from '@/lib/v2/profil/manques';
import type { ChoixObjectif, Question } from '@/lib/v2/profil/manques';
import { aTraduire } from '@/lib/i18n/marqueur';

const CLE = 'yoroi_completer_profil_v1';
export const PROFILE_CHANGED_EVENT = 'YOROI_PROFILE_CHANGED';

/* ------------------------------------------------------------------------------------------------
 * Lecture : ce qui manque, et si la carte doit se montrer
 * ---------------------------------------------------------------------------------------------- */

async function lireManques(): Promise<Question[]> {
  const [espace, profil, reglages, materiel, actif] = await Promise.all([
    getEspace(),
    getProfile().catch(() => null),
    getUserSettings().catch(() => null),
    chargerMateriel().catch(() => null),
    chargerProgrammeActif().catch(() => null),
  ]);
  return manques({
    objectifs: espace.objectifs,
    objectifsCoach: espace.objectifsCoach,
    weightGoal: profil?.weight_goal ?? null,
    experience: espace.experience,
    rythmeChoisi: espace.objectifChoisi === true,
    joursSemaine: espace.joursSemaine,
    tempsSeance: espace.tempsSeance,
    programmeActif: !!actif,
    materiel,
    sports: espace.sportsFavoris,
    genreReglages: reglages?.gender ?? null,
    genreProfil: profil?.avatar_gender ?? null,
    trancheAge: reglages?.trancheAge ?? null,
    naissance: profil?.birth_date ?? null,
    age: profil?.age ?? null,
    tailleProfil: profil?.height_cm ?? null,
    tailleReglages: reglages?.height ?? null,
  });
}

async function lirePlusTard(): Promise<string | null> {
  try {
    const raw = await AsyncStorage.getItem(CLE);
    const v = raw ? JSON.parse(raw) : null;
    return v && typeof v.plusTardLe === 'string' ? v.plusTardLe : null;
  } catch {
    return null;
  }
}

export function useCompleterProfil() {
  const [etat, setEtat] = useState<{ manques: Question[]; demo: boolean; plusTardLe: string | null } | null>(null);
  // les questions sont figées au premier toucher : la carte reste jusqu'au bout même si la liste change
  const [enCours, setEnCours] = useState<Question[] | null>(null);
  const [cachee, setCachee] = useState(false);

  const relire = useCallback(async () => {
    try {
      const [m, demo, plusTardLe] = await Promise.all([
        lireManques(),
        demoActive().catch(() => true),
        lirePlusTard(),
      ]);
      setEtat({ manques: m, demo, plusTardLe });
    } catch (e) {
      logger.warn('[Accueil] complete ton profil : lecture impossible', e);
      setEtat(null);
    }
  }, []);

  useEffect(() => {
    void relire();
    const subs = [DATA_CHANGED_EVENT, ESPACE_CHANGED_EVENT, PROFILE_CHANGED_EVENT, PROGRAMME_CHANGED_EVENT, 'YOROI_DEMO_CHANGED'].map((ev) =>
      DeviceEventEmitter.addListener(ev, () => void relire()),
    );
    return () => subs.forEach((s) => s.remove());
  }, [relire]);

  const plusTard = useCallback(async () => {
    setCachee(true);
    setEnCours(null);
    try {
      await AsyncStorage.setItem(CLE, JSON.stringify({ plusTardLe: new Date().toISOString() }));
    } catch (e) {
      logger.warn('[Accueil] complete ton profil : plus tard non enregistre', e);
    }
  }, []);

  const demarrer = useCallback(() => {
    if (etat) setEnCours([...etat.manques]);
  }, [etat]);

  const fermer = useCallback(() => {
    setCachee(true);
    setEnCours(null);
  }, []);

  const visible = !cachee && (enCours !== null || (!!etat && carteVisible({ manques: etat.manques, demo: etat.demo, plusTardLe: etat.plusTardLe, maintenant: new Date() })));
  return { visible, manques: etat?.manques ?? [], enCours, demarrer, plusTard, fermer };
}

type Controle = ReturnType<typeof useCompleterProfil>;

/* ------------------------------------------------------------------------------------------------
 * Écriture : chaque réponse va là où l'app la range déjà
 * ---------------------------------------------------------------------------------------------- */

/** Le profil SQLite, complété sans rien effacer (saveProfile remplace toute la ligne : on part toujours de la ligne lue) */
async function completerProfilSql(patch: Partial<Profile>): Promise<void> {
  const base = await getProfile();
  if (!base) return;
  await saveProfile({ ...base, ...patch });
}

type Reponse =
  | { q: 'objectif'; v: ChoixObjectif }
  | { q: 'experience'; v: 'jamais' | 'longtemps' | 'videos' | 'regulier' }
  | { q: 'jours'; v: number }
  | { q: 'temps'; v: 30 | 45 | 60 | 75 }
  | { q: 'lieu'; v: 'salle' | 'halteres' | 'maison' }
  | { q: 'sport'; v: string }
  | { q: 'sexe'; v: 'homme' | 'femme' | 'neutre' }
  | { q: 'age'; v: string }
  | { q: 'taille'; v: number };

export async function enregistrerReponse(r: Reponse): Promise<void> {
  switch (r.q) {
    case 'objectif': {
      const o = reponseObjectif(r.v);
      const e = await getEspace();
      await saveEspace({
        ...(o.objectifs.length ? { objectifs: o.objectifs } : {}),
        ...(o.objectifsCoach.length ? { objectifsCoach: Array.from(new Set([...(e.objectifsCoach ?? []), ...o.objectifsCoach])) } : {}),
      });
      if (o.weightGoal) {
        await completerProfilSql({ weight_goal: o.weightGoal });
        await saveUserSettings({ goal: o.weightGoal });
      }
      break;
    }
    case 'experience':
      await saveEspace({ experience: r.v });
      break;
    case 'jours':
      // le nombre de séances visé ; objectifChoisi est posé par saveEspace
      await saveEspace({ objectifSemaine: Math.max(1, Math.min(7, Math.round(r.v))) });
      break;
    case 'temps':
      await saveEspace({ tempsSeance: r.v });
      break;
    case 'lieu':
      await enregistrerMateriel(materielDuLieu(r.v));
      break;
    case 'sport': {
      const e = await getEspace();
      await saveEspace({ sportsFavoris: Array.from(new Set([r.v, ...(e.sportsFavoris ?? [])])) });
      break;
    }
    case 'sexe': {
      await saveUserSettings({ gender: genreVersReglages(r.v) });
      const g = r.v;
      if (g !== 'neutre') {
        const base = await getProfile();
        if (base && !base.avatar_gender) await saveProfile({ ...base, avatar_gender: g });
      }
      break;
    }
    case 'age':
      await saveUserSettings({ trancheAge: r.v });
      break;
    case 'taille':
      if (!tailleValide(r.v)) return;
      await completerProfilSql({ height_cm: r.v });
      await saveUserSettings({ height: r.v });
      break;
  }
  DeviceEventEmitter.emit(PROFILE_CHANGED_EVENT);
}

/* ------------------------------------------------------------------------------------------------
 * Les questions
 * ---------------------------------------------------------------------------------------------- */

type Option = { cle: string; libelle: string; sticker?: NomSticker; reponse: Reponse };

function questionDe(q: Question): { titre: string; texte: string; options: Option[] } {
  switch (q) {
    case 'objectif':
      return {
        titre: traduire('Ton objectif principal ?'),
        texte: traduire('Ton coach choisit ton programme avec ça.'),
        options: [
          { cle: 'gras', libelle: traduire('Perdre du gras'), sticker: 'perte', reponse: { q, v: 'gras' } },
          { cle: 'muscle', libelle: traduire('Prendre du muscle'), sticker: 'muscle', reponse: { q, v: 'muscle' } },
          { cle: 'recompo', libelle: traduire('Les deux à la fois'), sticker: 'seche', reponse: { q, v: 'recompo' } },
          { cle: 'force', libelle: traduire('Gagner en force'), sticker: 'force', reponse: { q, v: 'force' } },
          { cle: 'combat', libelle: traduire('Performer en combat'), sticker: 'combat', reponse: { q, v: 'combat' } },
          { cle: 'sante', libelle: traduire('Rester en forme'), sticker: 'coeur', reponse: { q, v: 'sante' } },
        ],
      };
    case 'experience':
      return {
        titre: traduire('Tu t’es déjà entraîné ?'),
        texte: traduire('Pour choisir tes charges et tes exercices.'),
        options: [
          { cle: 'jamais', libelle: traduire('Jamais'), sticker: 'debuter', reponse: { q, v: 'jamais' } },
          { cle: 'longtemps', libelle: traduire('Il y a longtemps'), sticker: 'sablier', reponse: { q, v: 'longtemps' } },
          { cle: 'videos', libelle: traduire('Seul, avec des vidéos'), sticker: 'videos', reponse: { q, v: 'videos' } },
          { cle: 'regulier', libelle: traduire('Oui, régulièrement'), sticker: 'musculation', reponse: { q, v: 'regulier' } },
        ],
      };
    case 'jours':
      return {
        titre: traduire('Combien de séances par semaine ?'),
        texte: traduire('Ce que tu peux tenir, pas plus.'),
        options: [2, 3, 4, 5, 6].map((n) => ({ cle: String(n), libelle: traduirePluriel(n, true, aTraduire('{0} séance'), aTraduire('{0} séances'), n), sticker: 'calendrier' as NomSticker, reponse: { q, v: n } })),
      };
    case 'temps':
      return {
        titre: traduire('Combien de temps par séance ?'),
        texte: traduire('Ton programme tiendra dedans.'),
        options: [
          { cle: '30', libelle: traduire('30 min'), sticker: 'chrono', reponse: { q, v: 30 } },
          { cle: '45', libelle: traduire('45 min'), sticker: 'chrono', reponse: { q, v: 45 } },
          { cle: '60', libelle: traduire('1 heure'), sticker: 'chrono', reponse: { q, v: 60 } },
          { cle: '75', libelle: traduire('Plus d’une heure'), sticker: 'chrono', reponse: { q, v: 75 } },
        ],
      };
    case 'lieu':
      return {
        titre: traduire('Où tu t’entraînes ?'),
        texte: traduire('Pour ne te donner que des exercices possibles.'),
        options: [
          { cle: 'salle', libelle: traduire('En salle'), sticker: 'musculation', reponse: { q, v: 'salle' } },
          { cle: 'halteres', libelle: traduire('Chez moi, avec des haltères'), sticker: 'kettlebell', reponse: { q, v: 'halteres' } },
          { cle: 'maison', libelle: traduire('Sans matériel'), sticker: 'tapis', reponse: { q, v: 'maison' } },
        ],
      };
    case 'sport':
      return {
        titre: traduire('Ton sport ?'),
        texte: traduire('Un autre sport ? Tu le choisis dans ton profil.'),
        options: [
          { cle: 'musculation', libelle: traduire('Musculation seulement'), sticker: 'musculation', reponse: { q, v: 'musculation' } },
          { cle: 'jjb', libelle: traduire('JJB'), sticker: 'jjb', reponse: { q, v: 'jjb' } },
          { cle: 'boxe', libelle: traduire('Boxe'), sticker: 'gants', reponse: { q, v: 'boxe' } },
          { cle: 'mma', libelle: traduire('MMA'), sticker: 'sparring', reponse: { q, v: 'mma' } },
          { cle: 'football', libelle: traduire('Football'), sticker: 'sport_football', reponse: { q, v: 'football' } },
          { cle: 'running', libelle: traduire('Course à pied'), sticker: 'course', reponse: { q, v: 'running' } },
        ],
      };
    case 'sexe':
      return {
        titre: traduire('Pour tes calculs, tu es ?'),
        texte: traduire('Calories, masse grasse et métabolisme changent selon le sexe.'),
        options: [
          { cle: 'homme', libelle: traduire('Un homme'), reponse: { q, v: 'homme' } },
          { cle: 'femme', libelle: traduire('Une femme'), reponse: { q, v: 'femme' } },
          { cle: 'neutre', libelle: traduire('Je préfère ne pas le dire'), reponse: { q, v: 'neutre' } },
        ],
      };
    case 'age':
      return {
        titre: traduire('Ton âge ?'),
        texte: traduire('Juste une tranche, pour ta récupération et tes calories.'),
        options: [
          { cle: 'moins_18', libelle: traduire('Moins de 18 ans'), reponse: { q, v: 'moins_18' } },
          { cle: '18_24', libelle: traduire('18 à 24 ans'), reponse: { q, v: '18_24' } },
          { cle: '25_34', libelle: traduire('25 à 34 ans'), reponse: { q, v: '25_34' } },
          { cle: '35_44', libelle: traduire('35 à 44 ans'), reponse: { q, v: '35_44' } },
          { cle: '45_54', libelle: traduire('45 à 54 ans'), reponse: { q, v: '45_54' } },
          { cle: '55_plus', libelle: traduire('55 ans et plus'), reponse: { q, v: '55_plus' } },
        ],
      };
    case 'taille':
    default:
      return { titre: traduire('Ta taille ?'), texte: traduire('Pour ton IMC et tes calories.'), options: [] };
  }
}

/** Le nom court de chaque question, pour les cases de l'invitation */
function libelleCourt(q: Question): string {
  switch (q) {
    case 'objectif': return traduire('Ton objectif');
    case 'experience': return traduire('Ton niveau');
    case 'jours': return traduire('Tes séances');
    case 'temps': return traduire('Ton temps');
    case 'lieu': return traduire('Ton lieu');
    case 'sport': return traduire('Ton sport');
    case 'sexe': return traduire('Tes calculs');
    case 'age': return traduire('Ton âge');
    case 'taille':
    default: return traduire('Ta taille');
  }
}

const STICKER_QUESTION: Record<Question, NomSticker> = {
  objectif: 'objectifs', experience: 'debuter', jours: 'calendrier', temps: 'chrono', lieu: 'musculation',
  sport: 'mes_sports', sexe: 'profil', age: 'etoile', taille: 'metre_ruban',
};

/* ------------------------------------------------------------------------------------------------
 * La carte
 * ---------------------------------------------------------------------------------------------- */

function GrosBouton({ libelle, sticker, onPress, desactive }: { libelle: string; sticker?: NomSticker; onPress: () => void; desactive?: boolean }) {
  const illus = useIllustrations();
  const sombre = paletteSombre();
  return (
    <Pressable
      onPress={onPress}
      disabled={desactive}
      accessibilityRole="button"
      accessibilityLabel={libelle}
      style={({ pressed }) => ({
        width: '48%', minHeight: 92, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 8, gap: 6,
        alignItems: 'center', justifyContent: 'center',
        backgroundColor: sombre ? 'rgba(255,255,255,0.08)' : '#F6F8FC',
        borderWidth: 1.5, borderColor: pressed ? BLEU_ACTION : 'transparent',
        opacity: desactive ? 0.5 : 1,
      })}
    >
      {sticker ? <Image source={illus.img(sticker)} style={{ width: 40, height: 40 }} resizeMode="contain" accessibilityIgnoresInvertColors /> : null}
      <Ink size={14} weight="extraBold" color={sombre ? P.paper : P.ink} numberOfLines={2} style={{ textAlign: 'center', lineHeight: 18 }}>{libelle}</Ink>
    </Pressable>
  );
}

function Bouton({ libelle, onPress, desactive }: { libelle: string; onPress: () => void; desactive?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={desactive} accessibilityRole="button" accessibilityLabel={libelle} style={({ pressed }) => ({ alignSelf: 'stretch', minHeight: 54, borderRadius: 18, backgroundColor: BLEU_ACTION, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, opacity: desactive ? 0.5 : pressed ? 0.9 : 1 })}>
      <Ink size={16} weight="black" color="#FFFFFF" numberOfLines={1}>{libelle}</Ink>
    </Pressable>
  );
}

function Rond({ signe, onPress, libelle }: { signe: string; onPress: () => void; libelle: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={libelle} hitSlop={6} style={({ pressed }) => ({ width: 56, height: 56, borderRadius: 28, backgroundColor: '#EEF1FA', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
      <Ink size={26} weight="black" color={BLEU_ACTION}>{signe}</Ink>
    </Pressable>
  );
}

export function CompleterProfil({ controle }: { controle: Controle }) {
  const router = useRouter();
  const illus = useIllustrations();
  const sombre = paletteSombre();
  const [index, setIndex] = useState(0);
  const [occupe, setOccupe] = useState(false);
  const [taille, setTaille] = useState(TAILLE_DEPART);

  const questions = controle.enCours;

  const repondre = async (r: Reponse) => {
    if (occupe) return;
    tap('medium');
    setOccupe(true);
    try {
      await enregistrerReponse(r);
    } catch (e) {
      logger.warn('[Accueil] complete ton profil : reponse non enregistree', e);
    }
    setOccupe(false);
    setIndex((i) => i + 1);
  };

  // écran 0 : l'invitation, avec ce qui manque en trois cases au plus
  if (!questions) {
    const n = controle.manques.length;
    const cases = controle.manques.slice(0, 3).map((q) => ({ icone: TRAITS.halteres, sticker: STICKER_QUESTION[q], libelle: libelleCourt(q) }));
    return (
      <CarteInvitation
        icone={TRAITS.halteres}
        sticker="coach"
        titre={traduire('Complète ton profil en 30 secondes')}
        texte={traduire('Ton coach te conseille mieux s’il te connaît.')}
        cases={cases}
        info={{ texte: traduirePluriel(n, n > 1, '{0} question, un toucher.', '{0} questions, un toucher chacune.', n) }}
        bouton={{ libelle: traduire('C’est parti'), onPress: () => { setIndex(0); controle.demarrer(); } }}
        plusTard={() => void controle.plusTard()}
      />
    );
  }

  // la fin
  if (index >= questions.length) {
    return (
      <CarteInvitation
        icone={TRAITS.halteres}
        sticker="trophee"
        titre={traduire('C’est noté')}
        texte={traduire('Ton coach s’en sert dès ton prochain programme.')}
        cases={[]}
        bouton={{ libelle: traduire('Voir mon coach'), onPress: () => { controle.fermer(); router.push('/coach' as never); } }}
        bouton2={{ libelle: traduire('Fermer'), onPress: () => controle.fermer() }}
      />
    );
  }

  const q = questions[index];
  const d = questionDe(q);
  const encre = sombre ? P.paper : P.ink;
  const doux = sombre ? 'rgba(255,255,255,0.65)' : P.ink2;
  return (
    <View style={{ borderRadius: 28, backgroundColor: sombre ? P.ink : P.white, paddingTop: 20, paddingHorizontal: 18, paddingBottom: 12, alignItems: 'center', gap: 14, shadowColor: '#1B2A44', shadowOpacity: 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 2 }}>
      <Ink size={12} weight="extraBold" color={doux}>{traduire('Question {0} sur {1}', index + 1, questions.length)}</Ink>
      <Image source={illus.img(STICKER_QUESTION[q])} style={{ width: 56, height: 56 }} resizeMode="contain" accessibilityIgnoresInvertColors />
      <View style={{ gap: 6, alignItems: 'center' }}>
        <Ink size={21} weight="black" tight color={encre} style={{ textAlign: 'center' }} accessibilityRole="header">{d.titre}</Ink>
        <Ink size={14} color={doux} style={{ textAlign: 'center', lineHeight: 20 }}>{d.texte}</Ink>
      </View>
      {q === 'taille' ? (
        <View style={{ alignSelf: 'stretch', gap: 14, alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 22 }}>
            <Rond signe="−" libelle={traduire('Moins')} onPress={() => { tap(); setTaille((t) => Math.max(TAILLE_MIN, t - 1)); }} />
            <Ink size={34} weight="black" color={encre}>{traduire('{0} cm', taille)}</Ink>
            <Rond signe="+" libelle={traduire('Plus')} onPress={() => { tap(); setTaille((t) => Math.min(TAILLE_MAX, t + 1)); }} />
          </View>
          <Bouton libelle={traduire('Valider')} desactive={occupe} onPress={() => void repondre({ q: 'taille', v: taille })} />
        </View>
      ) : (
        <View style={{ alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
          {d.options.map((o) => (
            <GrosBouton key={o.cle} libelle={o.libelle} sticker={o.sticker} desactive={occupe} onPress={() => void repondre(o.reponse)} />
          ))}
        </View>
      )}
      <Pressable onPress={() => void controle.plusTard()} accessibilityRole="button" hitSlop={6} style={{ minHeight: 36, justifyContent: 'center', paddingHorizontal: 10 }}>
        <Ink size={14} weight="extraBold" color={doux}>{traduire('Plus tard')}</Ink>
      </Pressable>
    </View>
  );
}

export default CompleterProfil;
