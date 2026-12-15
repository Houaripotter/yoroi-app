/**
 * 14 décembre 2026 (Houari, écran Partager : « on se perd », « je peux même pas mettre le pseudo que je veux »,
 * « je veux partager ça me dit non »). Les deux feuilles qui montent du bas de l'écran Partager :
 *  - FeuillePersonnaliser : le fond, Cacher mes charges, Nom sur tes cartes (prénom, @pseudo, ton texte, rien).
 *    Les réglages n'encombrent plus l'écran.
 *  - FeuillePublier : « Où publier ? ». Des cases simples (Mes amis YOROI, Tout YOROI, INRO), un petit mot facultatif,
 *    un résumé de qui verra la carte, puis Publier. Le choix est retenu. Chaque blocage (pas connecté, règles,
 *    filtre, réseau, carte pas prête, image trop lourde, INRO) a un message clair et le bouton qui débloque.
 *    La carte part en entier, jamais recadrée (preparerPhoto garde ses proportions).
 */
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, DeviceEventEmitter, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { fontStyle } from '@/components/yoroi/fonts';
import { Icon } from '@/components/yoroi/v2/espace/ui';
import { CroixFermer } from '@/components/yoroi/v2/ui/FermerFeuille';
import { traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { notificationAsync, NotificationFeedbackType, selectionAsync } from '@/lib/v2/vibrations';
import { NOMS_FONDS, ORDRE_FONDS } from '@/components/yoroi/v2/partage/CartesClassiques';
import type { FondClassique } from '@/components/yoroi/v2/partage/CartesClassiques';
import { LONGUEUR_NOM_LIBRE, ecrireChoixNomCarte, etiquetteNomLibre, nomDeDepart, ouvreLeChamp, validerNomLibre } from '@/lib/v2/partage/nomCarte';
import type { ChoixNomCarte } from '@/lib/v2/partage/nomCarte';
import type { CardIdentity } from '@/lib/v2/partage/identity';
import { blocageDe, choixDeDepart, ecrireOuPublier, lireOuPublier, peutPublier, resumeOu, toucherYoroi, visibiliteDe } from '@/lib/v2/partage/ouPublier';
import type { Blocage, CibleYoroi, OuPublier } from '@/lib/v2/partage/ouPublier';
import { accepterRegles, LONGUEUR_TEXTE, partagerDansInro, preparerPhoto, publier, reglesAcceptees } from '@/lib/v2/social/fil';
import type { ResumePublication } from '@/lib/v2/social/fil';
import { codeErreur, lireMonProfil } from '@/lib/v2/social/compte';
import type { MonProfil } from '@/lib/v2/social/compte';
import { idConnecte, reprendreCompteExistant, serveurConfigure } from '@/lib/v2/social/supabase';
import { lireProfilInro } from '@/lib/v2/social/photoProfil';

/** Le cadre commun : un voile, une feuille qui monte du bas, une poignée, un titre et la croix */
function FeuilleBas({ visible, titre, onClose, children }: { visible: boolean; titre: string; onClose: () => void; children: React.ReactNode }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={traduire('Fermer')} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.35)' }} />
        <View style={{ maxHeight: '88%', backgroundColor: c.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingBottom: insets.bottom + 12 }}>
          <View style={{ alignItems: 'center', paddingTop: 8 }}>
            <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: c.border }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 6 }}>
            <Ink size={20} weight="black">{titre}</Ink>
            <CroixFermer onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 8, gap: 14 }} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Pastille({ actif, label, onPress, crayon }: { actif: boolean; label: string; onPress: () => void; crayon?: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: actif }} accessibilityLabel={label} accessibilityHint={crayon ? traduire('Touche pour modifier le nom') : undefined} style={{ minHeight: 40, paddingHorizontal: 16, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: actif ? c.ink : c.surface, borderWidth: actif ? 0 : 1, borderColor: c.border }}>
      <Ink size={14} weight="extraBold" color={actif ? c.background : c.ink} numberOfLines={1}>{label}</Ink>
      {crayon ? <Icon name="pencil" size={13} color={c.background} /> : null}
    </Pressable>
  );
}

