/**
 * 8 décembre 2026 (Houari : « le profil, ce n'est pas pareil qu'INRO ») : « Mon profil » de l'espace Amis,
 * sur le modèle de app/social/profil.tsx d'INRO, aux couleurs de YOROI.
 * Ta photo, ton pseudo, si ton compte est privé ou public, tes chiffres (publications, abonnés, abonnements, amis),
 * deux boutons (Modifier mon profil, Ajouter des amis), puis tes publications en grille de trois.
 * Toucher une case ouvre la publication. La roue en haut ouvre les réglages (Classements et partage).
 * Données chargées au montage, rechargées sur événement (règle du projet : pas de useFocusEffect pour charger).
 */
import React, { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Globe, Lock, Settings } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { useCarteA } from '@/components/yoroi/v2/seances/kitA';
import { Avatar, Carte, TeteCarte, tapLeger } from '@/components/yoroi/v2/classements/kit';
import { SocialPasPret, usePretSocial } from '@/components/yoroi/v2/fil/commun';
import { StickerSinon } from '@/components/yoroi/v2/ui/StickerSinon';
import { traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { FIL_CHANGED_EVENT, lienPhoto } from '@/lib/v2/social/fil';
import type { Publication } from '@/lib/v2/social/fil';
import { CLASSEMENTS_CHANGED_EVENT } from '@/lib/v2/social/supabase';
import { lireChiffresProfil, lireMesPublications } from '@/lib/v2/social/profilSocial';
import type { ChiffresProfil } from '@/lib/v2/social/profilSocial';
import { coteCase } from '@/lib/v2/social/profilSocialCalcul';
import { BlocGris, SqueletteGrille, SqueletteProfil } from '@/components/yoroi/v2/fil/Squelettes';
import { useMouvementReduit } from '@/components/yoroi/v2/seance/fin/useMouvementReduit';
import { texteRecords } from '@/components/yoroi/v2/fil/EnTeteSeancePub';
import { LigneSeDeconnecter } from '@/components/yoroi/v2/reglages/LigneSeDeconnecter';

const DEGRADE_SEANCE: [string, string] = ['#B4532A', '#F28C1B'];

/** Une case de la grille : la photo, sinon la carte orange de la séance, sinon le texte */
function CaseProfil({ p, cote, onPress }: { p: Publication; cote: number; onPress: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [photo, setPhoto] = useState<string | null>(null);
  const [chargee, setChargee] = useState(false);
  const reduit = useMouvementReduit();
  useEffect(() => {
    let vivant = true;
    if (p.photo_path) void lienPhoto(p.photo_path).then((u) => vivant && setPhoto(u));
    return () => {
      vivant = false;
    };
  }, [p.photo_path]);
  const titre = p.summary?.titre ?? (p.summary ? traduire('Séance du jour') : p.body ?? '');
  return (
    <Pressable onPress={() => { tapLeger(); onPress(); }} accessibilityRole="button" accessibilityLabel={titre || traduire('Publication')} style={({ pressed }) => ({ width: cote, height: cote, borderRadius: 14, overflow: 'hidden', opacity: pressed ? 0.85 : 1, backgroundColor: c.fillSoft })}>
      {p.photo_path ? (
        // 8 décembre 2026 (passe premium) : gris qui respire, puis la photo en fondu ; cache lié au chemin de la photo
        <>
          {!chargee ? <BlocGris rayon={0} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /> : null}
          {photo ? (
            <Image source={{ uri: photo, cacheKey: `post_${p.photo_path}` }} recyclingKey={p.photo_path} cachePolicy="memory-disk" style={{ width: '100%', height: '100%' }} contentFit="cover" transition={reduit === false ? 200 : 0} onLoad={() => setChargee(true)} />
          ) : null}
        </>
      ) : p.summary ? (
        <LinearGradient colors={DEGRADE_SEANCE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, padding: 8, justifyContent: 'space-between' }}>
          <StickerSinon nom={p.summary.records ? 'trophee' : 'force_eclair'} taille={34} />
          <View style={{ gap: 2 }}>
            {/* 8 décembre 2026 (passe premium) : les records battus se voient aussi dans la grille */}
            {texteRecords(p.summary.records) ? <Ink size={10} weight="black" color="rgba(255,255,255,0.95)" numberOfLines={1}>{texteRecords(p.summary.records)}</Ink> : null}
            <Ink size={11.5} weight="black" color="#FFFFFF" numberOfLines={3}>{titre}</Ink>
          </View>
        </LinearGradient>
      ) : (
        <View style={{ flex: 1, padding: 8, justifyContent: 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.divider, borderRadius: 14 }}>
          <Ink size={12} weight="bold" numberOfLines={5}>{titre}</Ink>
        </View>
      )}
    </Pressable>
  );
}

export default function ProfilSocialScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const carte = useCarteA();
  const etat = usePretSocial();
  const moi = etat.etape === 'pret' ? etat.moi : null;
  const [pubs, setPubs] = useState<Publication[] | null>(null);
  const [chiffres, setChiffres] = useState<ChiffresProfil | null>(null);

  const charger = useCallback(async () => {
    try {
      const l = await lireMesPublications();
      setPubs(l);
      setChiffres(await lireChiffresProfil(l.length));
    } catch (e) {
      logger.warn('[profil social] chargement', e);
      setPubs((p) => p ?? []);
    }
  }, []);

  useEffect(() => {
    if (!moi) return;
    void charger();
    const a = DeviceEventEmitter.addListener(FIL_CHANGED_EVENT, () => void charger());
    const b = DeviceEventEmitter.addListener(CLASSEMENTS_CHANGED_EVENT, () => void charger());
    return () => {
      a.remove();
      b.remove();
    };
  }, [moi, charger]);

  const cote = coteCase(width);
  const prive = moi?.private_account !== false;
  const cases: { nb: number; label: string }[] = [
    { nb: chiffres?.publications ?? pubs?.length ?? 0, label: traduire('Publications') },
    { nb: chiffres?.abonnes ?? 0, label: traduire('Abonnés') },
    { nb: chiffres?.abonnements ?? 0, label: traduire('Abonnements') },
    { nb: chiffres?.amis ?? 0, label: traduire('Amis') },
  ];

  const roue = (
    <Pressable onPress={() => { tapLeger(); router.push('/classements'); }} accessibilityRole="button" accessibilityLabel={traduire('Réglages')} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : c.surface, borderWidth: 1, borderColor: c.divider })}>
      <Settings size={20} color={c.ink} strokeWidth={2.2} />
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 32, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
        <EnTete titre={traduire('Mon profil')} repli="/(tabs)/amis" zoneSure="insets" droite={moi ? roue : undefined} />

        {etat.etape === 'chargement' ? (
          // 8 décembre 2026 (passe premium) : la forme du profil et de la grille pendant le chargement
          <>
            <SqueletteProfil />
            <SqueletteGrille cote={cote} />
          </>
        ) : !moi ? (
          <SocialPasPret etat={etat} />
        ) : (
          <>
            <View style={[carte, { alignItems: 'center', gap: 6, padding: 18 }]}>
              <View style={{ padding: 3, borderRadius: 50, borderWidth: 2, borderColor: c.divider }}>
                <Avatar cle={moi.avatar_key} taille={88} />
              </View>
              <Ink size={22} weight="black" numberOfLines={1} style={{ marginTop: 4 }} accessibilityRole="header">{moi.pseudo}</Ink>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, minHeight: 28, borderRadius: 999, backgroundColor: c.fillSoft }}>
                {prive ? <Lock size={14} color={c.textSecondary} strokeWidth={2.4} /> : <Globe size={14} color={c.textSecondary} strokeWidth={2.4} />}
                <Ink size={12.5} weight="extraBold" color={c.textSecondary}>{prive ? traduire('Compte privé') : traduire('Compte public')}</Ink>
              </View>
              <Ink size={12.5} weight="medium" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 18, marginTop: 2 }}>
                {prive ? traduire('Seuls tes amis et les abonnés que tu acceptes voient tes publications.') : traduire('Tout le monde sur YOROI peut voir tes publications.')}
              </Ink>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, alignSelf: 'stretch' }}>
                {cases.map((x) => (
                  <View key={x.label} style={{ flex: 1, alignItems: 'center', borderRadius: 16, paddingVertical: 10, backgroundColor: c.fillSubtle }}>
                    <Ink size={20} weight="black">{String(x.nb)}</Ink>
                    <Ink size={11} weight="bold" color={c.textSecondary} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{x.label}</Ink>
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, alignSelf: 'stretch' }}>
                {([
                  [traduire('Modifier mon profil'), '/classements'],
                  [traduire('Ajouter des amis'), '/ajouter-ami'],
                ] as const).map(([label, href]) => (
                  <Pressable key={href} onPress={() => { tapLeger(); router.push(href as never); }} accessibilityRole="button" style={({ pressed }) => ({ flex: 1, minHeight: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : c.fillSubtle, paddingHorizontal: 6 })}>
                    <Ink size={14} weight="extraBold" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{label}</Ink>
                  </Pressable>
                ))}
              </View>
            </View>

            <Ink size={12} weight="black" color={c.textSecondary} style={{ letterSpacing: 1, marginTop: 4 }}>{traduire('MES PUBLICATIONS')}</Ink>

            {pubs === null ? (
              <SqueletteGrille cote={cote} />
            ) : pubs.length === 0 ? (
              <Carte>
                <TeteCarte sticker="appareil_photo" teinte="bleu" titre={traduire('Rien pour l’instant')} texte={traduire('Ta première publication apparaîtra ici.')} />
              </Carte>
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                {pubs.map((p) => (
                  <CaseProfil key={p.id} p={p} cote={cote} onPress={() => router.push({ pathname: '/publication/[id]', params: { id: p.id } })} />
                ))}
              </View>
            )}

            {/* 8 décembre 2026 (Houari : « on ne peut pas se déconnecter facilement ») : en bas de ton profil */}
            <View style={[carte, { padding: 0, overflow: 'hidden', marginTop: 6 }]}>
              <LigneSeDeconnecter bordure={false} apres={() => router.replace('/(tabs)/amis' as never)} />
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
