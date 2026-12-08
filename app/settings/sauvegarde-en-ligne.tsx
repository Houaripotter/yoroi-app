/**
 * Sauvegarde en ligne chiffrée (5 décembre 2026). Facultative, éteinte par défaut.
 * Elle s'ajoute à la sauvegarde locale, qui reste affichée et inchangée.
 *
 *  6 décembre 2026 (Houari) : plus de code à taper. Un compte Apple ou Google, et c'est tout.
 *  1. Éteinte : ce que c'est, ce qui part, « Continuer avec Apple / Google » (allume et connecte d'un coup).
 *  2. Connexion Apple (iPhone) ou Google (Android), le même compte que les classements.
 *  3. Nouveau téléphone avec une sauvegarde en ligne : « Restaurer », le code est relu dans le compte.
 *  4. Sinon : la clé est créée en silence, son code part dans le compte, première sauvegarde tout de suite.
 *  5. Prête : la dernière sauvegarde, « Sauvegarder maintenant », « Restaurer », « Désactiver et effacer en ligne ».
 * Logique : lib/v2/sauvegarde/enLigne.ts. Chiffrement : lib/v2/sauvegarde/chiffrementEnLigne.ts.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { LargeurPage } from '@/components/yoroi/v2/PageLarge';
import { BoutonPrincipal, useReussi } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { BoutonTexte, Carte, Message, TeteCarte } from '@/components/yoroi/v2/classements/kit';
import { CarreSticker, Petites, useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { ToggleRow } from '@/components/yoroi/v2/espace/ui';
import type { TeinteA } from '@/components/yoroi/v2/seances/kitA';
import type { NomSticker } from '@/components/yoroi/v2/stickers';
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import { traduire, LOCALE, DECIMAL } from '@/lib/i18n/tr';
import { phraseErreur } from '@/components/yoroi/v2/sauvegarde/BlocsSauvegarde';
import { ligneDerniereRestauration, lireRestauration, phraseDerniereEnLigne, RESTAURATION_CHANGED_EVENT } from '@/lib/v2/sauvegarde/datesSauvegarde';
import type { DerniereEnLigne, Restauration } from '@/lib/v2/sauvegarde/datesSauvegarde';
import { CarteHorsLigne } from '@/components/yoroi/v2/social/CarteHorsLigne';
import { logger } from '@/lib/security/logger';
import { usePageLarge } from '@/lib/v2/nav/useGrandEcran';
import { connexionDisponible, seConnecter } from '@/lib/v2/social/connexion';
import type { Fournisseur } from '@/lib/v2/social/connexion';
import {
  allumer,
  creerCle,
  desactiverEtEffacer,
  etapeActuelle,
  etatAffiche,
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

export default function SauvegardeEnLigneScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const page = usePageLarge(false);

  const [etape, setEtape] = useState<Etape | 'chargement'>('chargement');
  const [etat, setEtat] = useState<EtatLocal>({ derniere: null, taille: null, dernierEchec: null });
  const [fournisseur, setFournisseur] = useState<Fournisseur | null>(null);
  const [occupe, setOccupe] = useState<null | 'activer' | 'connexion' | 'sauver' | 'restaurer' | 'effacer'>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [avecPhotos, setAvecPhotos] = useState(true);
  const [place, setPlace] = useState<PlaceUtilisee | null>(null);
  const [progression, setProgression] = useState<string | null>(null);
  // 8 décembre 2026 : la vraie dernière sauvegarde (état local ET serveur) et la dernière restauration
  const [derniere, setDerniere] = useState<DerniereEnLigne | null>(null);
  const [restauration, setRestauration] = useState<Restauration | null>(null);
  const relireDates = useCallback((local?: EtatLocal) => {
    etatAffiche(local).then(setDerniere).catch(() => {});
    lireRestauration().then(setRestauration).catch(() => {});
  }, []);

  const charger = useCallback(async () => {
    try {
      const [e, l, p] = await Promise.all([etapeActuelle(), lireEtatLocal(), photosIncluses()]);
      setEtat(l);
      setAvecPhotos(p);
      if (e === 'sans_cle') {
        // connecté, aucune sauvegarde à ce compte : la clé se crée en silence, son code part dans le compte
        await creerCle();
        setEtape('prete');
        void sauver();
        return;
      }
      setEtape(e);
      if (e === 'prete') placeUtilisee().then(setPlace).catch(() => {});
      if (e === 'prete' || e === 'existe_ailleurs') relireDates(l);
      if (e === 'connexion' || e === 'eteinte') setFournisseur(await connexionDisponible());
    } catch (err) {
      logger.warn('[sauvegarde en ligne] état', err);
      // 6 décembre 2026 : une erreur n'éteint pas ta sauvegarde, elle attend le réseau
      setEtape('hors_ligne');
    }
  }, [relireDates]);

  // CLAUDE.md : chargement au montage, puis seulement quand quelque chose change
  useEffect(() => {
    void charger();
    const sub = DeviceEventEmitter.addListener(SAUVEGARDE_EN_LIGNE_CHANGED_EVENT, () => {
      lireEtatLocal().then((l) => { setEtat(l); relireDates(l); }).catch(() => {});
      placeUtilisee().then(setPlace).catch(() => {});
    });
    const sub2 = DeviceEventEmitter.addListener(RESTAURATION_CHANGED_EVENT, () => relireDates());
    return () => { sub.remove(); sub2.remove(); };
  }, [charger]);

  // « Continuer avec Apple / Google » : allume et connecte d'un seul geste
  const activer = async () => {
    setOccupe('activer');
    setErreur(null);
    try {
      await allumer();
      const r = await seConnecter('sauvegarde');
      if (!r.ok && r.raison !== 'annule') setErreur(traduire('La connexion n’a pas abouti. Réessaie.'));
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

  const [sauveOk, marquerSauveOk] = useReussi();
  const sauver = async () => {
    setOccupe('sauver');
    setErreur(null);
    setInfo(null);
    try {
      const r = await sauvegarderMaintenant('bouton');
      if (r.ok) {
        notificationAsync(NotificationFeedbackType.Success).catch(() => {});
        setInfo(traduire('Sauvegarde envoyée, chiffrée : {0}.', taille(r.taille)));
        marquerSauveOk();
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

  const repartir = () => {
    appAlert(
      traduire('Repartir de zéro ?'),
      traduire('Les sauvegardes en ligne de ce compte sont effacées. Ce téléphone repart avec une sauvegarde neuve.'),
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
                await repartirDeZero();
                await charger();
                await sauver();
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

  let contenu: React.ReactNode = null;
  if (etape === 'chargement') {
    contenu = (
      <Ink size={14} weight="bold" color={c.textSecondary} style={{ textAlign: 'center', paddingVertical: 40 }}>
        {traduire('Chargement')}
      </Ink>
    );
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
            traduire('Tu crées ton compte avec Apple ou Google, en un toucher. Pas de mot de passe.'),
            traduire('Ensuite tout se fait seul : une sauvegarde par jour, en Wi Fi.'),
            traduire('Nouveau téléphone ? Tu te reconnectes, et tout revient.'),
            traduire('Tout ce que tu enregistres dans l’app part : séances, réglages, photos et vidéos.'),
            traduire('Elle est chiffrée, et seul ton compte peut l’ouvrir. Les 3 dernières sont gardées, en Europe.'),
          ]}
        />
        <Carte>
          <Message texte={erreur} erreur />
          {fournisseur ? (
            <BoutonPrincipal label={fournisseur === 'apple' ? traduire('Continuer avec Apple') : traduire('Continuer avec Google')} onPress={() => void activer()} loading={occupe === 'activer'} disabled={!!occupe} />
          ) : (
            <Message texte={traduire('La connexion Apple ou Google arrive avec la prochaine version de l’app.')} />
          )}
          <Ink size={13} weight="medium" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 19 }}>
            {traduire('On ne demande ni ton nom ni ton adresse mail. Tu peux tout effacer du serveur en un geste.')}
          </Ink>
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
          texte={traduire('Ton compte a déjà une sauvegarde. Remets la sur ce téléphone en un toucher.')}
        />
        {derniere ? <Message texte={`${traduire('Dernière sauvegarde')} : ${phraseDerniereEnLigne(derniere, taille)}`} /> : null}
        <Message texte={progression} />
        <Message texte={erreur} erreur />
        <BoutonPrincipal label={traduire('Restaurer')} onPress={restaurerAvecCle} loading={occupe === 'restaurer'} disabled={!!occupe} />
        <BoutonTexte label={traduire('Repartir de zéro')} onPress={repartir} danger disabled={!!occupe} />
      </Carte>
    );
  } else if (etape === 'hors_ligne') {
    contenu = <CarteHorsLigne texte={traduire('Ta sauvegarde en ligne reste active. YOROI vérifiera dès que le réseau revient, rien ne sera écrasé.')} onReessayer={charger} />;
  } else if (etape === 'sans_cle') {
    contenu = (
      <Ink size={14} weight="bold" color={c.textSecondary} style={{ textAlign: 'center', paddingVertical: 40 }}>
        {traduire('Chargement')}
      </Ink>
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
            texte={phraseDerniereEnLigne(derniere, taille)}
          />
          {derniere?.autreTelephone ? <Message texte={traduire('Envoyée depuis un autre téléphone, ou avant une réinstallation de YOROI.')} /> : null}
          {restauration ? <Message texte={`${traduire('Dernière restauration')} : ${ligneDerniereRestauration(restauration)}`} /> : null}
          {echecRecent ? <Message texte={traduire('Le dernier envoi n’a pas abouti. YOROI réessaiera.')} /> : null}
          <Message texte={info} />
          <Message texte={progression} />
          <Message texte={erreur} erreur />
          <BoutonPrincipal label={traduire('Sauvegarder maintenant')} onPress={() => void sauver()} loading={occupe === 'sauver'} disabled={!!occupe} reussi={sauveOk ? traduire('Sauvegardé') : false} />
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
          <EnTete titre={traduire('Sauvegarde en ligne')} sousTitre={traduire('Avec ton compte Apple ou Google')} onRetour={() => router.back()} repli="/settings/sauvegardes" zoneSure="insets" style={{ marginHorizontal: -16 }} />
          {contenu}
        </ScrollView>
      </LargeurPage>
    </View>
  );
}
