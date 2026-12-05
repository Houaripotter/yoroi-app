/**
 * Sauvegarde en ligne chiffrée (5 décembre 2026). Facultative, éteinte par défaut.
 * Elle s'ajoute à la sauvegarde locale, qui reste affichée et inchangée.
 *
 *  1. Éteinte : ce que c'est, ce qui part, le code de récupération, « Activer ».
 *  2. Connexion Apple (iPhone) ou Google (Android), le même compte que les classements.
 *  3. Nouveau téléphone avec une sauvegarde en ligne : le code pour la restaurer, ou repartir de zéro.
 *  4. Sinon : la clé et le code sont créés sur le téléphone, le code s'affiche une fois, à garder.
 *  5. Prête : la dernière sauvegarde, « Sauvegarder maintenant », « Restaurer », revoir le code, « Désactiver et effacer en ligne ».
 * Logique : lib/v2/sauvegarde/enLigne.ts. Chiffrement : lib/v2/sauvegarde/chiffrementEnLigne.ts.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, ScrollView, Share, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { notificationAsync, NotificationFeedbackType } from 'expo-haptics';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { LargeurPage } from '@/components/yoroi/v2/PageLarge';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { BoutonTexte, Carte, Champ, Message, TeteCarte } from '@/components/yoroi/v2/classements/kit';
import { CarreSticker, Petites, useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { ToggleRow } from '@/components/yoroi/v2/espace/ui';
import type { TeinteA } from '@/components/yoroi/v2/seances/kitA';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import { traduire, LOCALE, DECIMAL } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { usePageLarge } from '@/lib/v2/nav/useGrandEcran';
import { connexionDisponible, seConnecter } from '@/lib/v2/social/connexion';
import type { Fournisseur } from '@/lib/v2/social/connexion';
import { codeAffichable } from '@/lib/v2/sauvegarde/cleEnLigne';
import {
  allumer,
  creerCle,
  desactiverEtEffacer,
  etapeActuelle,
  inclurePhotos,
  lireEtatLocal,
  photosIncluses,
  placeUtilisee,
  repartirDeZero,
  restaurer,
  sauvegarderMaintenant,
  SAUVEGARDE_EN_LIGNE_CHANGED_EVENT,
} from '@/lib/v2/sauvegarde/enLigne';
import type { CodeErreurEnLigne, Etape, EtatLocal, PlaceUtilisee } from '@/lib/v2/sauvegarde/enLigne';

/** Les mots d'erreur, en phrase */
function phraseErreur(code: CodeErreurEnLigne): string {
  switch (code) {
    case 'non_connecte':
      return traduire('Ta connexion a expiré. Reconnecte toi.');
    case 'pas_de_cle':
      return traduire('La clé de ta sauvegarde n’est pas sur ce téléphone. Entre ton code de récupération.');
    case 'vide':
      return traduire('Rien à sauvegarder pour l’instant : aucune pesée, aucune séance.');
    case 'trop_gros':
      return traduire('Ta sauvegarde dépasse 50 Mo. Elle reste sur ton téléphone.');
    case 'aucune':
      return traduire('Aucune sauvegarde en ligne pour ce compte.');
    case 'mauvais_code':
      return traduire('Ce code ne marche pas. Vérifie les 32 caractères.');
    case 'mauvaise_cle':
      return traduire('Cette sauvegarde a été faite avec un autre code. Entre le code qui allait avec.');
    case 'altere':
      return traduire('Le fichier en ligne a été modifié ou abîmé. Il est refusé pour protéger tes données.');
    case 'version_future':
      return traduire('Cette sauvegarde vient d’une version plus récente de YOROI. Mets l’app à jour.');
    case 'format_inconnu':
    case 'trop_court':
      return traduire('Ce fichier n’est pas une sauvegarde YOROI.');
    case 'annule':
      return '';
    default:
      return traduire('Pas de réseau ou serveur indisponible. Réessaie plus tard.');
  }
}

function quand(iso: string | null): string {
  if (!iso) return traduire('Jamais');
  const d = new Date(iso);
  if (isNaN(d.getTime())) return traduire('Jamais');
  const jour = d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' });
  return traduire('{0} à {1} h {2}', jour, d.getHours(), String(d.getMinutes()).padStart(2, '0'));
}

function taille(o: number | null): string {
  if (!o) return '';
  if (o < 1024 * 1024) return traduire('{0} Ko', Math.max(1, Math.round(o / 1024)));
  return traduire('{0} Mo', (o / (1024 * 1024)).toFixed(1).replace('.', DECIMAL));
}

