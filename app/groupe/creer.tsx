/**
 * Groupes, étape 3 (8 décembre 2026) : créer un groupe en 3 petits écrans.
 * 1. Le nom et la photo. 2. Le type, en pastilles (Club, Salle, Équipe, Autre).
 * 3. La description, et Ouvert ou Sur demande (« Sur demande » arrive bientôt, désactivé pour l'instant).
 * À la fin : le code, le lien et le QR code, avec Partager.
 */
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { Camera, Check, Lock, Share2, Unlock } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { BoutonTexte, Carte, Champ, Message, tapLeger } from '@/components/yoroi/v2/classements/kit';
import { QrCode } from '@/components/yoroi/v2/classements/QrCode';
import { useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { PhotoGroupe } from '@/components/yoroi/v2/groupes/PhotoGroupe';
import { CarteChatRequis, CarteGroupesBientot } from '@/components/yoroi/v2/groupes/PartieGroupes';
import { messageGroupe, nomGenre } from '@/components/yoroi/v2/groupes/textesGroupes';
import { traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { creerGroupe, envoyerPhotoGroupe, mesGroupes, modifierGroupe, motErreur } from '@/lib/v2/social/groupes';
import { codeLisible, DESCRIPTION_MAX, descriptionValide, GENRES, lienGroupe, NOM_MAX, nomNet, nomValide } from '@/lib/v2/social/groupesLogique';
import type { GenreGroupe } from '@/lib/v2/social/groupesLogique';

type Acces = 'chargement' | 'ok' | 'chat_requis' | 'indisponible';

export default function CreerGroupeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const bleu = useTeinte('bleu');
  const [acces, setAcces] = useState<Acces>('chargement');
  const [etape, setEtape] = useState<1 | 2 | 3 | 4>(1);
  const [nom, setNom] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [genre, setGenre] = useState<GenreGroupe | null>(null);
  const [description, setDescription] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [cree, setCree] = useState<{ id: string; code: string } | null>(null);

  // le compte Chat est obligatoire : on le vérifie avant de faire remplir quoi que ce soit
  useEffect(() => {
    mesGroupes()
      .then(() => setAcces('ok'))
      .catch((e) => {
        const mot = motErreur(e);
        setAcces(mot === 'chat_requis' ? 'chat_requis' : mot === 'indisponible' ? 'indisponible' : 'ok');
      });
  }, []);

  const choisirPhoto = async () => {
    try {
      const r = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9, allowsEditing: true, aspect: [1, 1], selectionLimit: 1 });
      if (r.canceled || !r.assets?.[0]) return;
      setPhoto(r.assets[0].uri);
    } catch (e) {
      logger.warn('[groupes] photo', e);
      setErreur(traduire('Cette photo ne s’ouvre pas. Essaie une autre.'));
    }
  };

  const creer = async () => {
    if (!genre || occupe) return;
    setOccupe(true);
    setErreur(null);
    try {
      const r = await creerGroupe({ nom: nomNet(nom), genre, description: description.trim() });
      if (photo) {
        // le groupe existe déjà : une photo qui ne part pas ne bloque rien, elle se remet depuis la page du groupe
        try {
          await modifierGroupe(r.id, { photo_path: await envoyerPhotoGroupe(r.id, photo) });
        } catch (e) {
          logger.warn('[groupes] photo du nouveau groupe', e);
        }
      }
      setCree({ id: r.id, code: r.code });
      setEtape(4);
    } catch (e) {
      setErreur(messageGroupe(motErreur(e)));
    } finally {
      setOccupe(false);
    }
  };

  const partager = () => {
    if (!cree) return;
    void Share.share({ message: traduire('Rejoins mon groupe {0} sur YOROI : {1} (code {2})', nomNet(nom), lienGroupe('yoroi', cree.code), codeLisible(cree.code)) });
  };

  const retour = () => {
    if (etape > 1 && etape < 4) {
      setErreur(null);
      setEtape((e) => (e - 1) as 1 | 2 | 3);
    } else router.back();
  };

  const titre = etape === 4 ? traduire('Ton groupe est prêt') : traduire('Créer un groupe');
  const sous = etape < 4 ? traduire('Étape {0} sur 3', etape) : undefined;

  let contenu: React.ReactNode = null;
  if (acces === 'chat_requis') contenu = <CarteChatRequis />;
  else if (acces === 'indisponible') contenu = <CarteGroupesBientot />;
  else if (acces === 'ok' && etape === 1) {
    contenu = (
      <Carte>
        <Pressable onPress={() => { tapLeger(); void choisirPhoto(); }} accessibilityRole="button" accessibilityLabel={photo ? traduire('Changer la photo du groupe') : traduire('Ajouter une photo au groupe')} style={{ alignSelf: 'center', alignItems: 'center', gap: 8 }}>
          <View>
            <PhotoGroupe uriLocale={photo} taille={104} />
            <View style={{ position: 'absolute', right: -4, bottom: -4, width: 36, height: 36, borderRadius: 18, backgroundColor: c.accent, borderWidth: 3, borderColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
              <Camera size={17} color="#FFFFFF" strokeWidth={2.4} />
            </View>
          </View>
          <Ink size={13.5} weight="extraBold" color={c.accentText}>{photo ? traduire('Changer la photo') : traduire('Ajouter une photo')}</Ink>
        </Pressable>
        <Ink size={15} weight="black">{traduire('Le nom du groupe')}</Ink>
        <Champ value={nom} onChangeText={setNom} placeholder={traduire('Ex : JJB du mardi')} maxLength={NOM_MAX} autoFocus returnKeyType="next" accessibilityLabel={traduire('Le nom du groupe')} />
        <Ink size={12.5} weight="medium" color={c.textSecondary} style={{ textAlign: 'center' }}>{traduire('{0} caractères au plus. Visible par ceux qui ont le code.', NOM_MAX)}</Ink>
        <BoutonPrincipal label={traduire('Continuer')} disabled={!nomValide(nom)} onPress={() => { setErreur(null); setEtape(2); }} />
      </Carte>
    );
  } else if (acces === 'ok' && etape === 2) {
    contenu = (
      <Carte>
        <Ink size={19} weight="black" style={{ textAlign: 'center' }} accessibilityRole="header">{traduire('C’est quel genre de groupe ?')}</Ink>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
          {GENRES.yoroi.map((g) => {
            const on = genre === g;
            return (
              <Pressable key={g} onPress={() => { tapLeger(); setGenre(g); }} accessibilityRole="radio" accessibilityState={{ selected: on }} style={({ pressed }) => ({ minHeight: 48, paddingHorizontal: 20, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: on ? bleu.texte : c.divider, backgroundColor: on ? bleu.fond : pressed ? c.fillSoft : c.background })}>
                {on ? <Check size={16} color={bleu.texte} strokeWidth={3} /> : null}
                <Ink size={15} weight="black" color={on ? bleu.texte : c.ink}>{nomGenre(g)}</Ink>
              </Pressable>
            );
          })}
        </View>
        <BoutonPrincipal label={traduire('Continuer')} disabled={!genre} onPress={() => { setErreur(null); setEtape(3); }} />
      </Carte>
    );
  } else if (acces === 'ok' && etape === 3) {
    contenu = (
      <Carte>
        <Ink size={15} weight="black">{traduire('Une description')}</Ink>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder={traduire('Les horaires, le lieu, l’esprit du groupe (facultatif)')}
          placeholderTextColor={c.textMuted}
          multiline
          maxLength={DESCRIPTION_MAX}
          accessibilityLabel={traduire('Une description')}
          style={{ minHeight: 110, borderRadius: 16, padding: 14, fontSize: 16, fontWeight: '600', color: c.ink, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : c.background, textAlignVertical: 'top' }}
        />
        <Ink size={12} weight="bold" color={c.textMuted} style={{ textAlign: 'right' }}>{`${description.length}/${DESCRIPTION_MAX}`}</Ink>
        <Ink size={15} weight="black">{traduire('Qui peut entrer ?')}</Ink>
        <View style={{ gap: 10 }}>
          <View accessibilityRole="radio" accessibilityState={{ selected: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, borderWidth: 1.5, borderColor: bleu.texte, backgroundColor: bleu.fond }}>
            <Unlock size={20} color={bleu.texte} strokeWidth={2.4} />
            <View style={{ flex: 1 }}>
              <Ink size={15} weight="black" color={bleu.texte}>{traduire('Ouvert')}</Ink>
              <Ink size={12.5} weight="medium" color={bleu.texte}>{traduire('Toute personne qui a le code entre tout de suite')}</Ink>
            </View>
            <Check size={18} color={bleu.texte} strokeWidth={3} />
          </View>
          <View accessibilityRole="radio" accessibilityState={{ selected: false, disabled: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: c.divider, opacity: 0.55 }}>
            <Lock size={20} color={c.textSecondary} strokeWidth={2.4} />
            <View style={{ flex: 1 }}>
              <Ink size={15} weight="black" color={c.textSecondary}>{traduire('Sur demande')}</Ink>
              <Ink size={12.5} weight="medium" color={c.textSecondary}>{traduire('Un admin accepte chaque arrivée')}</Ink>
            </View>
            <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: c.fillSubtle }}>
              <Ink size={11} weight="black" color={c.textSecondary}>{traduire('bientôt')}</Ink>
            </View>
          </View>
        </View>
        <Message texte={erreur} erreur />
        <BoutonPrincipal label={traduire('Créer le groupe')} loading={occupe} disabled={occupe || !descriptionValide(description)} onPress={() => void creer()} />
      </Carte>
    );
  } else if (etape === 4 && cree) {
    contenu = (
      <Carte style={{ alignItems: 'center' }}>
        <PhotoGroupe uriLocale={photo} taille={72} />
        <Ink size={21} weight="black" style={{ textAlign: 'center' }}>{nomNet(nom)}</Ink>
        <Ink size={14} weight="medium" color={c.textSecondary} style={{ textAlign: 'center' }}>{traduire('Partage le code, le lien ou le QR code. Le code marche 7 jours, tu peux en créer un autre depuis la page du groupe.')}</Ink>
        <QrCode texte={lienGroupe('yoroi', cree.code)} taille={200} accessibilityLabel={traduire('QR code du groupe')} />
        <View style={{ alignSelf: 'stretch', alignItems: 'center', borderRadius: 18, backgroundColor: bleu.fond, paddingVertical: 12 }}>
          <Ink size={12.5} weight="bold" color={bleu.texte}>{traduire('Code du groupe')}</Ink>
          <Ink size={30} weight="black" color={bleu.texte} style={{ letterSpacing: 4 }} selectable>{codeLisible(cree.code)}</Ink>
        </View>
        <Ink size={12.5} weight="medium" color={c.textSecondary} selectable>{lienGroupe('yoroi', cree.code)}</Ink>
        <View style={{ alignSelf: 'stretch', gap: 8 }}>
          <BoutonPrincipal label={traduire('Partager')} onPress={partager} icone={(col) => <Share2 size={20} color={col} strokeWidth={2.4} />} />
          <BoutonTexte label={traduire('Voir le groupe')} onPress={() => router.replace({ pathname: '/groupe/[id]', params: { id: cree.id } } as never)} />
        </View>
      </Carte>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
          <EnTete titre={titre} sousTitre={sous} onRetour={retour} repli="/(tabs)/amis" zoneSure="insets" style={{ marginHorizontal: -16 }} />
          {contenu}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