function Rubrique({ texte }: { texte: string }) {
  const { theme } = useYoroiTheme();
  return <Ink size={12} weight="black" color={theme.colors.textSecondary} style={{ letterSpacing: 1.2 }}>{texte.toUpperCase()}</Ink>;
}

/** Le gros bouton plein de la feuille */
function GrosBouton({ label, onPress, occupe, inactif, testID }: { label: string; onPress: () => void; occupe?: boolean; inactif?: boolean; testID?: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <Pressable testID={testID} onPress={onPress} disabled={occupe || inactif} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!(occupe || inactif), busy: !!occupe }} style={({ pressed }) => ({ minHeight: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.ink, opacity: inactif ? 0.35 : pressed ? 0.8 : 1 })}>
      {occupe ? <ActivityIndicator color={c.background} /> : <Ink size={16.5} weight="black" color={c.background}>{label}</Ink>}
    </Pressable>
  );
}

function LienTexte({ label, onPress }: { label: string; onPress: () => void }) {
  const { theme } = useYoroiTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'center', paddingHorizontal: 12 }}>
      <Ink size={14.5} weight="extraBold" color={theme.colors.accentText}>{label}</Ink>
    </Pressable>
  );
}

// ─────────────────────────────── Personnaliser ───────────────────────────────

export function FeuillePersonnaliser({
  visible,
  onClose,
  fond,
  onFond,
  onChangerPhoto,
  cacher,
  onCacher,
  ident,
  onStyle,
  ecrireNom,
}: {
  visible: boolean;
  onClose: () => void;
  fond: FondClassique;
  onFond: (f: FondClassique) => void;
  onChangerPhoto: () => void;
  cacher: boolean;
  onCacher: (v: boolean) => void;
  ident: CardIdentity;
  /** ouvre l'atelier de style d'une carte de Mes cartes (absent pour une carte classique) */
  onStyle?: (() => void) | null;
  /** 15 décembre 2026 : la feuille s'ouvre directement sur le champ du nom (le raccourci « Nom sur tes cartes » de l'écran) */
  ecrireNom?: boolean;
}) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  // 15 décembre 2026 (Houari : « je veux pouvoir écrire le nom ou le surnom que je veux, et le modifier quand je
  // veux ») : la puce du nom libre montre ce nom ; la toucher quand elle est choisie (ou sans nom encore écrit)
  // ouvre le champ, déjà rempli avec le nom actuel, et OK enregistre. Même stockage que partout (nomCarte.ts).
  const [libre, setLibre] = useState(ident.nomLibre);
  const [choix, setChoix] = useState<ChoixNomCarte>(ident.choixNom);
  const [edition, setEdition] = useState(false);
  const [saisie, setSaisie] = useState('');
  const champ = useRef<TextInput>(null);
  const ouvrirChamp = () => {
    setSaisie(nomDeDepart(libre, ident.nomCarte));
    setEdition(true);
    setTimeout(() => champ.current?.focus(), 120);
  };
  useEffect(() => {
    if (!visible) return;
    setLibre(ident.nomLibre);
    setChoix(ident.choixNom);
    setEdition(false);
    if (ecrireNom) {
      setSaisie(nomDeDepart(ident.nomLibre, ident.nomCarte));
      setEdition(true);
      setTimeout(() => champ.current?.focus(), 350);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const prenom = (ident.name || '').trim();
  const pseudo = (ident.pseudo ?? '').replace(/^@+/, '').trim();
  const choisir = (ch: ChoixNomCarte) => {
    void selectionAsync();
    if (ouvreLeChamp(ch, choix, libre)) return ouvrirChamp();
    setEdition(false);
    setChoix(ch);
    void ecrireChoixNomCarte(ch).then(() => DeviceEventEmitter.emit('YOROI_PROFILE_CHANGED'));
  };
  const valider = () => {
    setEdition(false);
    void validerNomLibre(saisie, ident.pseudo).then(({ nom, choix: ch }) => {
      setLibre(nom);
      setChoix(ch);
      DeviceEventEmitter.emit('YOROI_PROFILE_CHANGED');
    });
  };

  const nomEcrit = etiquetteNomLibre(libre);
  const choixNoms: { ch: ChoixNomCarte; label: string }[] = [
    ...(prenom ? [{ ch: 'prenom' as const, label: prenom }] : []),
    ...(pseudo ? [{ ch: 'pseudo' as const, label: `@${pseudo}` }] : []),
    { ch: 'libre', label: nomEcrit || traduire('Écrire mon nom') },
    { ch: 'rien', label: traduire('Rien') },
  ];

  return (
    <FeuilleBas visible={visible} titre={traduire('Personnaliser')} onClose={onClose}>
      <View style={{ gap: 10 }}>
        <Rubrique texte={traduire('LE FOND')} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ORDRE_FONDS.map((f) => <Pastille key={f} actif={fond === f} label={NOMS_FONDS[f]} onPress={() => onFond(f)} />)}
        </View>
        {fond === 'photo' ? <LienTexte label={traduire('Changer de photo')} onPress={onChangerPhoto} /> : null}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.surface, borderRadius: 16, paddingHorizontal: 16, minHeight: 60 }}>
        <View style={{ flex: 1 }}>
          <Ink size={15} weight="extraBold">{traduire('Cacher mes charges')}</Ink>
          <Ink size={12} color={c.textSecondary}>{traduire('Les kilos ne s’affichent plus sur la carte')}</Ink>
        </View>
        <Switch value={cacher} onValueChange={onCacher} accessibilityLabel={traduire('Cacher mes charges')} />
      </View>

      <View style={{ gap: 10 }}>
        <Rubrique texte={traduire('NOM SUR TES CARTES')} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {choixNoms.map((x) => (
            <Pastille key={x.ch} actif={choix === x.ch} label={x.label} crayon={x.ch === 'libre' && choix === 'libre' && !edition} onPress={() => choisir(x.ch)} />
          ))}
        </View>
        {edition ? (
          <View style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TextInput
              ref={champ}
              value={saisie}
              onChangeText={(t) => setSaisie(t.replace(/\n/g, ' ').slice(0, LONGUEUR_NOM_LIBRE))}
              onSubmitEditing={valider}
              placeholder={traduire('Ton nom ou ton pseudo')}
              placeholderTextColor={c.textMuted}
              maxLength={LONGUEUR_NOM_LIBRE}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="done"
              accessibilityLabel={traduire('Ton nom ou ton pseudo')}
              style={[fontStyle('extraBold'), { flex: 1, minHeight: 52, borderRadius: 16, paddingHorizontal: 16, fontSize: 16, color: c.ink, backgroundColor: c.surface, borderWidth: 1.5, borderColor: c.accent }]}
            />
            <Pressable
              testID="partage-nom-ok"
              onPress={valider}
              accessibilityRole="button"
              accessibilityLabel={traduire('OK')}
              style={({ pressed }) => ({ minHeight: 52, minWidth: 64, paddingHorizontal: 16, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.ink, opacity: pressed ? 0.8 : 1 })}
            >
              <Ink size={15.5} weight="black" color={c.background}>{traduire('OK')}</Ink>
            </Pressable>
            </View>
            <Ink size={12} weight="bold" color={c.textMuted} style={{ textAlign: 'right' }}>{`${Array.from(saisie).length} / ${LONGUEUR_NOM_LIBRE}`}</Ink>
          </View>
        ) : null}
      </View>

      {onStyle ? <LienTexte label={traduire('Changer le style de cette carte')} onPress={onStyle} /> : null}
    </FeuilleBas>
  );
}

