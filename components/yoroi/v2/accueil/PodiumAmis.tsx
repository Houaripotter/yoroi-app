/**
 * 5 décembre 2026 (Houari, maquette 8B : « un mini podium, ça pousse les gens à les battre ») :
 * sous la bande de progression, les 3 premiers de tes amis cette semaine, la photo de profil choisie et le nom
 * dessous, puis ta place et ce qu'il te manque pour passer devant. Rien tant que les classements ne sont pas
 * activés, ou sans ami. Chargé au montage, rechargé seulement quand un classement ou une séance change.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, DeviceEventEmitter, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { morceauxPhrase } from '@/lib/v2/social/morceauxPhrase';
import { useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { Avatar, tapLeger } from '@/components/yoroi/v2/classements/kit';
import { ANNEAUX, joursRestants, taPlace } from '@/components/yoroi/v2/classements/Tableau';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { lireAmis, lireClassement, lireMonProfil } from '@/lib/v2/social/compte';
import type { EntreeClassement } from '@/lib/v2/social/classement';
import { envoyerALOuverture } from '@/lib/v2/social/envoi';
import { dateLocale, lundiDe } from '@/lib/v2/social/resumeSemaine';
import { CLASSEMENTS_CHANGED_EVENT, idConnecte, lireInterrupteur, serveurConfigure } from '@/lib/v2/social/supabase';

const MARCHES = [40, 28, 18];
const TAILLES = [50, 44, 42];

function Marche({ e, place }: { e: EntreeClassement; place: number }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const creme = useTeinte('creme');
  return (
    <View style={{ width: 84, alignItems: 'center', gap: 3 }}>
      {place === 0 ? (
        <Ink size={11} weight="black" color={creme.texte} style={{ letterSpacing: 1 }}>
          {traduire('1ER')}
        </Ink>
      ) : null}
      <View style={{ borderRadius: TAILLES[place], borderWidth: 3, borderColor: ANNEAUX[place], padding: 1 }}>
        <Avatar cle={e.avatar} taille={TAILLES[place]} />
      </View>
      <Ink size={12.5} weight={e.moi ? 'black' : 'extraBold'} color={e.moi ? creme.texte : c.ink} numberOfLines={1} style={{ maxWidth: 84, textAlign: 'center' }}>
        {e.moi ? traduire('Toi') : e.pseudo}
      </Ink>
      <View style={{ alignSelf: 'stretch', height: MARCHES[place], borderTopLeftRadius: 10, borderTopRightRadius: 10, backgroundColor: ANNEAUX[place], alignItems: 'center', justifyContent: 'center' }}>
        <Ink size={15} weight="black" color="#1D2033">
          {String(e.rang)}
        </Ink>
      </View>
    </View>
  );
}

export function PodiumAmis() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const creme = useTeinte('creme');
  const router = useRouter();
  const [entrees, setEntrees] = useState<EntreeClassement[] | null>(null);
  const vivant = useRef(true);
  const dernier = useRef(0);

  const charger = useCallback(async (force = false) => {
    // au plus une lecture par minute quand les données changent souvent (montre, Santé)
    if (!force && Date.now() - dernier.current < 60000) return;
    dernier.current = Date.now();
    try {
      if (!(await lireInterrupteur()) || !serveurConfigure() || !(await idConnecte())) return vivant.current ? setEntrees(null) : undefined;
      const moi = await lireMonProfil();
      if (!moi) return vivant.current ? setEntrees(null) : undefined;
      await envoyerALOuverture().catch((e) => logger.warn('[accueil] envoi du classement', e));
      const amis = await lireAmis();
      if (!amis.length) return vivant.current ? setEntrees(null) : undefined;
      const r = await lireClassement(lundiDe(dateLocale(new Date())), 'semaine', 'seances', moi, amis);
      if (vivant.current) setEntrees(r);
    } catch (e) {
      logger.warn('[accueil] podium des amis', e);
    }
  }, []);

  useEffect(() => {
    vivant.current = true;
    void charger(true);
    const a = DeviceEventEmitter.addListener(CLASSEMENTS_CHANGED_EVENT, () => void charger(true));
    const b = DeviceEventEmitter.addListener('YOROI_DATA_CHANGED', () => void charger());
    // 6 décembre 2026 : retour dans l'app (un ami t'a ajouté depuis son téléphone) : relu, au plus une fois par minute
    const r = AppState.addEventListener('change', (e) => { if (e === 'active') void charger(); });
    return () => {
      vivant.current = false;
      a.remove();
      b.remove();
      r.remove();
    };
  }, [charger]);

  if (!entrees || entrees.length < 2) return null;
  const top = entrees.slice(0, 3);
  const ordre = top.length >= 3 ? [1, 0, 2] : [1, 0];
  const t = taPlace(entrees, 'seances');
  const jours = joursRestants('semaine');
  const titre = t ? (t.rang === 1 ? traduire('Tu es 1er.') : traduire('Tu es {0}.', t.place)) : '';
  return (
    <Pressable
      onPress={() => {
        tapLeger();
        router.push('/(tabs)/amis' as never);
      }}
      accessibilityRole="button"
      accessibilityLabel={[traduire('Tes amis cette semaine'), ...top.map((e) => `${e.rang}, ${e.moi ? traduire('toi') : e.pseudo}`), t ? `${titre} ${t.phrase}` : ''].join('. ')}
      style={({ pressed }) => ({ borderRadius: 24, backgroundColor: c.surface, paddingTop: 14, paddingHorizontal: 16, gap: 8, overflow: 'hidden', opacity: pressed ? 0.9 : 1, shadowColor: '#1B2A44', shadowOpacity: 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 2 })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Ink size={11.5} weight="black" color={creme.texte} numberOfLines={1} style={{ letterSpacing: 1.4, flexShrink: 1 }}>
          {traduire('Tes amis cette semaine').toLocaleUpperCase()}
        </Ink>
        <Ink size={12} weight="bold" color={c.textSecondary}>
          {traduirePluriel(jours, jours > 1, 'Fin dans {0} jour', 'Fin dans {0} jours', jours)}
        </Ink>
      </View>
      {/* 6 décembre 2026 (Houari : « mets de la couleur sur les mots ou chiffres importants, sinon c'est illisible ») :
          ta place en grand et en or, la phrase en encre, ses chiffres et les prénoms en bleu */}
      {t ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ minWidth: 50, height: 50, paddingHorizontal: 8, borderRadius: 25, backgroundColor: t.rang === 1 ? '#F6E7B8' : c.fillSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Ink size={20} weight="black" color={t.rang === 1 ? '#A86B00' : c.accent}>{t.place}</Ink>
          </View>
          <Ink size={14} weight="bold" color={c.ink} numberOfLines={3} style={{ flex: 1 }}>
            {morceauxPhrase(t.phrase, entrees.filter((e) => !e.moi).map((e) => e.pseudo)).map((m, i) =>
              m.fort ? (
                <Ink key={i} size={14} weight="black" color={c.accent}>{m.texte}</Ink>
              ) : (
                m.texte
              ),
            )}
          </Ink>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 8, paddingTop: 6 }}>
        {ordre.map((i) => (top[i] ? <Marche key={top[i].id} e={top[i]} place={i} /> : null))}
      </View>
    </Pressable>
  );
}