function Ligne({ texte, teinte }: { texte: string; teinte: TeinteA }) {
  const t = useTeinte(teinte);
  const { theme } = useYoroiTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.texte, marginTop: 7 }} />
      <Ink size={14.5} weight="medium" color={theme.colors.ink} style={{ flex: 1, lineHeight: 21 }}>
        {texte}
      </Ink>
    </View>
  );
}

function Liste({ titre, lignes, teinte, sticker }: { titre: string; lignes: string[]; teinte: TeinteA; sticker: NomSticker }) {
  return (
    <Carte style={{ gap: 12 }}>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <CarreSticker nom={sticker} teinte={teinte} taille={52} />
        <Petites texte={titre} teinte={teinte} />
      </View>
      <View style={{ gap: 10 }}>
        {lignes.map((l) => (
          <Ligne key={l} texte={l} teinte={teinte} />
        ))}
      </View>
    </Carte>
  );
}

/** Le code, en gros, avec Copier et Partager */
function CarteCode({ code, onFini, premiereFois }: { code: string; onFini?: () => void; premiereFois?: boolean }) {
  const { theme } = useYoroiTheme();
  const [copie, setCopie] = useState(false);
  const copier = async () => {
    try {
      await Clipboard.setStringAsync(code);
      setCopie(true);
      notificationAsync(NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      logger.warn('[sauvegarde en ligne] copie du code', e);
    }
  };
  const partager = async () => {
    try {
      await Share.share({ message: traduire('Mon code de récupération YOROI : {0}', code) });
    } catch (e) {
      logger.warn('[sauvegarde en ligne] partage du code', e);
    }
  };
  return (
    <Carte>
      <TeteCarte
        sticker="cle"
        teinte="creme"
        titre={traduire('Ton code de récupération')}
        texte={traduire('Il ouvre ta sauvegarde sur un nouveau téléphone. Garde le dans un endroit sûr : ton gestionnaire de mots de passe, ou sur papier.')}
      />
      <Ink size={21} weight="black" selectable style={{ textAlign: 'center', letterSpacing: 1.5, lineHeight: 32 }} accessibilityLabel={traduire('Ton code de récupération')}>
        {code}
      </Ink>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
        <BoutonTexte label={copie ? traduire('Copié') : traduire('Copier')} onPress={() => void copier()} />
        <BoutonTexte label={traduire('Partager')} onPress={() => void partager()} />
      </View>
      <Ink size={13.5} weight="bold" color={theme.colors.textSecondary} style={{ textAlign: 'center', lineHeight: 20 }}>
        {traduire('Si tu perds ce code et ton téléphone, ta sauvegarde en ligne ne peut plus être lue. Ni par toi, ni par YOROI.')}
      </Ink>
      {onFini ? <BoutonPrincipal label={premiereFois ? traduire('J’ai gardé mon code') : traduire('Fermer')} onPress={onFini} /> : null}
    </Carte>
  );
}

export default function SauvegardeEnLigneScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const page = usePageLarge(false);

  const [etape, setEtape] = useState<Etape | 'chargement'>('chargement');
  const [etat, setEtat] = useState<EtatLocal>({ derniere: null, taille: null, dernierEchec: null });
  const [fournisseur, setFournisseur] = useState<Fournisseur | null>(null);
  const [nouveauCode, setNouveauCode] = useState<string | null>(null);
  const [codeVu, setCodeVu] = useState<string | null>(null);
  const [saisie, setSaisie] = useState('');
  const [occupe, setOccupe] = useState<null | 'activer' | 'connexion' | 'sauver' | 'restaurer' | 'effacer'>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [avecPhotos, setAvecPhotos] = useState(true);
  const [place, setPlace] = useState<PlaceUtilisee | null>(null);
  const [progression, setProgression] = useState<string | null>(null);

  const charger = useCallback(async () => {
    try {
      const [e, l, p] = await Promise.all([etapeActuelle(), lireEtatLocal(), photosIncluses()]);
      setEtat(l);
      setAvecPhotos(p);
      setEtape(e);
      if (e === 'prete') placeUtilisee().then(setPlace).catch(() => {});
      if (e === 'connexion') setFournisseur(await connexionDisponible());
    } catch (err) {
      logger.warn('[sauvegarde en ligne] état', err);
      setEtape('eteinte');
    }
  }, []);

  // CLAUDE.md : chargement au montage, puis seulement quand quelque chose change
  useEffect(() => {
    void charger();
    const sub = DeviceEventEmitter.addListener(SAUVEGARDE_EN_LIGNE_CHANGED_EVENT, () => {
      lireEtatLocal().then(setEtat).catch(() => {});
      placeUtilisee().then(setPlace).catch(() => {});
    });
    return () => sub.remove();
  }, [charger]);

  const activer = async () => {
    setOccupe('activer');
    setErreur(null);
    try {
      await allumer();
      await charger();
    } finally {
      setOccupe(null);
    }
  };

  const connexion = async () => {
    setOccupe('connexion');
    setErreur(null);
    try {
      const r = await seConnecter('sauvegarde');
      if (!r.ok) {
        if (r.raison !== 'annule') setErreur(traduire('La connexion n’a pas abouti. Réessaie.'));
        return;
      }
      await charger();
    } finally {
      setOccupe(null);
    }
  };

  const creer = async () => {
    setOccupe('activer');
    try {
      setNouveauCode(await creerCle());
    } catch (e) {
      logger.warn('[sauvegarde en ligne] création de la clé', e);
      setErreur(traduire('La clé n’a pas pu être créée. Réessaie.'));
    } finally {
      setOccupe(null);
    }
  };

  const premiereSauvegarde = async () => {
    setNouveauCode(null);
    await charger();
    await sauver();
  };

  const sauver = async () => {
    setOccupe('sauver');
    setErreur(null);
    setInfo(null);
    try {
      const r = await sauvegarderMaintenant('bouton');
      if (r.ok) {
        notificationAsync(NotificationFeedbackType.Success).catch(() => {});
        setInfo(traduire('Sauvegarde envoyée, chiffrée : {0}.', taille(r.taille)));
      } else setErreur(phraseErreur(r.erreur));
    } finally {
      setOccupe(null);
    }
  };

  const restaurerAvecCle = () => {
    appAlert(
      traduire('Restaurer la sauvegarde en ligne ?'),
      traduire('YOROI télécharge ta dernière sauvegarde en ligne et l’ouvre sur ce téléphone. Tu verras ce qu’elle contient avant que rien ne soit ajouté.'),
      [
        { text: traduire('Annuler'), style: 'cancel' },
        {
          text: traduire('Continuer'),
          onPress: () => {
            void (async () => {
              setOccupe('restaurer');
              setErreur(null);
              try {
                const r = await restaurer({ progression: suivre });
                if (!r.ok && r.erreur !== 'annule') setErreur(phraseErreur(r.erreur));
                finRestauration(r);
              } finally {
                setOccupe(null);
              }
            })();
          },
        },
      ]
    );
  };

  const suivre = (fait: number, total: number) => {
    setProgression(fait < total ? traduire('Photos et fichiers : {0} sur {1}', fait, total) : null);
  };

  const finRestauration = (r: { ok: boolean; fichiersManquants?: number }) => {
    if (r.ok && r.fichiersManquants) setErreur(traduire('{0} photos ou fichiers ne sont pas revenus. Réessaie Restaurer plus tard.', r.fichiersManquants));
  };

  const changerPhotos = (oui: boolean) => {
    setAvecPhotos(oui);
    void inclurePhotos(oui);
  };

  const restaurerAvecCode = async () => {
    setOccupe('restaurer');
    setErreur(null);
    try {
      const r = await restaurer({ code: saisie, progression: suivre });
      finRestauration(r);
      if (r.ok || r.erreur === 'annule') {
        setSaisie('');
        await charger();
      } else setErreur(phraseErreur(r.erreur));
    } finally {
      setOccupe(null);
    }
  };

  const repartir = () => {
    appAlert(
      traduire('Repartir de zéro ?'),
      traduire('Les sauvegardes en ligne de ce compte sont effacées. Sans leur code, personne ne peut plus les lire de toute façon. Une nouvelle clé et un nouveau code sont créés sur ce téléphone.'),
      [
        { text: traduire('Annuler'), style: 'cancel' },
        {
          text: traduire('Repartir de zéro'),
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setOccupe('activer');
              setErreur(null);
              try {
                setNouveauCode(await repartirDeZero());
              } catch {
                setErreur(phraseErreur('reseau'));
              } finally {
                setOccupe(null);
              }
            })();
          },
        },
      ]
    );
  };

  const effacer = () => {
    appAlert(
      traduire('Désactiver et effacer en ligne ?'),
      traduire('Tes sauvegardes en ligne sont effacées du serveur, et la clé de ce téléphone aussi. Tes sauvegardes locales ne bougent pas.'),
      [
        { text: traduire('Annuler'), style: 'cancel' },
        {
          text: traduire('Effacer en ligne'),
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setOccupe('effacer');
              setErreur(null);
              try {
                const r = await desactiverEtEffacer();
                if (!r.ok) setErreur(phraseErreur(r.erreur));
                else {
                  setInfo(null);
                  setCodeVu(null);
                  await charger();
                }
              } finally {
                setOccupe(null);
              }
            })();
          },
        },
      ]
    );
  };

  const revoirCode = async () => {
    setCodeVu(await codeAffichable());
  };

  let contenu: React.ReactNode = null;
  if (etape === 'chargement') {
    contenu = (
      <Ink size={14} weight="bold" color={c.textSecondary} style={{ textAlign: 'center', paddingVertical: 40 }}>
        {traduire('Chargement')}
      </Ink>
    );
  } else if (nouveauCode) {
    contenu = <CarteCode code={nouveauCode} premiereFois onFini={() => void premiereSauvegarde()} />;
  } else if (etape === 'non_configure') {
    contenu = (
      <Carte>
        <TeteCarte sticker="hors_ligne" teinte="creme" titre={traduire('Bientôt disponible')} texte={traduire('La sauvegarde en ligne n’est pas encore ouverte dans cette version de l’app.')} />
      </Carte>
    );
  } else if (etape === 'eteinte') {
    contenu = (
      <View style={{ gap: 16 }}>
        <Carte>
          <TeteCarte
            sticker="cadenas"
            teinte="bleu"
            titre={traduire('Sauvegarde en ligne chiffrée')}
            texte={traduire('Une copie de tes données en lieu sûr, en plus de ta sauvegarde locale. Pour tout retrouver sur un nouveau téléphone.')}
          />
        </Carte>
        <Liste
          titre={traduire('Comment ça marche')}
          teinte="menthe"
          sticker="sauvegarde"
          lignes={[
            traduire('Ta sauvegarde est chiffrée sur ton téléphone, avant de partir.'),
            traduire('Le serveur ne reçoit qu’un fichier illisible. Personne ne peut le lire, pas même YOROI.'),
            traduire('Une fois par jour en Wi Fi, ou quand tu appuies sur Sauvegarder.'),
            traduire('Les 3 dernières sont gardées, en Europe.'),
            traduire('Tout ce que tu enregistres dans l’app part : séances, réglages, photos et vidéos.'),
            traduire('Chaque photo est chiffrée elle aussi, et n’est envoyée qu’une fois.'),
          ]}
        />
        <Liste
          titre={traduire('Ton code de récupération')}
          teinte="peche"
          sticker="cle"
          lignes={[
            traduire('À l’activation, YOROI te donne un code de 32 caractères.'),
            traduire('Sur un nouveau téléphone, ce code ouvre ta sauvegarde.'),
            traduire('Si tu perds ce code et ton téléphone, ta sauvegarde en ligne ne peut plus être lue. Ni par toi, ni par YOROI.'),
          ]}
        />
        <Carte>
          <Ink size={14} weight="medium" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 20 }}>
            {traduire('Connexion avec Apple ou Google, le même compte que les classements. Tu peux tout effacer du serveur en un geste.')}
          </Ink>
          <BoutonPrincipal label={traduire('Activer')} onPress={() => void activer()} loading={occupe === 'activer'} disabled={!!occupe} />
        </Carte>
      </View>
    );
  } else if (etape === 'connexion') {
    contenu = (
      <Carte>
        <TeteCarte sticker="cle" teinte="bleu" titre={traduire('Connecte toi')} texte={traduire('Pas de mot de passe, pas d’adresse mail à taper. On ne demande ni ton nom ni ton adresse mail.')} />
        {fournisseur ? (
          <BoutonPrincipal label={fournisseur === 'apple' ? traduire('Continuer avec Apple') : traduire('Continuer avec Google')} onPress={() => void connexion()} loading={occupe === 'connexion'} disabled={!!occupe} />
        ) : (
          <Message texte={traduire('La connexion Apple ou Google arrive avec la prochaine version de l’app.')} />
        )}
        <Message texte={erreur} erreur />
        <BoutonTexte label={traduire('Annuler')} onPress={() => void desactiverEtEffacer().then(charger)} disabled={!!occupe} />
      </Carte>
    );
  } else if (etape === 'existe_ailleurs') {
    contenu = (
      <Carte>
        <TeteCarte
          sticker="coffre_ferme"
          teinte="lilas"
          titre={traduire('Une sauvegarde t’attend')}
          texte={traduire('Ce compte a déjà une sauvegarde en ligne. Entre ton code de récupération pour la remettre sur ce téléphone.')}
        />
        <Champ
          value={saisie}
          onChangeText={setSaisie}
          autoCapitalize="characters"
          placeholder={traduire('Ton code de 32 caractères')}
          accessibilityLabel={traduire('Ton code de récupération')}
          style={{ fontSize: 16 }}
        />
        <Message texte={progression} />
        <Message texte={erreur} erreur />
        <BoutonPrincipal label={traduire('Restaurer')} onPress={() => void restaurerAvecCode()} loading={occupe === 'restaurer'} disabled={!!occupe || saisie.replace(/\s/g, '').length < 32} />
        <BoutonTexte label={traduire('J’ai perdu mon code : repartir de zéro')} onPress={repartir} danger disabled={!!occupe} />
      </Carte>
    );
  } else if (etape === 'sans_cle') {
    contenu = (
      <Carte>
        <TeteCarte sticker="cle" teinte="creme" titre={traduire('Dernière étape')} texte={traduire('YOROI crée ta clé et ton code de récupération sur ce téléphone. Ils ne sont jamais envoyés.')} />
        <Message texte={erreur} erreur />
        <BoutonPrincipal label={traduire('Créer mon code')} onPress={() => void creer()} loading={occupe === 'activer'} disabled={!!occupe} />
      </Carte>
    );
  } else if (etape === 'prete') {
    const echecRecent = !!etat.dernierEchec && (!etat.derniere || etat.dernierEchec > etat.derniere);
    contenu = (
      <View style={{ gap: 16 }}>
        <Carte>
          <TeteCarte
            sticker={echecRecent ? 'nuage_alerte' : 'nuage_ok'}
            teinte={echecRecent ? 'peche' : 'menthe'}
            titre={traduire('Dernière sauvegarde en ligne')}
            texte={etat.derniere ? `${quand(etat.derniere)}${etat.taille ? ` · ${taille(etat.taille)}` : ''}` : traduire('Pas encore de sauvegarde en ligne.')}
          />
          {echecRecent ? <Message texte={traduire('Le dernier envoi n’a pas abouti. YOROI réessaiera.')} /> : null}
          <Message texte={info} />
          <Message texte={progression} />
          <Message texte={erreur} erreur />
          <BoutonPrincipal label={traduire('Sauvegarder maintenant')} onPress={() => void sauver()} loading={occupe === 'sauver'} disabled={!!occupe} />
          <BoutonTexte label={traduire('Restaurer')} onPress={restaurerAvecCle} disabled={!!occupe} />
        </Carte>
        <Carte style={{ gap: 10 }}>
          <ToggleRow
            first
            sticker="appareil_photo"
            label={traduire('Inclure mes photos')}
            sub={traduire('Photos, vidéos et autres fichiers de l’app, chiffrés eux aussi')}
            value={avecPhotos}
            onChange={changerPhotos}
            disabled={!!occupe}
          />
          {place ? (
            <Ink size={13.5} weight="bold" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 20 }}>
              {traduire('Place utilisée en ligne : {0}, dont photos et fichiers : {1}', taille(place.octetsSauvegardes + place.octetsFichiers) || traduire('{0} Ko', 0), taille(place.octetsFichiers) || traduire('{0} Ko', 0))}
            </Ink>
          ) : null}
          {etat.tropGros ? <Message texte={traduire('{0} fichiers de plus de 10 Mo restent seulement sur ton téléphone.', etat.tropGros)} /> : null}
          {etat.fichiersIncomplets ? <Message texte={traduire('Une partie des photos partira à la prochaine sauvegarde.')} /> : null}
        </Carte>
        {codeVu ? (
          <CarteCode code={codeVu} onFini={() => setCodeVu(null)} />
        ) : (
          <Carte>
            <TeteCarte sticker="cle" teinte="creme" titre={traduire('Ton code de récupération')} texte={traduire('Pour ouvrir ta sauvegarde sur un nouveau téléphone.')} />
            <BoutonTexte label={traduire('Revoir mon code')} onPress={() => void revoirCode()} />
          </Carte>
        )}
        <Carte>
          <Ink size={14} weight="medium" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 20 }}>
            {traduire('Ta sauvegarde locale continue comme avant, à côté de celle ci.')}
          </Ink>
          <BoutonTexte label={traduire('Désactiver et effacer en ligne')} onPress={effacer} danger disabled={!!occupe} />
        </Carte>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <LargeurPage actif={page.grand} largeur={page.largeur}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: page.grand ? page.marge : 16, paddingBottom: insets.bottom + 40, gap: 16, maxWidth: 640, width: '100%', alignSelf: 'center' }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <EnTete titre={traduire('Sauvegarde en ligne')} sousTitre={traduire('Chiffrée, facultative')} onRetour={() => router.back()} repli="/settings/sauvegardes" zoneSure="insets" style={{ marginHorizontal: -16 }} />
          {contenu}
        </ScrollView>
      </LargeurPage>
    </View>
  );
}