// ─────────────────────────────── Où publier ? ───────────────────────────────

/** Une image trop lourde pour le serveur (plus de 2 Mo) : plus petite et plus compressée, toujours en entier */
async function alleger(uri: string): Promise<string> {
  const M = await import('expo-image-manipulator');
  const r = await M.manipulateAsync(uri, [{ resize: { width: 900 } }], { compress: 0.5, format: M.SaveFormat.JPEG });
  return r.uri;
}

type EtatCompte = { etape: 'verif' } | { etape: 'pas_pret' } | { etape: 'hors_ligne' } | { etape: 'pret'; moi: MonProfil };

function CaseOu({ coche, titre, sous, onPress }: { coche: boolean; titre: string; sous: string; onPress: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  return (
    <Pressable
      onPress={() => {
        void selectionAsync();
        onPress();
      }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: coche }}
      accessibilityLabel={titre}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingHorizontal: 16, borderRadius: 18, backgroundColor: c.surface, borderWidth: 2, borderColor: coche ? c.accent : 'transparent', opacity: pressed ? 0.85 : 1 })}
    >
      <View style={{ width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: coche ? c.accent : 'transparent', borderWidth: coche ? 0 : 2, borderColor: c.border }}>
        {coche ? <Icon name="check" size={17} color="#FFFFFF" stroke={3} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Ink size={15.5} weight="extraBold">{titre}</Ink>
        <Ink size={12.5} color={c.textSecondary}>{sous}</Ink>
      </View>
    </Pressable>
  );
}

