/**
 * Groupes, étapes 3, 4 et 5 (8 décembre 2026) : la page d'un groupe.
 * En haut la photo, le nom, le nombre de membres, puis le bouton « Discussion » (étape 4) : la conversation du groupe
 * dans le Chat, avec le nombre de messages non lus. Trois pilules :
 *  - Fil (étape 5) : « Publier dans le groupe » et les publications des membres, jamais dans le fil principal.
 *  - Membres : pseudo, avatar, rôle, admins d'abord, « Ajouter en ami ». Jamais le profil privé.
 *  - À propos : description, code, QR code, Quitter, Signaler le groupe.
 * Pour un admin : modifier nom, photo, description ; nouveau code (24 h, 7 jours, 30 jours) ou le désactiver ;
 * retirer un membre, le retirer et l'interdire ; nommer admin. Le créateur peut supprimer le groupe.
 * Le lien yoroi://groupe/CODE arrive aussi ici : un code (et non un identifiant) part vers l'aperçu.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, DeviceEventEmitter, Pressable, ScrollView, Share, TextInput, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { Camera, Check, Crown, Flag, LogOut, Pencil, RefreshCw, Share2, Trash2, UserPlus } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { Avatar, BoutonTexte, Carte, Champ, Message, TeteCarte, tapLeger } from '@/components/yoroi/v2/classements/kit';
import { PetitBouton } from '@/components/yoroi/v2/amis/LigneProfil';
import { QrCode } from '@/components/yoroi/v2/classements/QrCode';
import { useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { PhotoGroupe } from '@/components/yoroi/v2/groupes/PhotoGroupe';
import { CarteGroupesBientot } from '@/components/yoroi/v2/groupes/PartieGroupes';
import { BoutonDiscussion } from '@/components/yoroi/v2/groupes/BoutonDiscussion';
import { FilGroupe } from '@/components/yoroi/v2/groupes/FilGroupe';
import { messageGroupe, nomGenre, texteMembres } from '@/components/yoroi/v2/groupes/textesGroupes';
import { montrerToast } from '@/lib/v2/actualiser/toast';
import { traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { demanderAmi } from '@/lib/v2/social/amis';
import {
  desactiverCode, detailGroupe, envoyerPhotoGroupe, GROUPES_CHANGED_EVENT, membresGroupe, modifierGroupe, motErreur,
  nommerAdmin, nouveauCode, quitterGroupe, retirerMembre, retirerPhotoGroupe, signalerGroupe, supprimerGroupe,
} from '@/lib/v2/social/groupes';
import type { DetailGroupe, MembreGroupe } from '@/lib/v2/social/groupes';
import {
  codeLisible, DESCRIPTION_MAX, DUREES_CODE, doitNommerAvantDePartir, estCodeGroupe, estIdGroupe, joursRestants, lienGroupe,
  NOM_MAX, nomNet, nomValide, trierMembres,
} from '@/lib/v2/social/groupesLogique';
import type { DureeCode } from '@/lib/v2/social/groupesLogique';

type Pilule = 'fil' | 'membres' | 'apropos';
type Etat = { etape: 'chargement' } | { etape: 'ok'; g: DetailGroupe; membres: MembreGroupe[] } | { etape: 'erreur'; mot: string };

function raisons() {
  return [
    ['insulte', traduire('Insultes ou harcèlement')],
    ['contenu_choquant', traduire('Contenu choquant')],
    ['spam', traduire('Spam ou arnaque')],
    ['usurpation', traduire('Se fait passer pour quelqu’un')],
    ['autre', traduire('Autre chose')],
  ] as const;
}

function libelleDuree(j: DureeCode): string {
  return j === 1 ? traduire('24 h') : j === 7 ? traduire('7 jours') : traduire('30 jours');
}

export default function GroupeScreen() {
  const params = useLocalSearchParams<{ id?: string; pilule?: string }>();
  const brut = typeof params.id === 'string' ? params.id : '';
  // yoroi://groupe/CODE : c'est un code, pas un groupe ; l'aperçu s'en charge
  if (!estIdGroupe(brut) && estCodeGroupe(brut.replace(/[\s-]/g, ''))) {
    return <Redirect href={{ pathname: '/groupe/rejoindre', params: { code: brut } } as never} />;
  }
  // étape 5 : les pastilles « Tes groupes » du Fil ouvrent directement la pilule Fil
  return <PageGroupe id={brut} pilule={params.pilule === 'fil' ? 'fil' : 'membres'} />;
}

function PageGroupe({ id, pilule: piluleDepart }: { id: string; pilule: Pilule }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const bleu = useTeinte('bleu');
  const [etat, setEtat] = useState<Etat>({ etape: 'chargement' });
  const [pilule, setPilule] = useState<Pilule>(piluleDepart);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [demandes, setDemandes] = useState<Set<string>>(new Set());
  const [occupe, setOccupe] = useState<string | null>(null);
  const [successeur, setSuccesseur] = useState(false);
  const [choixDuree, setChoixDuree] = useState(false);
  const [signaler, setSignaler] = useState(false);
  const [edition, setEdition] = useState<{ nom: string; description: string } | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(async () => {
    if (!estIdGroupe(id)) {
      setEtat({ etape: 'erreur', mot: 'pas_membre' });
      return;
    }
    try {
      const [g, membres] = await Promise.all([detailGroupe(id), membresGroupe(id)]);
      setEtat({ etape: 'ok', g, membres: trierMembres(membres) });
    } catch (e) {
      setEtat({ etape: 'erreur', mot: motErreur(e) });
    }
  }, [id]);

  useEffect(() => {
    void charger();
    const sub = DeviceEventEmitter.addListener(GROUPES_CHANGED_EVENT, () => void charger());
    return () => sub.remove();
  }, [charger]);

  // une action du serveur, avec son message d'erreur ; rend vrai si elle a marché
  const agir = async (cle: string, action: () => Promise<unknown>, ok?: string): Promise<boolean> => {
    if (occupe) return false;
    setOccupe(cle);
    setErreur(null);
    try {
      await action();
      if (ok) montrerToast(ok, 'ok');
      return true;
    } catch (e) {
      const t = messageGroupe(motErreur(e));
      setErreur(t);
      montrerToast(t, 'erreur');
      return false;
    } finally {
      setOccupe(null);
    }
  };

  if (etat.etape === 'chargement') {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, paddingHorizontal: 16 }}>
        <EnTete titre={traduire('Groupe')} onRetour={() => router.back()} repli="/(tabs)/amis" zoneSure="insets" style={{ marginHorizontal: -16 }} />
      </View>
    );
  }
  if (etat.etape === 'erreur') {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, paddingHorizontal: 16, gap: 14 }}>
        <EnTete titre={traduire('Groupe')} onRetour={() => router.back()} repli="/(tabs)/amis" zoneSure="insets" style={{ marginHorizontal: -16 }} />
        {etat.mot === 'indisponible' ? (
          <CarteGroupesBientot />
        ) : (
          <Carte>
            <TeteCarte sticker="nuage_alerte" teinte="peche" titre={traduire('Ce groupe ne s’ouvre pas')} texte={messageGroupe(etat.mot)} />
            <BoutonTexte label={traduire('Réessayer')} onPress={() => void charger()} />
          </Carte>
        )}
      </View>
    );
  }

  const { g, membres } = etat;
  const admin = g.role === 'admin';
  const moi = membres.find((m) => m.moi) ?? { role: g.role, moi: true };
  const lien = g.code ? lienGroupe('yoroi', g.code) : null;

  const partager = () => {
    if (!g.code || !lien) return;
    void Share.share({ message: traduire('Rejoins mon groupe {0} sur YOROI : {1} (code {2})', g.nom, lien, codeLisible(g.code)) });
  };

  const quitter = () => {
    if (doitNommerAvantDePartir(moi, membres)) {
      setPilule('membres');
      setSuccesseur(true);
      return;
    }
    const seul = membres.length <= 1;
    Alert.alert(
      seul ? traduire('Quitter et supprimer le groupe ?') : traduire('Quitter le groupe ?'),
      seul ? traduire('Tu es seul dans ce groupe : il sera supprimé.') : traduire('Tu pourras revenir avec un code.'),
      [
        { text: traduire('Annuler'), style: 'cancel' },
        { text: traduire('Quitter'), style: 'destructive', onPress: () => void agir('quitter', () => quitterGroupe(g.id)).then((ok) => ok && router.back()) },
      ],
    );
  };

  const choisirSuccesseur = (m: MembreGroupe) => {
    Alert.alert(traduire('{0} devient admin ?', m.pseudo), traduire('Ensuite tu quittes le groupe.'), [
      { text: traduire('Annuler'), style: 'cancel' },
      { text: traduire('Nommer et quitter'), onPress: () => void agir('quitter', () => quitterGroupe(g.id, m.id)).then((ok) => ok && router.back()) },
    ]);
  };

  const retirer = (m: MembreGroupe, interdire: boolean) => {
    Alert.alert(
      interdire ? traduire('Retirer et interdire {0} ?', m.pseudo) : traduire('Retirer {0} ?', m.pseudo),
      interdire ? traduire('Il ne pourra plus revenir, même avec un code.') : traduire('Il pourra revenir avec un code.'),
      [
        { text: traduire('Annuler'), style: 'cancel' },
        { text: traduire('Retirer'), style: 'destructive', onPress: () => void agir(`retirer_${m.id}`, () => retirerMembre(g.id, m.id, interdire)).then(() => setOuvert(null)) },
      ],
    );
  };

  const supprimer = () => {
    Alert.alert(traduire('Supprimer le groupe ?'), traduire('Tous les membres en sortent. Ça ne peut pas être annulé.'), [
      { text: traduire('Annuler'), style: 'cancel' },
      { text: traduire('Supprimer'), style: 'destructive', onPress: () => void agir('supprimer', () => supprimerGroupe(g.id, g.photo_path), traduire('Groupe supprimé')).then((ok) => ok && router.back()) },
    ]);
  };

  const changerPhoto = async () => {
    try {
      const r = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9, allowsEditing: true, aspect: [1, 1], selectionLimit: 1 });
      if (r.canceled || !r.assets?.[0]) return;
      const uri = r.assets[0].uri;
      const ancienne = g.photo_path;
      await agir('photo', async () => {
        await modifierGroupe(g.id, { photo_path: await envoyerPhotoGroupe(g.id, uri) });
        if (ancienne) await retirerPhotoGroupe(ancienne).catch(() => undefined);
      }, traduire('Photo changée'));
    } catch (e) {
      logger.warn('[groupes] photo', e);
    }
  };

  const enregistrer = async () => {
    if (!edition) return;
    const ok = await agir('modifier', () => modifierGroupe(g.id, { nom: nomNet(edition.nom), description: edition.description.trim() }), traduire('C’est enregistré'));
    if (ok) setEdition(null);
  };

  // ---- MEMBRES ----
  const partieMembres = (
    <>
      {successeur ? (
        <View style={{ padding: 14, borderRadius: 18, backgroundColor: bleu.fond, gap: 4 }}>
          <Ink size={15} weight="black" color={bleu.texte}>{traduire('Choisis le prochain admin')}</Ink>
          <Ink size={13} weight="medium" color={bleu.texte}>{traduire('Tu es le seul admin. Touche le membre qui prendra ta place, puis tu quittes le groupe.')}</Ink>
          <BoutonTexte label={traduire('Annuler')} onPress={() => setSuccesseur(false)} />
        </View>
      ) : null}
      <View style={{ borderRadius: 22, borderWidth: 1, borderColor: c.divider, backgroundColor: c.surface, overflow: 'hidden' }}>
        {membres.map((m, i) => {
          const actions = admin && !m.moi && !successeur;
          const deplie = ouvert === m.id && actions;
          return (
            <View key={m.id} style={{ borderTopWidth: i ? 1 : 0, borderColor: c.divider }}>
              <Pressable
                onPress={successeur && !m.moi ? () => { tapLeger(); choisirSuccesseur(m); } : actions ? () => { tapLeger(); setOuvert(deplie ? null : m.id); } : undefined}
                disabled={!(successeur && !m.moi) && !actions}
                accessibilityRole={actions || successeur ? 'button' : undefined}
                accessibilityLabel={`${m.pseudo}${m.role === 'admin' ? `, ${traduire('Admin')}` : ''}${m.moi ? `, ${traduire('toi')}` : ''}`}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: pressed ? c.fillSoft : 'transparent' })}
              >
                <Avatar cle={m.avatar} taille={44} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Ink size={15} weight="black" numberOfLines={1}>{m.moi ? traduire('{0} (toi)', m.pseudo) : m.pseudo}</Ink>
                  <Ink size={12.5} weight="medium" color={c.textSecondary}>{m.role === 'admin' ? traduire('Admin') : traduire('Membre')}</Ink>
                </View>
                {m.role === 'admin' ? <Crown size={16} color="#C99A3E" strokeWidth={2.4} /> : null}
                {!m.moi && !successeur ? (
                  demandes.has(m.id) ? (
                    <PetitBouton label={traduire('Demandé')} icone={Check} genre="doux" />
                  ) : (
                    <PetitBouton
                      label={traduire('Ajouter en ami')}
                      icone={UserPlus}
                      genre="neutre"
                      occupe={occupe === `ami_${m.id}`}
                      accessibilityLabel={traduire('Ajouter {0} en ami', m.pseudo)}
                      onPress={() => void agir(`ami_${m.id}`, () => demanderAmi(m.id)).then((ok) => ok && setDemandes((s) => new Set(s).add(m.id)))}
                    />
                  )
                ) : null}
              </Pressable>
              {deplie ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 14, paddingBottom: 12 }}>
                  {m.role !== 'admin' ? (
                    <PetitBouton label={traduire('Nommer admin')} icone={Crown} genre="doux" occupe={occupe === `admin_${m.id}`} onPress={() => void agir(`admin_${m.id}`, () => nommerAdmin(g.id, m.id), traduire('{0} est admin', m.pseudo)).then(() => setOuvert(null))} />
                  ) : null}
                  <PetitBouton label={traduire('Retirer')} genre="neutre" onPress={() => retirer(m, false)} />
                  <PetitBouton label={traduire('Retirer et interdire')} genre="neutre" onPress={() => retirer(m, true)} />
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
      {admin && !successeur && membres.length > 1 ? (
        <Ink size={12.5} weight="medium" color={c.textSecondary} style={{ textAlign: 'center' }}>{traduire('Admin : touche un membre pour le nommer admin ou le retirer.')}</Ink>
      ) : null}
    </>
  );

  // ---- À PROPOS ----
  const partieAPropos = (
    <>
      {edition ? (
        <Carte>
          <Ink size={15} weight="black">{traduire('Le nom du groupe')}</Ink>
          <Champ value={edition.nom} onChangeText={(t) => setEdition({ ...edition, nom: t })} maxLength={NOM_MAX} accessibilityLabel={traduire('Le nom du groupe')} />
          <Ink size={15} weight="black">{traduire('Une description')}</Ink>
          <TextInput
            value={edition.description}
            onChangeText={(t) => setEdition({ ...edition, description: t })}
            multiline
            maxLength={DESCRIPTION_MAX}
            accessibilityLabel={traduire('Une description')}
            style={{ minHeight: 100, borderRadius: 16, padding: 14, fontSize: 16, fontWeight: '600', color: c.ink, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : c.background, textAlignVertical: 'top' }}
          />
          <Message texte={erreur} erreur />
          <BoutonPrincipal label={traduire('Enregistrer')} loading={occupe === 'modifier'} disabled={!nomValide(edition.nom) || !!occupe} onPress={() => void enregistrer()} />
          <BoutonTexte label={traduire('Annuler')} onPress={() => { setEdition(null); setErreur(null); }} />
        </Carte>
      ) : (
        <Carte>
          <Ink size={15} weight="black">{traduire('À propos')}</Ink>
          <Ink size={14.5} weight="medium" color={g.description ? c.ink : c.textSecondary} style={{ lineHeight: 21 }}>{g.description || traduire('Pas encore de description.')}</Ink>
          {admin ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <PetitBouton label={traduire('Modifier')} icone={Pencil} genre="doux" onPress={() => setEdition({ nom: g.nom, description: g.description })} />
              <PetitBouton label={g.photo_path ? traduire('Changer la photo') : traduire('Ajouter une photo')} icone={Camera} genre="doux" occupe={occupe === 'photo'} onPress={() => void changerPhoto()} />
            </View>
          ) : null}
        </Carte>
      )}

      <Carte style={{ alignItems: 'center' }}>
        <Ink size={15} weight="black" style={{ alignSelf: 'flex-start' }}>{traduire('Inviter')}</Ink>
        {g.code && lien ? (
          <>
            <QrCode texte={lien} taille={180} accessibilityLabel={traduire('QR code du groupe')} />
            <View style={{ alignSelf: 'stretch', alignItems: 'center', borderRadius: 18, backgroundColor: bleu.fond, paddingVertical: 10 }}>
              <Ink size={28} weight="black" color={bleu.texte} style={{ letterSpacing: 4 }} selectable>{codeLisible(g.code)}</Ink>
              <Ink size={12.5} weight="bold" color={bleu.texte}>
                {joursRestants(g.code_expire_le) <= 1 ? traduire('Valable encore moins d’un jour') : traduire('Valable encore {0} jours', joursRestants(g.code_expire_le))}
              </Ink>
            </View>
            <View style={{ alignSelf: 'stretch' }}>
              <BoutonPrincipal label={traduire('Partager')} onPress={partager} icone={(col) => <Share2 size={20} color={col} strokeWidth={2.4} />} />
            </View>
          </>
        ) : (
          <Ink size={14} weight="medium" color={c.textSecondary} style={{ textAlign: 'center' }}>
            {admin ? traduire('Pas de code actif. Crée un nouveau code pour inviter.') : traduire('Pas de code actif. Demande à un admin d’en créer un.')}
          </Ink>
        )}
        {admin ? (
          choixDuree ? (
            <View style={{ alignSelf: 'stretch', gap: 8 }}>
              <Ink size={13.5} weight="bold" color={c.textSecondary} style={{ textAlign: 'center' }}>{traduire('Le nouveau code marche pendant :')}</Ink>
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
                {DUREES_CODE.map((j) => (
                  <PetitBouton key={j} label={libelleDuree(j)} genre="doux" occupe={occupe === `code_${j}`} onPress={() => void agir(`code_${j}`, () => nouveauCode(g.id, j), traduire('Nouveau code créé')).then(() => setChoixDuree(false))} />
                ))}
              </View>
              <BoutonTexte label={traduire('Annuler')} onPress={() => setChoixDuree(false)} />
            </View>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
              <PetitBouton label={traduire('Nouveau code')} icone={RefreshCw} genre="doux" onPress={() => setChoixDuree(true)} />
              {g.code ? (
                <PetitBouton
                  label={traduire('Désactiver le code')}
                  genre="neutre"
                  occupe={occupe === 'desactiver'}
                  onPress={() =>
                    Alert.alert(traduire('Désactiver le code ?'), traduire('Il ne marchera plus. Les membres restent dans le groupe.'), [
                      { text: traduire('Annuler'), style: 'cancel' },
                      { text: traduire('Désactiver'), style: 'destructive', onPress: () => void agir('desactiver', () => desactiverCode(g.id)) },
                    ])
                  }
                />
              ) : null}
            </View>
          )
        ) : null}
      </Carte>

      {signaler ? (
        <Carte>
          <Ink size={15} weight="black">{traduire('Quel est le souci ?')}</Ink>
          <Ink size={13} weight="medium" color={c.textSecondary}>{traduire('L’équipe YOROI regarde chaque signalement. Le groupe n’est pas prévenu.')}</Ink>
          {raisons().map(([r, label]) => (
            <PetitBouton key={r} label={label} genre="neutre" occupe={occupe === `signaler_${r}`} onPress={() => void agir(`signaler_${r}`, () => signalerGroupe(g.id, r), traduire('Merci, c’est signalé')).then((ok) => ok && setSignaler(false))} />
          ))}
          <BoutonTexte label={traduire('Annuler')} onPress={() => setSignaler(false)} />
        </Carte>
      ) : null}

      <View style={{ borderRadius: 22, borderWidth: 1, borderColor: c.divider, backgroundColor: c.surface, overflow: 'hidden' }}>
        {[
          { cle: 'quitter', label: traduire('Quitter le groupe'), Icone: LogOut, danger: true, onPress: quitter, voir: true },
          { cle: 'signaler', label: traduire('Signaler le groupe'), Icone: Flag, danger: false, onPress: () => setSignaler(true), voir: !signaler },
          { cle: 'supprimer', label: traduire('Supprimer le groupe'), Icone: Trash2, danger: true, onPress: supprimer, voir: g.createur },
        ]
          .filter((x) => x.voir)
          .map((x, i) => (
            <Pressable key={x.cle} onPress={() => { tapLeger(); x.onPress(); }} disabled={!!occupe} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 16, borderTopWidth: i ? 1 : 0, borderColor: c.divider, backgroundColor: pressed ? c.fillSoft : 'transparent' })}>
              <x.Icone size={19} color={x.danger ? c.danger : c.ink} strokeWidth={2.2} />
              <Ink size={15} weight="extraBold" color={x.danger ? c.danger : c.ink}>{x.label}</Ink>
            </Pressable>
          ))}
      </View>
    </>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 32, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
        <EnTete titre={g.nom} onRetour={() => router.back()} repli="/(tabs)/amis" zoneSure="insets" style={{ marginHorizontal: -16 }} />
        <View style={{ alignItems: 'center', gap: 8 }}>
          <PhotoGroupe chemin={g.photo_path} taille={104} />
          <Ink size={24} weight="black" style={{ textAlign: 'center' }} accessibilityRole="header">{g.nom}</Ink>
          <Ink size={14} weight="bold" color={c.textSecondary}>{`${nomGenre(g.genre)} · ${texteMembres(g.membres)}`}</Ink>
        </View>
        <BoutonDiscussion conversation={g.conversation_id} />
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderRadius: 999, borderWidth: 1, borderColor: c.divider, backgroundColor: c.surface, padding: 4 }}>
          {([['fil', traduire('Fil')], ['membres', traduire('Membres')], ['apropos', traduire('À propos')]] as const).map(([cle, label]) => {
            const on = pilule === cle;
            return (
              <Pressable key={cle} onPress={() => { tapLeger(); setPilule(cle); }} accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ flex: 1, minHeight: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? bleu.fond : 'transparent' }}>
                <Ink size={14} weight={on ? 'black' : 'extraBold'} color={on ? bleu.texte : c.textSecondary}>{label}</Ink>
              </Pressable>
            );
          })}
        </View>
        {pilule === 'fil' ? <FilGroupe groupe={g.id} nom={g.nom} /> : pilule === 'membres' ? partieMembres : partieAPropos}
      </ScrollView>
    </View>
  );
}
