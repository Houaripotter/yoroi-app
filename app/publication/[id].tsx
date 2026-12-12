/**
 * Fil social (étape 3, 5 décembre 2026) : une publication et ses commentaires.
 * Chaque commentaire : Signaler (appui long), ou Supprimer (le tien, ou un commentaire sous ta publication).
 * 8 décembre 2026 (comme INRO) : sur le commentaire d'un autre, un bouton « Plus d'options » (trois points, 44 px)
 * et l'appui long ouvrent la même feuille douce que les publications (FeuilleOptions) : Signaler, Ne plus suivre,
 * Supprimer s'il est sous ta publication, Bloquer avec confirmation.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, DeviceEventEmitter, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { Avatar, Champ, Message } from '@/components/yoroi/v2/classements/kit';
import { FeuilleOptions } from '@/components/yoroi/v2/fil/FeuilleOptions';
import type { CibleOptions, Retrait } from '@/components/yoroi/v2/fil/FeuilleOptions';
import { CartePublication } from '@/components/yoroi/v2/fil/CartePublication';
import { ilYA, SocialPasPret, usePretSocial, demanderRegles } from '@/components/yoroi/v2/fil/commun';
import { traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { codeErreur, messageErreur } from '@/lib/v2/social/compte';
import { commenter, FIL_CHANGED_EVENT, LONGUEUR_COMMENTAIRE, lireCommentaires, lirePublication, supprimerCommentaire } from '@/lib/v2/social/fil';
import type { Commentaire, Publication } from '@/lib/v2/social/fil';
import { geste } from '@/lib/v2/social/filOptimiste';
import { SquelettePublication } from '@/components/yoroi/v2/fil/Squelettes';
import { idSur, positionDefilement, trouverCommentaire } from '@/lib/v2/social/cibleCommentaire';

export default function PublicationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const social = usePretSocial();
  const { id, commentaire, auteur, extrait } = useLocalSearchParams<{ id: string; commentaire?: string; auteur?: string; extrait?: string }>();
  const [pub, setPub] = useState<Publication | null | undefined>(undefined);
  const [coms, setComs] = useState<Commentaire[]>([]);
  const [texte, setTexte] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [options, setOptions] = useState<CibleOptions | null>(null);

  /**
   * 12 décembre 2026 (Hevy 3.5.0) : ouverte depuis une notification de commentaire, la page défile jusqu'au
   * commentaire et le surligne brièvement (lib/v2/social/cibleCommentaire.ts). Une seule fois par ouverture.
   */
  const defileRef = useRef<ScrollView>(null);
  const hautListe = useRef<number | null>(null);
  const hauts = useRef(new Map<string, number>());
  const [vise, setVise] = useState<string | null>(null);
  const viseFait = useRef(false);
  const lueur = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (vise || viseFait.current || !coms.length || (!commentaire && !auteur)) return;
    const cible = trouverCommentaire(coms, { commentaire: idSur(commentaire), auteur: idSur(auteur), extrait: typeof extrait === 'string' ? extrait : null });
    if (cible) setVise(cible);
    else viseFait.current = true;
  }, [coms, commentaire, auteur, extrait, vise]);
  const allerAuVise = useCallback(() => {
    if (!vise || viseFait.current) return;
    const h = hauts.current.get(vise);
    if (hautListe.current == null || h == null) return;
    viseFait.current = true;
    defileRef.current?.scrollTo({ y: positionDefilement(hautListe.current, h), animated: true });
    lueur.setValue(0);
    Animated.sequence([
      Animated.delay(250),
      Animated.timing(lueur, { toValue: 1, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.delay(1100),
      Animated.timing(lueur, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]).start(() => setVise(null));
  }, [vise, lueur]);
  useEffect(() => { allerAuVise(); }, [allerAuVise]);

  const charger = useCallback(async () => {
    if (!id) return;
    try {
      const [p, cs] = await Promise.all([lirePublication(String(id)), lireCommentaires(String(id))]);
      setPub(p);
      setComs(cs);
    } catch (e) {
      logger.warn('[fil] publication', e);
      setErreur(messageErreur(codeErreur(e)));
      setPub((x) => (x === undefined ? null : x));
    }
  }, [id]);

  useEffect(() => {
    if (social.etape !== 'pret') return;
    void charger();
    const sub = DeviceEventEmitter.addListener(FIL_CHANGED_EVENT, () => void charger());
    return () => sub.remove();
  }, [social.etape, charger]);

  // 8 décembre 2026 (passe premium) : le commentaire s'affiche tout de suite (un peu pâle, « Envoi »), le champ se vide ;
  // le serveur vérifie puis confirme. S'il refuse, le commentaire disparaît, ton texte revient dans le champ, avec la raison.
  const envoyer = async () => {
    if (!id || !texte.trim()) return;
    if (!(await demanderRegles())) return false;
    const moi = social.etape === 'pret' ? social.moi : null;
    const brouillon = texte;
    const temp: Commentaire = {
      id: `envoi_${Date.now()}`,
      author: moi?.id ?? '',
      pseudo: moi?.pseudo ?? traduire('Toi'),
      avatar_key: moi?.avatar_key ?? 'kabuto',
      body: brouillon.trim().slice(0, LONGUEUR_COMMENTAIRE),
      created_at: new Date().toISOString(),
      is_mine: true,
      can_delete: false,
    };
    setOccupe(true);
    setErreur(null);
    const r = await geste({
      appliquer: () => {
        setComs((l) => [...l, temp]);
        setTexte('');
      },
      serveur: () => commenter(String(id), brouillon),
      annuler: () => {
        setComs((l) => l.filter((x) => x.id !== temp.id));
        setTexte((t) => t || brouillon);
      },
    });
    setOccupe(false);
    if (!r.ok) {
      setErreur(messageErreur(codeErreur(r.erreur)));
      return false;
    }
    return true;
  };

  // la feuille « Plus d'options » d'un commentaire (le tien : seulement Supprimer)
  const optionsDe = (cm: Commentaire) =>
    setOptions({ genre: 'commentaire', id: cm.id, auteurId: cm.author, pseudo: cm.pseudo, aMoi: cm.is_mine, peutSupprimer: cm.can_delete });
  // bloqué : tous ses commentaires sortent tout de suite ; supprimé : celui là seulement
  const retirerCom = (quoi: Retrait, x: CibleOptions) => {
    if (quoi === 'bloque') setComs((l) => l.filter((cm) => cm.author !== x.auteurId));
    else if (quoi === 'supprime') setComs((l) => l.filter((cm) => cm.id !== x.id));
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView ref={defileRef} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <EnTete titre={traduire('Publication')} onRetour={() => router.back()} repli="/fil" zoneSure="insets" style={{ marginHorizontal: -16 }} />
        <SocialPasPret etat={social} />
        {pub ? (
          <CartePublication
            p={pub}
            onRetiree={() => router.back()}
          />
        ) : pub === null ? (
          <Message texte={erreur ?? traduire('Cette publication n’est plus disponible.')} />
        ) : social.etape === 'pret' || social.etape === 'chargement' ? (
          <SquelettePublication />
        ) : null}

        {pub ? (
          <View style={{ gap: 10 }} onLayout={(e) => { hautListe.current = e.nativeEvent.layout.y; allerAuVise(); }}>
            {coms.map((cm) => {
              const envoi = cm.id.startsWith('envoi_');
              return (
              <Pressable
                key={cm.id}
                onLayout={(e) => { hauts.current.set(cm.id, e.nativeEvent.layout.y); if (cm.id === vise) allerAuVise(); }}
                disabled={envoi}
                onLongPress={() => optionsDe(cm)}
                delayLongPress={320}
                accessibilityHint={cm.is_mine ? traduire('Appui long pour supprimer') : traduire('Appui long pour signaler')}
                // 8 décembre 2026 (accessibilité) : supprimer ou signaler aussi depuis le menu du lecteur d'écran
                accessibilityActions={envoi ? undefined : [{ name: 'longpress', label: cm.is_mine ? traduire('Supprimer') : traduire('Plus d’options') }]}
                onAccessibilityAction={(ev) => {
                  if (ev.nativeEvent.actionName === 'longpress') optionsDe(cm);
                }}
                accessibilityLabel={`${cm.pseudo}, ${cm.body}`}
                style={{ flexDirection: 'row', gap: 10, padding: 12, borderRadius: 18, opacity: envoi ? 0.55 : 1, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.04)' : c.background }}
              >
                {cm.id === vise ? (
                  <Animated.View
                    pointerEvents="none"
                    style={[StyleSheet.absoluteFill, { borderRadius: 18, borderWidth: 1.5, borderColor: c.accent, backgroundColor: c.accentTint, opacity: lueur }]}
                  />
                ) : null}
                <Avatar cle={cm.avatar_key} taille={36} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Ink size={13.5} weight="black">
                    {cm.pseudo}
                    <Ink size={12} weight="medium" color={c.textMuted}>{`  ${envoi ? traduire('Envoi') : ilYA(cm.created_at)}`}</Ink>
                  </Ink>
                  <Ink size={15} weight="medium" style={{ lineHeight: 21 }}>
                    {cm.body}
                  </Ink>
                </View>
                {!cm.is_mine && !envoi ? (
                  <Pressable
                    onPress={() => optionsDe(cm)}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={traduire('Plus d’options')}
                    accessibilityHint={traduire('Signaler ou bloquer {0}', cm.pseudo)}
                    style={({ pressed }) => ({ width: 44, height: 44, marginTop: -8, marginRight: -8, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : 'transparent' })}
                  >
                    <Ink size={20} weight="black" color={c.textSecondary}>
                      ···
                    </Ink>
                  </Pressable>
                ) : null}
              </Pressable>
              );
            })}
            <Champ
              value={texte}
              onChangeText={(t) => setTexte(t.slice(0, LONGUEUR_COMMENTAIRE))}
              placeholder={traduire('Ton commentaire')}
              multiline
              maxLength={LONGUEUR_COMMENTAIRE}
              autoCorrect
              style={{ fontSize: 15, fontWeight: '600', textAlign: 'left', paddingVertical: 12, minHeight: 56 }}
              accessibilityLabel={traduire('Ton commentaire')}
            />
            <Message texte={erreur} erreur />
            <BoutonPrincipal label={traduire('Commenter')} confirmer={traduire('Commentaire envoyé')} onPress={envoyer} loading={occupe} disabled={occupe || !texte.trim()} />
          </View>
        ) : null}
      </ScrollView>
      {options ? <FeuilleOptions cible={options} onFermer={() => setOptions(null)} onRetire={retirerCom} onSupprimer={(x) => supprimerCommentaire(x.id)} /> : null}
    </KeyboardAvoidingView>
  );
}