/** Le message d'un blocage et le bouton qui débloque */
function BoiteBlocage({ b, onAction }: { b: Blocage; onAction: () => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const label = {
    connecter: traduire('Me connecter'),
    regles: traduire('Lire et accepter les règles'),
    reessayer: traduire('Réessayer'),
    changer_texte: traduire('Changer mon petit mot'),
    partager_ailleurs: traduire('Partager ailleurs'),
  }[b.action];
  return (
    <View accessibilityLiveRegion="polite" style={{ gap: 10, padding: 14, borderRadius: 18, backgroundColor: c.dangerTint }}>
      <Ink size={14.5} weight="bold" color={c.ink} style={{ lineHeight: 20 }}>{b.message}</Ink>
      <Pressable onPress={onAction} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ minHeight: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.background, opacity: pressed ? 0.8 : 1 })}>
        <Ink size={15} weight="black" color={c.ink}>{label}</Ink>
      </Pressable>
    </View>
  );
}

export function FeuillePublier({
  visible,
  onClose,
  dessinerImage,
  resume,
  onPartagerAilleurs,
}: {
  visible: boolean;
  onClose: () => void;
  /** la carte affichée, capturée en haute définition (null si elle n'a pas pu se dessiner) */
  dessinerImage: () => Promise<string | null>;
  /** le résumé de séance joint (déjà sans les charges si elles sont cachées), ou null */
  resume: ResumePublication | null;
  onPartagerAilleurs: () => void;
}) {
  const router = useRouter();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [compte, setCompte] = useState<EtatCompte>({ etape: 'verif' });
  const [aInro, setAInro] = useState(false);
  const [ou, setOu] = useState<OuPublier>({ yoroi: 'amis', inro: false });
  const [texte, setTexte] = useState('');
  const [regles, setRegles] = useState(true);
  const [vueRegles, setVueRegles] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [blocage, setBlocage] = useState<Blocage | null>(null);
  const [fait, setFait] = useState(false);
  // une publication YOROI déjà partie, une image déjà prête : un « Réessayer » ne publie jamais deux fois
  const idYoroi = useRef<string | null>(null);
  const inroFait = useRef(false);
  const image = useRef<string | null>(null);
  const champ = useRef<TextInput>(null);

  const verifier = async () => {
    setCompte({ etape: 'verif' });
    try {
      if (!serveurConfigure() || !(await reprendreCompteExistant()) || !(await idConnecte())) return setCompte({ etape: 'pas_pret' });
      const moi = await lireMonProfil();
      if (!moi) return setCompte({ etape: 'pas_pret' });
      const [inro, garde, ok] = await Promise.all([lireProfilInro().then((p) => !!p).catch(() => false), lireOuPublier(), reglesAcceptees()]);
      setAInro(inro);
      setOu(choixDeDepart(garde, moi.private_account !== false, inro));
      setRegles(ok);
      setCompte({ etape: 'pret', moi });
    } catch (e) {
      logger.warn('[partage] où publier', e);
      setCompte({ etape: 'hors_ligne' });
    }
  };

  // à chaque ouverture : tout repart de zéro, et le compte est relu (tu reviens peut être de la connexion)
  useEffect(() => {
    if (!visible) return;
    setBlocage(null);
    setFait(false);
    setVueRegles(false);
    setTexte('');
    idYoroi.current = null;
    inroFait.current = false;
    image.current = null;
    void verifier();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const envoyer = async (reglesOk: boolean = regles) => {
    if (envoi || compte.etape !== 'pret' || !peutPublier(ou, aInro)) return;
    if (!reglesOk) {
      setVueRegles(true);
      return;
    }
    setEnvoi(true);
    setBlocage(null);
    const mot = texte.trim();
    try {
      void ecrireOuPublier(ou);
      // la visibilité de CETTE publication : ton compte ne change pas
      const visibilite = visibiliteDe(ou);
      if (!image.current) {
        const brut = await dessinerImage();
        if (!brut) throw new Error('carte_pas_prete');
        image.current = await preparerPhoto(brut, 1080);
      }
      if (ou.yoroi && !idYoroi.current) {
        try {
          idYoroi.current = await publier({ texte: mot, resume, photoUri: image.current, visibilite });
        } catch (e) {
          if (codeErreur(e) !== 'photo_trop_lourde') throw e;
          // trop lourde : la même carte, plus légère, et on repart sans rien te demander
          image.current = await alleger(image.current);
          idYoroi.current = await publier({ texte: mot, resume, photoUri: image.current, visibilite });
        }
      }
      if (aInro && ou.inro && !inroFait.current) {
        const points = await partagerDansInro({ texte: mot, resume, photoUri: image.current, postYoroi: idYoroi.current });
        if (points === null) {
          setBlocage(blocageDe(idYoroi.current ? 'inro_apres_yoroi' : 'inro'));
          return;
        }
        inroFait.current = true;
      }
      void notificationAsync(NotificationFeedbackType.Success);
      setFait(true);
    } catch (e) {
      const code = codeErreur(e);
      logger.warn('[partage] publier', code);
      setBlocage(blocageDe(code, !!mot));
    } finally {
      setEnvoi(false);
    }
  };

  const debloquer = (b: Blocage) => {
    if (b.action === 'connecter') {
      onClose();
      router.push('/classements' as never);
    } else if (b.action === 'regles') setVueRegles(true);
    else if (b.action === 'changer_texte') {
      setBlocage(null);
      champ.current?.focus();
    } else if (b.action === 'partager_ailleurs') {
      onClose();
      onPartagerAilleurs();
    } else if (compte.etape !== 'pret') void verifier();
    else void envoyer();
  };

  const accepter = async () => {
    await accepterRegles().catch((e) => logger.warn('[partage] règles', e));
    setRegles(true);
    setVueRegles(false);
    // les règles acceptées, la publication part tout de suite
    void envoyer(true);
  };

  let corps: React.ReactNode;
  if (compte.etape === 'verif') {
    corps = <ActivityIndicator color={c.accent} style={{ marginVertical: 28 }} />;
  } else if (compte.etape === 'pas_pret') {
    corps = <BoiteBlocage b={blocageDe('pas_pret')} onAction={() => debloquer(blocageDe('pas_pret'))} />;
  } else if (compte.etape === 'hors_ligne') {
    corps = <BoiteBlocage b={blocageDe('reseau')} onAction={() => void verifier()} />;
  } else if (fait) {
    corps = (
      <View style={{ alignItems: 'center', gap: 10, paddingVertical: 10 }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="check" size={34} color="#FFFFFF" stroke={3} />
        </View>
        <Ink size={20} weight="black">{traduire('C’est publié')}</Ink>
        {resumeOu(ou, aInro).lignes.map((l) => (
          <Ink key={l} size={13.5} color={c.textSecondary} style={{ textAlign: 'center' }}>{l}</Ink>
        ))}
        <View style={{ alignSelf: 'stretch', marginTop: 8, gap: 4 }}>
          <GrosBouton label={traduire('Fermer')} onPress={onClose} />
          {ou.yoroi ? (
            <LienTexte
              label={traduire('Voir le fil')}
              onPress={() => {
                onClose();
                router.push('/fil' as never);
              }}
            />
          ) : null}
        </View>
      </View>
    );
  } else if (vueRegles) {
    corps = (
      <View style={{ gap: 12 }}>
        <Ink size={17} weight="black">{traduire('Les règles de la communauté')}</Ink>
        <Ink size={14} color={c.textSecondary} style={{ lineHeight: 20 }}>
          {traduire('Pas de nudité ni de contenu sexuel. Pas de violence choquante. Pas de haine, de harcèlement ni de moquerie. Pas de spam.\n\nChaque photo et chaque texte sont vérifiés avant d’être publiés. Un contenu signalé par trois personnes est masqué, puis revu sous 24 heures. Un compte qui ne respecte pas ces règles est retiré.\n\nTolérance zéro.')}
        </Ink>
        <GrosBouton testID="partage-accepter-regles" label={traduire('J’accepte et je publie')} onPress={() => void accepter()} occupe={envoi} />
        <LienTexte label={traduire('Retour')} onPress={() => setVueRegles(false)} />
      </View>
    );
  } else {
    const r = resumeOu(ou, aInro);
    const cocher = (cible: CibleYoroi) => {
      setBlocage(null);
      setOu((x) => toucherYoroi(x, cible));
    };
    corps = (
      <>
        <View style={{ gap: 10 }}>
          <CaseOu coche={ou.yoroi === 'amis'} titre={traduire('Mes amis YOROI')} sous={traduire('Le fil de tes amis')} onPress={() => cocher('amis')} />
          <CaseOu coche={ou.yoroi === 'public'} titre={traduire('Tout YOROI')} sous={traduire('Public, aussi dans Découvrir')} onPress={() => cocher('public')} />
          {aInro ? (
            <CaseOu
              coche={ou.inro}
              titre="INRO"
              sous={traduire('Tes amis INRO')}
              onPress={() => {
                setBlocage(null);
                setOu((x) => ({ ...x, inro: !x.inro }));
              }}
            />
          ) : null}
        </View>

        <TextInput
          ref={champ}
          value={texte}
          onChangeText={(t) => setTexte(t.slice(0, LONGUEUR_TEXTE))}
          placeholder={traduire('Un petit mot (facultatif)')}
          placeholderTextColor={c.textMuted}
          multiline
          maxLength={LONGUEUR_TEXTE}
          accessibilityLabel={traduire('Un petit mot (facultatif)')}
          style={[fontStyle('bold'), { minHeight: 52, maxHeight: 110, borderRadius: 16, paddingHorizontal: 16, paddingTop: 15, paddingBottom: 12, fontSize: 15, color: c.ink, backgroundColor: c.surface, textAlignVertical: 'top' }]}
        />

        <View style={{ gap: 4 }} accessible accessibilityRole="text">
          {r.lignes.map((l) => (
            <Ink key={l} size={13.5} weight="bold" color={c.textSecondary} style={{ lineHeight: 19 }}>{l}</Ink>
          ))}
          <Ink size={12} color={c.textMuted}>{traduire('Jamais ton poids ni tes données santé.')}</Ink>
        </View>

        {blocage ? <BoiteBlocage b={blocage} onAction={() => debloquer(blocage)} /> : null}

        <GrosBouton testID="partage-publier-envoyer" label={traduire('Publier')} onPress={() => void envoyer()} occupe={envoi} inactif={!peutPublier(ou, aInro)} />
      </>
    );
  }

  return (
    <FeuilleBas visible={visible} titre={fait ? traduire('Publier') : traduire('Où publier ?')} onClose={onClose}>
      {corps}
    </FeuilleBas>
  );
}
