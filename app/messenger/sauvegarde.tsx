/**
 * app/messenger/sauvegarde.tsx : sauvegarder et restaurer ses messages chiffrés
 *
 * 17 novembre 2026 (Houari) : « pour qu'il ne perde rien ». Un fichier fermé par un mot de passe
 * que seul l'utilisateur connaît, à ranger où il veut (iCloud Drive, Google Drive, Fichiers, mail).
 * On ne peut pas obliger le téléphone à sauvegarder : on le propose, et on rappelle la dernière date.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { Pressable } from 'react-native';
import { partagerFichier } from '@/lib/messenger/partagerFichier';
import * as DocumentPicker from 'expo-document-picker';
import { AppText } from '@/components/AppText';
import { Ionicons } from '@/components/IoniconsRTL';
import { tg, tOutsideReact } from '@/utils/i18n';
import * as Chiffre from '@/lib/messenger/chiffrement/messagerie';
import { MOT_DE_PASSE_MIN } from '@/lib/messenger/chiffrement/sauvegarde';
import { Fenetre, Xb } from '@/components/messenger/fenetre';
import { M, P, vivants } from '@/components/messenger/habillage';
// 21 novembre 2026 (Houari) : colonne de lecture sur iPad et Mac
import { COLONNE_LECTURE } from '@/lib/messenger/disposition';

const RAISONS: Record<string, string> = {
  mot_de_passe_faux: 'Mot de passe faux, ou fichier abîmé.',
  fichier_inconnu: "Ce fichier n'est pas une sauvegarde d'Yoroi Chat.",
  autre_compte: 'Cette sauvegarde appartient à un autre compte Yoroi Chat.',
  mot_de_passe_court: `Le mot de passe doit faire au moins ${MOT_DE_PASSE_MIN} caractères.`,
};
const raison = (e: unknown) => RAISONS[(e as Error)?.message] ?? 'Ça n’a pas marché. Réessaie dans un instant.';

export default function Sauvegarde() {
  const [derniere, setDerniere] = useState<string | null>(null);
  const [mdp, setMdp] = useState('');
  const [mdp2, setMdp2] = useState('');
  const [fichier, setFichier] = useState<{ uri: string; nom: string } | null>(null);
  const [mdpR, setMdpR] = useState('');
  const [occupe, setOccupe] = useState<null | 'sauver' | 'restaurer'>(null);
  const [etat, setEtat] = useState<string | null>(null);
  // 18 novembre 2026 (Houari) : voir ce qu'on tape, et garder le fichier créé pour le ranger quand on veut
  const [voir, setVoir] = useState(false);
  const [cree, setCree] = useState<string | null>(null);
  const [possible, setPossible] = useState<boolean | null>(null);

  useEffect(() => {
    void Chiffre.derniereSauvegarde().then(setDerniere);
    void Chiffre.chiffrementActif().then(setPossible).catch(() => setPossible(false));
  }, []);

  const ranger = async (chemin: string) => {
    try { await partagerFichier(chemin, 'application/octet-stream'); }
    catch { setEtat('La fenêtre pour ranger le fichier ne s’est pas ouverte. Réessaie avec le bouton ci dessous.'); }
  };

  const sauver = async () => {
    setEtat(null);
    if (mdp.length < MOT_DE_PASSE_MIN) { setEtat(RAISONS.mot_de_passe_court); return; }
    if (mdp !== mdp2) { setEtat('Les deux mots de passe ne sont pas les mêmes.'); return; }
    setOccupe('sauver');
    try {
      const r = await Chiffre.sauvegarder(mdp);
      setMdp(''); setMdp2('');
      setDerniere(new Date().toISOString());
      setCree(r.chemin);
      setEtat(tg('Sauvegarde prête : {0} messages. Range le fichier où tu veux.', r.nombre));
      await ranger(r.chemin);
    } catch (e) { setEtat(raison(e)); }
    finally { setOccupe(null); }
  };

  const choisir = async () => {
    setEtat(null);
    const r = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false });
    if (!r.canceled && r.assets?.[0]) setFichier({ uri: r.assets[0].uri, nom: r.assets[0].name });
  };

  const restaurer = async () => {
    if (!fichier) return;
    setOccupe('restaurer'); setEtat(null);
    try {
      const n = await Chiffre.restaurer(fichier.uri, mdpR);
      setMdpR(''); setFichier(null);
      setEtat(tg('{0} messages sont revenus sur ce téléphone.', n));
    } catch (e) { setEtat(raison(e)); }
    finally { setOccupe(null); }
  };

  const date = derniere ? new Date(derniere).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
  return (
    <Fenetre titre="Sauvegarde des messages">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ ...COLONNE_LECTURE, padding: 16, gap: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <View style={s.bandeau}>
            <Ionicons name="lock-closed" size={18} color={M.accent} />
            <AppText style={s.texte}>Tes messages sont gardés seulement sur ce téléphone. Une sauvegarde te permet de les retrouver si tu le perds ou changes de téléphone.</AppText>
          </View>
          <AppText noTranslate style={s.petit}>{date ? tg('Dernière sauvegarde : {0}', date) : tOutsideReact('Pas encore de sauvegarde.')}</AppText>
          {possible === false ? <AppText style={[s.texte, { color: '#B4570E', fontWeight: '700' }]}>Sur cet appareil, YOROI ne peut pas encore chiffrer tes messages : la sauvegarde n'est pas disponible. Mets à jour l'app.</AppText> : null}

          <AppText style={s.titre}>Sauvegarder</AppText>
          <AppText style={s.texte}>Choisis un mot de passe de sauvegarde. Garde le en lieu sûr : sans lui, personne ne peut rouvrir la sauvegarde, pas même YOROI.</AppText>
          <Champ valeur={mdp} onChange={setMdp} voir={voir} setVoir={setVoir} placeholder={tOutsideReact("Mot de passe de sauvegarde")} nouveau />
          <Champ valeur={mdp2} onChange={setMdp2} voir={voir} setVoir={setVoir} placeholder={tOutsideReact("Le même, encore une fois")} nouveau />
          {occupe === 'sauver' ? <ActivityIndicator color={M.accent} /> : <Xb label="Créer la sauvegarde" fort onPress={sauver} />}
          {cree ? <Xb label="Ranger le fichier (iCloud Drive, Google Drive, Fichiers…)" onPress={() => void ranger(cree)} /> : null}
          <AppText style={s.petit}>Ensuite, range le fichier dans iCloud Drive, Google Drive ou Fichiers. Les photos, vocaux et fichiers de plus de 30 jours n'y sont pas.</AppText>

          <View style={s.trait} />

          <AppText style={s.titre}>Restaurer</AppText>
          <AppText style={s.texte}>Sur un nouveau téléphone, connecte toi au même compte, puis choisis ton fichier de sauvegarde.</AppText>
          <Xb label={fichier ? fichier.nom : 'Choisir le fichier de sauvegarde'} onPress={choisir} />
          {fichier ? (
            <>
              <Champ valeur={mdpR} onChange={setMdpR} voir={voir} setVoir={setVoir} placeholder={tOutsideReact("Mot de passe de sauvegarde")} />
              {occupe === 'restaurer' ? <ActivityIndicator color={M.accent} /> : <Xb label="Restaurer mes messages" fort onPress={restaurer} />}
            </>
          ) : null}

          {etat ? <AppText noTranslate style={[s.texte, { fontWeight: '700', color: M.encre }]}>{etat}</AppText> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Fenetre>
  );
}

const s = vivants(() => ({
  bandeau: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: M.sep, backgroundColor: M.surface },
  titre: { ...P(), fontSize: 17, fontWeight: '800', color: M.encre, marginTop: 6 },
  texte: { ...P(), flex: 1, fontSize: 14.5, lineHeight: 21, color: M.encre2 },
  petit: { ...P(), fontSize: 12.5, color: M.pale },
  champLigne: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: M.sep, borderRadius: 6, backgroundColor: '#FFFFFF' },
  champ: { ...P(), height: 48, borderWidth: 1, borderColor: M.sep, borderRadius: 6, paddingHorizontal: 12, fontSize: 16, color: M.encre, backgroundColor: '#FFFFFF' },
  trait: { height: 1, backgroundColor: M.sep, marginVertical: 8 },
}));

/** 18 novembre 2026 (Houari) : un champ mot de passe avec un œil pour voir ce qu'on tape */
function Champ({ valeur, onChange, voir, setVoir, placeholder, nouveau }: { valeur: string; onChange: (t: string) => void; voir: boolean; setVoir: (v: boolean) => void; placeholder: string; nouveau?: boolean }) {
  return (
    <View style={s.champLigne}>
      <TextInput value={valeur} onChangeText={onChange} secureTextEntry={!voir} autoCapitalize="none" autoCorrect={false} placeholder={placeholder} placeholderTextColor={M.pale} style={[s.champ, { flex: 1, borderWidth: 0 }]} textContentType={nouveau ? 'newPassword' : 'password'} />
      <PressableDoux onPress={() => setVoir(!voir)} hitSlop={10} accessibilityRole="button" accessibilityLabel={voir ? 'Cacher le mot de passe' : 'Voir le mot de passe'} style={{ paddingHorizontal: 12 }}>
        <Ionicons name={voir ? 'eye-off-outline' : 'eye-outline'} size={22} color={M.encre2} />
      </PressableDoux>
    </View>
  );
}
