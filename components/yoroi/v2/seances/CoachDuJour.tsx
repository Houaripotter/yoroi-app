/**
 * 6 décembre 2026 (maquettes 21A et 21B choisies par Houari, « bien centré, aligné, agréable à lire ») :
 * le coach du jour, en tête de Séances, onglet Coach.
 *  - Jour de séance : la bulle du coach, « Ton plan du jour » (échauffement, exercices et leur cible, cardio),
 *    « Commencer ».
 *  - Jour de repos ou séance faite : la bulle, « Pour récupérer » à cocher, et ta semaine.
 *  - Toujours : « Demande au coach » (les questions et leurs études, app/questions-coach.tsx).
 * Textes : lib/v2/coach/coachDuJour.ts. Charges : celles déjà préparées par ton programme (vueDuJour).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter, Pressable, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { TexteColore } from '@/components/yoroi/v2/ui/TexteColore';
import { StickerSinon } from '@/components/yoroi/v2/ui/StickerSinon';
import { useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { useProgrammeAccueil } from '@/components/yoroi/v2/accueil/useProgrammeAccueil';
import { useUnitePoids } from '@/components/yoroi/v2/espace/reglages/prefs';
import { GESTES_RECUP, planDuJour, sansPointFinal } from '@/lib/v2/coach/coachDuJour';
import { messageBulle, progressionRecente } from '@/lib/v2/coach/bulleCoach';
import { analyserExercices } from '@/lib/v2/coach/analyseHistorique';
import { seancesDuJour, semainesDAffilee } from '@/lib/v2/seances/carteDuJour';
import { lundiIso } from '@/lib/v2/cartes/exploits';
import { formatRecordValue, recordShortTitle } from '@/lib/v2/seances/records';
import type { RecordsResult } from '@/lib/v2/seances/records';
import { sessionTitle } from '@/lib/v2/seances/sessionData';
import { monthLong } from '@/lib/v2/progres/format';
import { safeComputeForme } from '@/lib/v2/accueil/forme';
import { texteCharge } from '@/lib/v2/coach/coachPartout';
import { seancesRestantes } from '@/lib/v2/coach/assistant';
import { joursPrevus } from '@/lib/v2/programmes/prochainesSeances';
import { echauffementDuJour } from '@/lib/v2/programmes/echauffementGeneral';
import { routeDuJour } from '@/lib/v2/programmes/lancer';
import { ordonnerParPoste } from '@/lib/v2/programmes/ordrePostes';
import { appliquerOrdreGarde, chargerOrdres, ordreDuJour, type OrdresGardes } from '@/lib/v2/programmes/ordreGarde';
import { semaineDuProgramme } from '@/lib/v2/programmes/suivi';
import { localISO } from '@/lib/v2/accueil/hydration';
import { nomFr } from '@/lib/v2/seance/rechercheExo';
import { sansTiret } from '@/lib/v2/texte/sansTiret';
import { getProfile } from '@/lib/database';
import type { Training } from '@/lib/database';
import { getSleepEntries } from '@/lib/sleepService';
import { traduire } from '@/lib/i18n/tr';

const tap = () => {
  impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
};
const CLE_RECUP = 'yoroi.coach.recup';

function Carte({ children, fond }: { children: React.ReactNode; fond?: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return <View style={{ borderRadius: 24, backgroundColor: fond ?? c.surface, paddingHorizontal: 16, paddingVertical: 16, gap: 12 }}>{children}</View>;
}

function Titre({ texte, couleur }: { texte: string; couleur: string }) {
  return (
    <Ink size={11.5} weight="black" color={couleur} style={{ letterSpacing: 1.1 }} accessibilityRole="header">
      {texte.toLocaleUpperCase()}
    </Ink>
  );
}

/** Une ligne alignée : la pastille, le texte, la valeur à droite */
function Ligne({ pastille, fond, encre, children, droite, couleurDroite }: { pastille: string; fond: string; encre: string; children: React.ReactNode; droite?: string; couleurDroite?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 32 }}>
      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: fond, alignItems: 'center', justifyContent: 'center' }}>
        <Ink size={13} weight="black" color={encre}>{pastille}</Ink>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
      {droite ? <Ink size={13.5} weight="black" color={couleurDroite ?? encre}>{droite}</Ink> : null}
    </View>
  );
}

/**
 * 8 décembre 2026 (Houari : « le coach est tout en haut, devant tout le monde ») : partie 'bulle' = la bulle seule,
 * posée sous les pilules ; partie 'reste' = tout le reste (plan, récupération, semaine, Demande au coach), plus bas.
 */
