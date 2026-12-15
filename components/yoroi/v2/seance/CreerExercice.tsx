/**
 * Créer un exercice (7 décembre 2026, retour d'un utilisateur : « sur Hevy, quand l'exercice n'existe pas, je le crée
 * et je prends la machine en photo »). Une seule page, de haut en bas : la photo, le nom, le matériel, le muscle
 * principal, les muscles secondaires (facultatif) et la façon de noter la série. L'exercice est gardé avec tes
 * machines (lib/v2/seances/machinesPerso.ts) : il revient dans la recherche, avec son historique et ses records.
 * Ouvert depuis « Ajouter un exercice » (bouton Créer, recherche sans résultat) et « Changer l'exercice ».
 */
import React, { useEffect, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { fontStyle } from '@/components/yoroi/fonts';
import { Icon } from './Icon';
import { OMBRE_CARTE, ton } from './pastel';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { useIllustrations } from '@/components/yoroi/v2/stickers';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { traduire } from '@/lib/i18n/tr';
import { niceGroup } from '@/lib/v2/seance/format';
import { MUSCLE_ORDER } from '@/lib/v2/seance/history';
import { groupesMuscu } from '@/lib/v2/seances/changerExo';
import { ajouterMachinePerso, chargerMachinesPerso, LONGUEUR_NOM_MACHINE, machineDe, machinesEnMemoire, nomMachinePropre } from '@/lib/v2/seances/machinesPerso';
import type { EquipementPerso, MachinePerso, TypePerso } from '@/lib/v2/seances/machinesPerso';
import { garderPhotoExo, supprimerPhotoExo } from '@/lib/v2/seances/photoExoPerso';
import { selectionAsync } from '@/lib/v2/vibrations';
import { logger } from '@/lib/security/logger';
import { track } from '@/utils/telemetry';
import { noterExerciceCree } from '@/lib/v2/seance/recherchesIntrouvables';

/** Sticker d'un groupe de la bibliothèque */
export const STICKER_MUSCLE: Record<string, NomSticker> = {
  ABDOS: 'abdos', PECTORAUX: 'pecs', FESSIERS: 'fessiers', BICEPS: 'bras', TRICEPS: 'bras', 'AVANT-BRAS': 'grip',
  DOS: 'zones_corps', 'ÉPAULES': 'muscle', JAMBES: 'force', ISCHIOS: 'force', MOLLETS: 'chaussure', COU: 'cou',
};

// 7 décembre 2026 (relecture) : chaque libellé est écrit en toutes lettres dans son appel à traduire, la seule forme
// que l'outil des langues (scripts/i18n/langues.py) sait trouver ; un libellé passé en variable n'était jamais
// proposé à la traduction.
const EQUIPEMENTS: { id: EquipementPerso; libelle: () => string }[] = [
  { id: 'machine', libelle: () => traduire('Machine') },
  { id: 'haltere', libelle: () => traduire('Haltères') },
  { id: 'barre', libelle: () => traduire('Barre') },
  { id: 'poulie', libelle: () => traduire('Poulie') },
  { id: 'disque', libelle: () => traduire('Disque') },
  { id: 'kettlebell', libelle: () => traduire('Kettlebell') },
  { id: 'elastique', libelle: () => traduire('Élastique') },
  { id: 'sangles', libelle: () => traduire('Sangles') },
  { id: 'aucun', libelle: () => traduire('Poids du corps') },
  { id: 'autre', libelle: () => traduire('Autre') },
];

const TYPES: { id: TypePerso; libelle: () => string; exemple: () => string }[] = [
  { id: 'poids_reps', libelle: () => traduire('Charge et répétitions'), exemple: () => traduire('Développé couché, curl') },
  { id: 'pdc_reps', libelle: () => traduire('Répétitions au poids du corps'), exemple: () => traduire('Tractions, pompes, burpees') },
  { id: 'leste', libelle: () => traduire('Poids du corps lesté'), exemple: () => traduire('Tractions lestées, dips lestés') },
  { id: 'assiste', libelle: () => traduire('Poids du corps assisté'), exemple: () => traduire('Tractions assistées à la machine') },
  { id: 'duree', libelle: () => traduire('Durée'), exemple: () => traduire('Gainage, étirements') },
  { id: 'duree_poids', libelle: () => traduire('Durée et charge'), exemple: () => traduire('Gainage lesté, chaise contre le mur') },
  { id: 'distance_duree', libelle: () => traduire('Distance et durée'), exemple: () => traduire('Course, vélo, rameur') },
  { id: 'poids_distance', libelle: () => traduire('Charge et distance'), exemple: () => traduire('Marche du fermier, traîneau') },
];

/** Le type le plus probable selon le matériel : l'utilisateur peut toujours le changer */
function typeParDefaut(e: EquipementPerso | null): TypePerso {
  return e === 'aucun' ? 'pdc_reps' : 'poids_reps';
}

type Props = {
  visible: boolean;
  onClose: () => void;
  /** le nom déjà tapé dans la recherche */
  nomDepart?: string;
  muscleDepart?: string | null;
  /** libellé du bouton final */
  libelleValider?: string;
  onCree: (nom: string, muscle: string) => void;
};

export function CreerExercice({ visible, onClose, nomDepart, muscleDepart, libelleValider, onCree }: Props) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const illus = useIllustrations();
  const [nom, setNom] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [equipement, setEquipement] = useState<EquipementPerso | null>(null);
  const [muscle, setMuscle] = useState<string | null>(null);
  const [secondaires, setSecondaires] = useState<string[]>([]);
  const [type, setType] = useState<TypePerso | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [info, setInfo] = useState('');
  // 7 décembre 2026 (relecture) : tes exercices, pour prévenir quand le nom tapé en est déjà un
  const [tiens, setTiens] = useState<readonly MachinePerso[]>(machinesEnMemoire());

  // chaque ouverture repart du nom et du muscle de départ
  useEffect(() => {
    if (!visible) return;
    let vivant = true;
    chargerMachinesPerso().then((l) => { if (vivant) setTiens(l); }, () => {});
    setNom(nomMachinePropre(nomDepart ?? ''));
    setMuscle(muscleDepart ?? null);
    setPhoto(null);
    setEquipement(null);
    setSecondaires([]);
    setType(null);
    setInfo('');
    return () => { vivant = false; };
  }, [visible, nomDepart, muscleDepart]);

  const existant = nomMachinePropre(nom) ? machineDe(tiens, nomMachinePropre(nom)) : undefined;

  const groupes = [...MUSCLE_ORDER.filter((g) => groupesMuscu().includes(g)), ...groupesMuscu().filter((g) => !MUSCLE_ORDER.includes(g))];
  const pret = !!muscle && !!nomMachinePropre(nom) && !enCours;

  const choisirPhoto = async (camera: boolean) => {
    setInfo('');
    try {
      const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setInfo(camera ? traduire('Autorise la caméra dans les réglages du téléphone pour prendre la photo.') : traduire('Autorise l’accès aux photos dans les réglages du téléphone.'));
        return;
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8, exif: false };
      const r = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (r.canceled || !r.assets?.[0]) return;
      setPhoto(r.assets[0].uri);
    } catch (e) {
      logger.warn('Photo exercice : choix impossible', e);
      setInfo(traduire('La photo n’a pas pu être prise. Réessaie.'));
    }
  };

  const valider = async () => {
    const n = nomMachinePropre(nom);
    if (!muscle || !n || enCours) return;
    setEnCours(true);
    try {
      const fichier = photo ? await garderPhotoExo(photo, n) : null;
      // un exercice à ce nom existe déjà : mis à jour, ce que tu n'as pas rempli garde sa valeur (fusionDetails)
      const ancien = machineDe(await chargerMachinesPerso(), n);
      await ajouterMachinePerso(n, muscle, new Date(), {
        equipement: equipement ?? undefined,
        secondaires,
        type: type ?? (ancien?.type ? undefined : typeParDefaut(equipement)),
        photo: fichier ?? undefined,
      });
      // la nouvelle photo remplace l'ancienne : l'ancien fichier ne reste pas orphelin
      if (fichier && ancien?.photo && ancien.photo !== fichier) supprimerPhotoExo(ancien.photo);
      // mesure : les catégories seulement, sans le nom tapé
      try { track('exercice_cree', { muscle, equipement: equipement ?? 'aucun_choisi', type: type ?? typeParDefaut(equipement), photo: fichier ? 'oui' : 'non', secondaires: String(secondaires.length) }); } catch { /* rien */ }
      // 15 décembre 2026 (accord de Houari, politique de confidentialité mise à jour) : le nom nettoyé, le matériel
      // et le muscle partent anonymement, une fois par nom, pour compléter la bibliothèque. Jamais la photo.
      void noterExerciceCree(n, equipement, muscle);
      onCree(n, muscle);
    } catch (e) {
      logger.warn('Exercice perso non gardé', e);
      setInfo(traduire('L’exercice n’a pas pu être gardé. Réessaie.'));
    } finally {
      setEnCours(false);
    }
  };

  const titreSection = (t: string, aide?: string) => (
    <View style={{ gap: 2 }}>
      <Ink size={14} weight="black" color={c.textSecondary}>{t}</Ink>
      {aide ? <Ink size={12} color={c.textMuted}>{aide}</Ink> : null}
    </View>
  );

  const puce = (cle: string, libelle: string, on: boolean, faire: () => void) => (
    <Pressable
      key={cle}
      onPress={() => { selectionAsync().catch(() => {}); faire(); }}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, borderRadius: 14, justifyContent: 'center', backgroundColor: on ? c.primary : pressed ? c.fillSubtle : c.surface, borderWidth: 2, borderColor: on ? c.accentText : 'transparent', ...OMBRE_CARTE })}
    >
      <Ink size={13.5} weight="extraBold" color={on ? c.onPrimary : c.ink}>{libelle}</Ink>
    </Pressable>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: c.background, paddingTop: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 22 }}>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={traduire('Retour')} style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.fillSubtle, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="back" size={18} strokeWidth={2.6} />
          </Pressable>
          <Ink size={24} weight="black" tight style={{ flex: 1 }}>{traduire('Créer un exercice')}</Ink>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 22, paddingBottom: insets.bottom + 30, gap: 22 }}>
          {/* la photo : de la machine ou du mouvement */}
          <View style={{ alignItems: 'center', gap: 12 }}>
            <Pressable onPress={() => void choisirPhoto(true)} accessibilityRole="button" accessibilityLabel={traduire('Prendre une photo de l’exercice')} style={({ pressed }) => ({ width: 132, height: 132, borderRadius: 66, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSubtle : c.surface, borderWidth: 2, borderColor: c.border, ...OMBRE_CARTE })}>
              {photo ? <Image source={{ uri: photo }} style={{ width: 132, height: 132 }} accessibilityIgnoresInvertColors /> : (
                <View style={{ alignItems: 'center', gap: 6 }}>
                  <Icon name="camera" size={30} color={c.accentText} strokeWidth={2.2} />
                  <Ink size={11.5} weight="extraBold" color={c.textSecondary}>{traduire('Photo')}</Ink>
                </View>
              )}
            </Pressable>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable onPress={() => void choisirPhoto(true)} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 14, borderRadius: 12, justifyContent: 'center', backgroundColor: pressed ? c.fillSubtle : c.fillSoft })}>
                <Ink size={13} weight="extraBold" color={c.accentText}>{traduire('Prendre une photo')}</Ink>
              </Pressable>
              <Pressable onPress={() => void choisirPhoto(false)} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 14, borderRadius: 12, justifyContent: 'center', backgroundColor: pressed ? c.fillSubtle : c.fillSoft })}>
                <Ink size={13} weight="extraBold" color={c.accentText}>{traduire('Choisir dans mes photos')}</Ink>
              </Pressable>
            </View>
            <Ink size={12} color={c.textMuted} style={{ textAlign: 'center' }}>{traduire('Photographie la machine ou le mouvement : tu la reconnais d’un coup d’œil. Elle reste sur ton téléphone.')}</Ink>
          </View>

          <View style={{ gap: 8 }}>
            {titreSection(traduire('Son nom'))}
            <TextInput
              value={nom}
              onChangeText={(t) => setNom(t.slice(0, LONGUEUR_NOM_MACHINE))}
              placeholder={traduire('Par exemple : presse à cuisses inclinée')}
              placeholderTextColor={c.textMuted}
              autoFocus={!nomDepart}
              accessibilityLabel={traduire('Nom de l’exercice')}
              style={[fontStyle('bold'), { height: 58, borderRadius: 18, paddingHorizontal: 16, fontSize: 17, color: c.ink, backgroundColor: c.surface, ...OMBRE_CARTE }]}
            />
            {existant ? <Ink size={12.5} weight="bold" color={c.textSecondary} accessibilityLiveRegion="polite">{traduire('Tu as déjà un exercice à ce nom : il sera mis à jour')}</Ink> : null}
          </View>

          <View style={{ gap: 10 }}>
            {titreSection(traduire('Le matériel'))}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {EQUIPEMENTS.map((e) => puce(e.id, e.libelle(), equipement === e.id, () => setEquipement(equipement === e.id ? null : e.id)))}
            </View>
          </View>

          <View style={{ gap: 10 }}>
            {titreSection(traduire('Le muscle principal'))}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {groupes.map((g) => {
                const on = muscle === g;
                return (
                  <Pressable key={g} onPress={() => { selectionAsync().catch(() => {}); setMuscle(g); setSecondaires((s) => s.filter((x) => x !== g)); }} accessibilityRole="button" accessibilityState={{ selected: on }} style={({ pressed }) => ({ flexBasis: '30%', flexGrow: 1, minHeight: 84, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 8, backgroundColor: on ? c.primary : pressed ? c.fillSubtle : c.surface, borderWidth: 2, borderColor: on ? c.accentText : 'transparent', ...OMBRE_CARTE })}>
                    {illus.stickers ? <Image source={illus.img(STICKER_MUSCLE[g] ?? 'musculation')} style={{ width: 40, height: 40 }} resizeMode="contain" accessibilityIgnoresInvertColors /> : null}
                    <Ink size={13} weight="extraBold" color={on ? c.onPrimary : c.ink}>{traduire(niceGroup(g))}</Ink>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ gap: 10 }}>
            {titreSection(traduire('Les autres muscles'), traduire('Facultatif : ceux qui travaillent aussi'))}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {groupes.filter((g) => g !== muscle).map((g) => {
                const on = secondaires.includes(g);
                return puce(g, traduire(niceGroup(g)), on, () => setSecondaires((s) => (on ? s.filter((x) => x !== g) : [...s, g].slice(0, 6))));
              })}
            </View>
          </View>

          <View style={{ gap: 10 }}>
            {titreSection(traduire('Comment tu notes la série'))}
            <View style={{ gap: 8 }}>
              {TYPES.map((t) => {
                const on = (type ?? typeParDefaut(equipement)) === t.id;
                return (
                  <Pressable key={t.id} onPress={() => { selectionAsync().catch(() => {}); setType(t.id); }} accessibilityRole="radio" accessibilityState={{ checked: on }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, backgroundColor: on ? ton('ciel').fond : pressed ? c.fillSubtle : c.surface, borderWidth: 2, borderColor: on ? c.accentText : 'transparent', ...OMBRE_CARTE })}>
                    <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? c.accentText : c.border, alignItems: 'center', justifyContent: 'center' }}>
                      {on ? <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: c.accentText }} /> : null}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Ink size={14.5} weight="extraBold">{t.libelle()}</Ink>
                      <Ink size={12} color={c.textSecondary}>{traduire('Par exemple : {0}', t.exemple())}</Ink>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {info ? <Ink size={13} weight="bold" color={c.danger} style={{ textAlign: 'center' }}>{info}</Ink> : null}
          <BoutonPrincipal onPress={() => void valider()} disabled={!pret} loading={enCours} label={libelleValider ?? traduire('Créer et l’ajouter')} rayon={20} tailleTexte={16} />
          {!muscle ? <Ink size={12} color={c.textMuted} style={{ textAlign: 'center', marginTop: -12 }}>{traduire('Choisis au moins le nom et le muscle principal.')}</Ink> : null}
        </ScrollView>
      </View>
    </Modal>
  );
}