export function CoachDuJour({ trainings, partie, records, weeklyGoal = 0 }: { trainings: Training[]; partie?: 'bulle' | 'reste'; records?: RecordsResult; weeklyGoal?: number }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const router = useRouter();
  const unite = useUnitePoids();
  const programme = useProgrammeAccueil();
  const jour = localISO();
  const peche = useTeinte('peche');
  const bleu = useTeinte('bleu');
  const menthe = useTeinte('menthe');
  const creme = useTeinte('creme');
  const bulle = partie !== 'reste';

  const [prenom, setPrenom] = useState<string | null>(null);
  const [nuitMin, setNuitMin] = useState<number | null>(null);
  const [coches, setCoches] = useState<string[]>([]);
  const [forme, setForme] = useState<{ score: number; niveau: string } | null>(null);
  // 14 décembre 2026 : l'ordre que tu as gardé pour une séance (ordreGarde.ts), pour que le plan suive ta séance
  const [ordres, setOrdres] = useState<OrdresGardes>({});
  // 8 décembre 2026 : le score de récupération de l'Accueil, pour la bulle ; relu quand une donnée change
  useEffect(() => {
    if (!bulle) return;
    let vivant = true;
    const lire = () => {
      safeComputeForme()
        .then((f) => vivant && setForme(f && f.score != null && f.level ? { score: Math.round(f.score), niveau: f.level.label } : null))
        .catch(() => {});
    };
    lire();
    const sub = DeviceEventEmitter.addListener('YOROI_DATA_CHANGED', lire);
    return () => {
      vivant = false;
      sub.remove();
    };
  }, [bulle, jour]);
  useEffect(() => {
    let vivant = true;
    getProfile()
      .then((p) => vivant && setPrenom(((p as { name?: string } | null)?.name ?? '').trim().split(/\s+/)[0] || null))
      .catch(() => {});
    getSleepEntries()
      .then((l) => {
        const n = l[0];
        if (vivant && n && (n.date ?? '').slice(0, 10) === jour && n.duration > 0) setNuitMin(n.duration);
      })
      .catch(() => {});
    chargerOrdres()
      .then((o) => vivant && setOrdres(o))
      .catch(() => {});
    AsyncStorage.getItem(CLE_RECUP)
      .then((v) => {
        const x = v ? (JSON.parse(v) as { jour: string; coches: string[] }) : null;
        if (vivant && x?.jour === jour) setCoches(x.coches);
      })
      .catch(() => {});
    return () => {
      vivant = false;
    };
  }, [jour]);

  const v = programme.prochaine;
  const d = programme.d;
  const faite = useMemo(() => trainings.some((t) => (t.date ?? '').slice(0, 10) === jour), [trainings, jour]);
  const seanceAujourdhui = !!v && v.jp.date === jour;
  const restantes = useMemo(() => {
    if (!d) return 0;
    try {
      return seancesRestantes(joursPrevus(d.actif, d.p, 1, new Date(), d.trainings, 0));
    } catch {
      return 0;
    }
  }, [d]);

  // 8 décembre 2026 (Houari : « le coach dit trop peu ») : la bulle parle de ta journée, de tes derniers jours,
  // de ta récupération et de la suite, chaque phrase appuyée sur une donnée réelle (lib/v2/coach/bulleCoach.ts)
  const nomExo = (n: string) => sansTiret(traduire(nomFr(n)));
  const duJour = useMemo(() => seancesDuJour(trainings, jour), [trainings, jour]);
  const recordsDuJour = useMemo(() => {
    if (!records) return [];
    const vus = new Set<string>();
    const out: { nom: string; valeur: string }[] = [];
    for (const r of records.recent) {
      if ((r.point.date ?? '').slice(0, 10) !== jour || r.line.minor || vus.has(r.line.key)) continue;
      vus.add(r.line.key);
      const l = r.line;
      // la force : la série qui a fait le record (charge × répétitions), jamais le maximum estimé
      const valeur = l.kind === 'force' ? (l.bestSet && (l.date ?? '').slice(0, 10) === jour ? `${texteCharge(l.bestSet.weight, unite)} × ${l.bestSet.reps}` : '') : formatRecordValue(l, r.point.value, unite).main;
      const nom = l.kind === 'force' || l.kind === 'reps' ? nomExo(recordShortTitle(l)) : sansTiret(recordShortTitle(l));
      if (valeur && nom) out.push({ nom, valeur });
    }
    return out;
  }, [records, jour, unite]);
  const analyse = useMemo(() => {
    if (!bulle) return { progression: null, stagnation: null };
    try {
      const p = progressionRecente(trainings, jour);
      const st = analyserExercices(trainings, jour)
        .filter((e) => e.tendance === 'stagne' && !e.poidsDuCorps)
        .sort((a, b) => b.seancesSansProgres - a.seancesSansProgres)[0];
      return {
        progression: p ? { nom: nomExo(p.nom), gain: texteCharge(p.kg, unite), depuis: monthLong(p.depuis) } : null,
        stagnation: st ? { nom: nomExo(st.nom), seances: st.seancesSansProgres } : null,
      };
    } catch {
      return { progression: null, stagnation: null };
    }
  }, [bulle, trainings, jour, unite]);
  const semaine = useMemo(() => {
    if (!(weeklyGoal > 0)) return null;
    const lundi = lundiIso(jour);
    const faites = trainings.filter((t) => { const j = (t.date ?? '').slice(0, 10); return j >= lundi && j <= jour; }).length;
    return { faites, objectif: weeklyGoal, serie: semainesDAffilee(trainings, jour, weeklyGoal) };
  }, [trainings, jour, weeklyGoal]);
  const vise = useMemo(() => {
    if (!v || seanceAujourdhui) return null;
    const e = v.exos.find((x) => !x.fin && !x.minutes && !x.secondes && x.kg != null && x.kg > 0);
    return e && e.kg ? { nom: nomExo(e.nom), charge: texteCharge(e.kg, unite) } : null;
  }, [v, seanceAujourdhui, unite]);

  const message = messageBulle({
    prenom,
    jour,
    seance: seanceAujourdhui && v && !faite ? { nom: sansTiret(v.nom), minutes: v.minutes } : null,
    aujourdhui: duJour ? { n: duJour.n, minutes: duJour.minutes, nom: duJour.n === 1 ? sessionTitle(duJour.t) : null } : null,
    records: recordsDuJour,
    progression: analyse.progression,
    stagnation: analyse.stagnation,
    semaine,
    restantes,
    nuitMin,
    forme,
    prochaine: v && !seanceAujourdhui ? { nom: sansTiret(v.nom), quand: v.quand, vise } : null,
  });

  const plan = useMemo(() => {
    if (!seanceAujourdhui || !v) return [];
    const ech = v.muscu && v.jp.jour ? echauffementDuJour(v.jp.jour) : null;
    return planDuJour({
      echauffementMin: ech?.minutes ?? null,
      // 14 décembre 2026 (Houari) : le même ordre que la séance, exercices d'un même poste à la suite (ordrePostes.ts),
      // puis l'ordre que tu as gardé (ordreGarde.ts), qui a le dernier mot
      exos: appliquerOrdreGarde(ordonnerParPoste(v.exos.filter((e) => !e.fin)), ordreDuJour(ordres, d?.p.id, v.jp.jour?.id)).map((e) => ({ nom: e.nom, kg: e.kg, vise: e.vise, secondes: !!e.secondes, cardio: !!e.minutes })),
      cardio: v.cardio,
      nomExo: (n) => sansTiret(traduire(nomFr(n))),
      charge: (kg) => texteCharge(kg, unite),
    });
  }, [seanceAujourdhui, v, unite, ordres, d]);

  const commencer = () => {
    if (!v || !d) return;
    tap();
    const r = routeDuJour(d.p, v.jp.jour!, semaineDuProgramme(d.actif, new Date(`${v.jp.date}T12:00:00`)));
    router.push({ pathname: r.pathname as never, params: r.params });
  };
  const cocher = (cle: string) => {
    tap();
    const n = coches.includes(cle) ? coches.filter((x) => x !== cle) : [...coches, cle];
    setCoches(n);
    AsyncStorage.setItem(CLE_RECUP, JSON.stringify({ jour, coches: n })).catch(() => {});
  };

  const teinte = (t: 'peche' | 'bleu' | 'menthe') => (t === 'peche' ? peche : t === 'menthe' ? menthe : bleu);
  const enSeance = seanceAujourdhui && !faite;

  return (
    <View style={{ gap: 12 }}>
      {/* la bulle du coach */}
      {partie !== 'reste' ? (
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: bleu.fond, alignItems: 'center', justifyContent: 'center' }}>
          <StickerSinon nom="coach" taille={34}>
            <Ink size={18} weight="black" color={bleu.texte}>C</Ink>
          </StickerSinon>
        </View>
        <View style={{ flex: 1, borderRadius: 20, borderTopLeftRadius: 6, backgroundColor: c.surface, paddingHorizontal: 16, paddingVertical: 14 }}>
          <TexteColore texte={message} taille={15} couleur={c.ink} couleurForte={c.accent} couleurRecord={creme.texte} interligne={23} style={{ textAlign: 'left' }} />
        </View>
      </View>
      ) : null}

      {partie === 'bulle' ? null : (
      <>
      {enSeance && plan.length ? (
        <Carte>
          <Titre texte={traduire('Ton plan du jour')} couleur={c.accentText} />
          <View style={{ gap: 8 }}>
            {plan.map((l, i) => {
              const t = teinte(l.teinte);
              return (
                <Ligne key={l.cle} pastille={String(i + 1)} fond={t.fond} encre={t.texte} droite={l.droite}>
                  <TexteColore texte={l.texte} taille={14.5} couleur={c.ink} couleurForte={c.accent} lignes={2} />
                </Ligne>
              );
            })}
          </View>
          <Pressable onPress={commencer} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accent, opacity: pressed ? 0.88 : 1, marginTop: 2 })}>
            <Ink size={16} weight="black" color="#FFFFFF" numberOfLines={1}>{traduire('Commencer {0}', sansTiret(v!.nom))}</Ink>
          </Pressable>
        </Carte>
      ) : null}

      {!enSeance ? (
        <Carte>
          <Titre texte={traduire('Pour récupérer aujourd’hui')} couleur={menthe.texte} />
          <View style={{ gap: 6 }}>
            {GESTES_RECUP.map((g) => {
              const fait = coches.includes(g.cle);
              return (
                <Pressable key={g.cle} onPress={() => cocher(g.cle)} accessibilityRole="checkbox" accessibilityState={{ checked: fait }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 }}>
                  <View style={{ width: 28, height: 28, borderRadius: 9, borderWidth: 2.5, borderColor: menthe.texte, backgroundColor: fait ? menthe.texte : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {fait ? <Ink size={15} weight="black" color="#FFFFFF">✓</Ink> : null}
                  </View>
                  <Ink size={14.5} weight="extraBold" color={fait ? c.textMuted : c.ink} style={[{ flex: 1 }, fait ? { textDecorationLine: 'line-through' } : null]}>{traduire(g.texte)}</Ink>
                </Pressable>
              );
            })}
          </View>
        </Carte>
      ) : null}

      {!enSeance && d && restantes >= 0 ? (
        <Carte fond={creme.fond}>
          <Titre texte={traduire('Ta semaine')} couleur={creme.texte} />
          <TexteColore
            texte={restantes > 0 ? traduire('Il te reste **{0}** cette semaine. Prochaine : **{1}**, {2}.', restantes, v ? sansTiret(v.nom) : '', sansPointFinal(v?.quand ?? '')) : traduire('Ta semaine est **bouclée**. Bravo.')}
            taille={14.5}
            couleur={c.ink}
            couleurForte={c.accent}
            interligne={21}
          />
        </Carte>
      ) : null}

      {!d ? (
        <Carte>
          <TexteColore texte={traduire('Pas encore de programme. Le coach peut t’en préparer un **en 2 minutes**.')} taille={14.5} couleur={c.ink} couleurForte={c.accent} interligne={21} />
          <Pressable onPress={() => { tap(); router.push('/coach' as never); }} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accent, opacity: pressed ? 0.88 : 1 })}>
            <Ink size={15.5} weight="black" color="#FFFFFF">{traduire('Me faire un programme')}</Ink>
          </Pressable>
        </Carte>
      ) : null}

      <Pressable onPress={() => { tap(); router.push('/questions-coach' as never); }} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, backgroundColor: pressed ? c.fillSoft : c.surface, paddingHorizontal: 16, paddingVertical: 14 })}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: bleu.fond, alignItems: 'center', justifyContent: 'center' }}>
          <Ink size={17}>💬</Ink>
        </View>
        <View style={{ flex: 1 }}>
          <Ink size={15} weight="black">{traduire('Demande au coach')}</Ink>
          <Ink size={12.5} color={c.textSecondary} numberOfLines={1}>{traduire('Repos, charges, douleurs, alimentation')}</Ink>
        </View>
        <Ink size={18} weight="black" color={c.textMuted}>›</Ink>
      </Pressable>
      </>
      )}
    </View>
  );
}
