/**
 * « Plus d'options » d'une publication, d'un commentaire ou d'un profil (8 décembre 2026).
 * Houari : « les mêmes fonctions qu'INRO, chacune avec son style ». Repris d'INRO (FeuilleBienveillance),
 * aux couleurs et aux stickers de YOROI.
 *
 * Une feuille douce, en deux touchers :
 *  - Signaler : une raison simple, une seule touche, puis un merci clair ;
 *  - Masquer cette publication (hide_post) ;
 *  - Ne plus suivre, si je suis la personne ;
 *  - Bloquer, avec une confirmation qui dit ce que ça change ;
 *  - pour ce qui est à moi : Supprimer, avec confirmation.
 * 8 décembre 2026 : aussi pour la story d'un autre (Signaler, Ne plus suivre, Bloquer).
 * Rien de nouveau côté serveur. Les lignes à montrer sont calculées dans lib/v2/social/optionsCalcul.ts.
 *
 * Ce qui retire le contenu de l'écran (masquer, bloquer, supprimer) est rendu à l'écran APRÈS la fermeture :
 * la feuille peut vivre dans la carte même qu'elle fait disparaître.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Ban, ChevronRight, EyeOff, Flag, Trash2, UserMinus } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Sheet } from '@/components/yoroi/v2/seances/ui';
import { CarreSticker } from '@/components/yoroi/v2/seances/kitA';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { BoutonTexte, Message, tapLeger } from '@/components/yoroi/v2/classements/kit';
import { traduire } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { montrerToast } from '@/lib/v2/actualiser/toast';
import { bloquer, codeErreur, messageErreur, signaler } from '@/lib/v2/social/compte';
import type { RaisonSignalement } from '@/lib/v2/social/compte';
import { masquerPublication, nePlusSuivre } from '@/lib/v2/social/fil';
import { actionsOptions, cibleSignalement, raisonsOptions } from '@/lib/v2/social/optionsCalcul';
import type { ActionOptions, CibleOptions } from '@/lib/v2/social/optionsCalcul';

export type { CibleOptions } from '@/lib/v2/social/optionsCalcul';

/** Ce qui fait sortir le contenu de l'écran */
export type Retrait = 'masque' | 'bloque' | 'supprime' | 'plus_suivi';

type Etape = 'choix' | 'motif' | 'bloquer' | 'supprimer' | 'merci' | 'bloque';

function libelleRaison(r: RaisonSignalement): string {
  switch (r) {
    case 'insulte':
      return traduire('Insulte ou harcèlement');
    case 'contenu_choquant':
      return traduire('Contenu choquant');
    case 'triche':
      return traduire('Triche dans les chiffres');
    case 'spam':
      return traduire('Pub ou spam');
    case 'usurpation':
      return traduire('Se fait passer pour quelqu’un');
    case 'mineur':
      return traduire('Semble avoir moins de 15 ans');
    default:
      return traduire('Autre chose');
  }
}

function titreSignaler(c: CibleOptions): string {
  if (c.genre === 'commentaire') return traduire('Signaler ce commentaire');
  if (c.genre === 'profil') return traduire('Signaler {0}', c.pseudo);
  if (c.genre === 'story') return traduire('Signaler cette story');
  return traduire('Signaler cette publication');
}

function titreSupprimer(c: CibleOptions): string {
  return c.genre === 'commentaire' ? traduire('Supprimer ce commentaire ?') : traduire('Supprimer cette publication ?');
}

export function FeuilleOptions({
  cible,
  onFermer,
  onRetire,
  onSupprimer,
}: {
  cible: CibleOptions | null;
  onFermer: () => void;
  /** appelé après la fermeture, quand le contenu doit sortir de l'écran */
  onRetire?: (quoi: Retrait, c: CibleOptions) => void;
  /** supprimer ce qui est à moi (ou un commentaire sous ma publication) */
  onSupprimer?: (c: CibleOptions) => Promise<void>;
}) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [etape, setEtape] = useState<Etape>('choix');
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  // le retrait attend la fermeture de la feuille
  const aRetirer = useRef<{ quoi: Retrait; c: CibleOptions } | null>(null);

  useEffect(() => {
    if (cible) {
      setEtape('choix');
      setErreur(null);
      setEnvoi(false);
      aRetirer.current = null;
    }
  }, [cible]);

  const fermer = () => {
    const r = aRetirer.current;
    aRetirer.current = null;
    onFermer();
    if (r) onRetire?.(r.quoi, r.c);
  };

  /** Une action envoyée au serveur, avec le message clair s'il refuse */
  const agir = async (faire: () => Promise<void>, ensuite: () => void) => {
    if (envoi) return;
    setEnvoi(true);
    setErreur(null);
    try {
      await faire();
      ensuite();
    } catch (e) {
      logger.warn('[fil] plus d’options', e);
      setErreur(messageErreur(codeErreur(e)));
    } finally {
      setEnvoi(false);
    }
  };

  if (!cible) return <Sheet visible={false} onClose={onFermer}>{null}</Sheet>;
  const actions = actionsOptions(cible).filter((a) => a !== 'supprimer' || !!onSupprimer);

  const choisir = (a: ActionOptions) => {
    setErreur(null);
    if (a === 'signaler') setEtape('motif');
    else if (a === 'bloquer') setEtape('bloquer');
    else if (a === 'supprimer') setEtape('supprimer');
    else if (a === 'masquer')
      void agir(
        () => masquerPublication(cible.id),
        () => {
          aRetirer.current = { quoi: 'masque', c: cible };
          montrerToast(traduire('Publication masquée. Tu ne la verras plus.'));
          fermer();
        },
      );
    else if (a === 'ne_plus_suivre')
      void agir(
        () => nePlusSuivre(cible.auteurId),
        () => {
          aRetirer.current = { quoi: 'plus_suivi', c: cible };
          montrerToast(traduire('Tu ne suis plus {0}.', cible.pseudo));
          fermer();
        },
      );
  };

  const envoyerSignalement = (r: RaisonSignalement) =>
    agir(
      () => {
        // 8 décembre 2026 : une story se signale comme son auteur, l'identifiant de la story dans les détails
        const x = cibleSignalement(cible);
        return x.details ? signaler({ type: x.type, id: x.id }, r, x.details) : signaler({ type: x.type, id: x.id }, r);
      },
      () => {
        notificationAsync(NotificationFeedbackType.Success).catch(() => {});
        setEtape('merci');
      },
    );

  const confirmerBlocage = () =>
    agir(
      () => bloquer(cible.auteurId),
      () => {
        aRetirer.current = { quoi: 'bloque', c: cible };
        notificationAsync(NotificationFeedbackType.Success).catch(() => {});
        setEtape('bloque');
      },
    );

  const confirmerSuppression = () =>
    agir(
      () => (onSupprimer ? onSupprimer(cible) : Promise.resolve()),
      () => {
        aRetirer.current = { quoi: 'supprime', c: cible };
        fermer();
      },
    );

  const ligne = (cle: string, label: string, Icone: LucideIcon, onPress: () => void, danger = false) => (
    <Pressable
      key={cle}
      onPress={() => {
        tapLeger();
        onPress();
      }}
      disabled={envoi}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: envoi }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 56,
        paddingHorizontal: 14,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: c.divider,
        backgroundColor: pressed ? c.fillSoft : c.surface,
        opacity: envoi ? 0.6 : 1,
      })}
    >
      <View style={{ width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: danger ? c.dangerTint : c.fillSubtle }}>
        <Icone size={19} color={danger ? c.danger : c.ink} strokeWidth={2.3} />
      </View>
      <Ink size={15.5} weight="extraBold" color={danger ? c.danger : c.ink} style={{ flex: 1 }} numberOfLines={2}>
        {label}
      </Ink>
      <ChevronRight size={18} color={c.textMuted} strokeWidth={2.3} />
    </Pressable>
  );

  const tete = (sticker: 'alerte' | 'nuage_ok' | 'bouclier' | 'corbeille', titre: string, texte?: string) => (
    <View style={{ alignItems: 'center', gap: 8, paddingBottom: 4 }}>
      <CarreSticker nom={sticker} teinte={sticker === 'nuage_ok' ? 'menthe' : 'peche'} taille={60} />
      <Ink size={20} weight="black" style={{ textAlign: 'center' }} accessibilityRole="header">
        {titre}
      </Ink>
      {texte ? (
        <Ink size={14} weight="medium" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 20 }}>
          {texte}
        </Ink>
      ) : null}
    </View>
  );

  const libelles: Record<ActionOptions, [string, LucideIcon, boolean]> = {
    signaler: [titreSignaler(cible), Flag, false],
    masquer: [traduire('Masquer cette publication'), EyeOff, false],
    ne_plus_suivre: [traduire('Ne plus suivre {0}', cible.pseudo), UserMinus, false],
    supprimer: [cible.genre === 'commentaire' ? traduire('Supprimer ce commentaire') : traduire('Supprimer cette publication'), Trash2, true],
    bloquer: [traduire('Bloquer {0}', cible.pseudo), Ban, true],
  };

  const fini = etape === 'merci' || etape === 'bloque';

  return (
    <Sheet visible onClose={fermer}>
      <View style={{ gap: 10, paddingBottom: 6 }}>
        {etape === 'choix' ? (
          <>
            {cible.aMoi
              ? tete('corbeille', cible.genre === 'commentaire' ? traduire('Ton commentaire') : traduire('Ta publication'))
              : tete('alerte', traduire('Quelque chose ne va pas ?'), cible.genre === 'story' ? traduire('Tu peux la signaler ou bloquer {0}. {0} n’est jamais prévenu.', cible.pseudo) : traduire('Tu peux le signaler, le masquer ou bloquer {0}. {0} n’est jamais prévenu.', cible.pseudo))}
            {actions.map((a) => ligne(a, libelles[a][0], libelles[a][1], () => choisir(a), libelles[a][2]))}
          </>
        ) : null}

        {etape === 'motif' ? (
          <>
            {tete('alerte', traduire('Qu’est ce qui te gêne ?'), traduire('Une seule réponse suffit. Seule l’équipe YOROI lit les signalements.'))}
            <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
              {raisonsOptions(cible.genre).map((r) => ligne(r, libelleRaison(r), Flag, () => void envoyerSignalement(r)))}
            </View>
          </>
        ) : null}

        {etape === 'bloquer' ? (
          <>
            {tete('bouclier', traduire('Bloquer {0} ?', cible.pseudo), traduire('Vous ne verrez plus rien l’un de l’autre : publications, commentaires, classement. {0} n’est pas prévenu. Tu pourras le débloquer dans les réglages de ton profil.', cible.pseudo))}
            <Pressable
              onPress={() => void confirmerBlocage()}
              disabled={envoi}
              accessibilityRole="button"
              accessibilityLabel={traduire('Bloquer {0}', cible.pseudo)}
              style={({ pressed }) => ({ minHeight: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.danger, opacity: pressed || envoi ? 0.8 : 1 })}
            >
              {envoi ? <ActivityIndicator color="#FFFFFF" /> : <Ink size={16.5} weight="black" color="#FFFFFF">{traduire('Bloquer')}</Ink>}
            </Pressable>
          </>
        ) : null}

        {etape === 'supprimer' ? (
          <>
            {tete('corbeille', titreSupprimer(cible), cible.genre === 'commentaire' ? traduire('Il disparaît pour tout le monde.') : traduire('Elle disparaît pour tout le monde, avec ses commentaires et sa photo.'))}
            <Pressable
              onPress={() => void confirmerSuppression()}
              disabled={envoi}
              accessibilityRole="button"
              accessibilityLabel={traduire('Supprimer')}
              style={({ pressed }) => ({ minHeight: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.danger, opacity: pressed || envoi ? 0.8 : 1 })}
            >
              {envoi ? <ActivityIndicator color="#FFFFFF" /> : <Ink size={16.5} weight="black" color="#FFFFFF">{traduire('Supprimer')}</Ink>}
            </Pressable>
          </>
        ) : null}

        {etape === 'merci' ? (
          <>
            {tete('nuage_ok', traduire('Merci de nous l’avoir dit'), traduire('L’équipe YOROI va regarder. {0} n’est pas prévenu.', cible.pseudo))}
            <BoutonPrincipal label={traduire('Fermer')} onPress={fermer} />
            {cible.genre === 'publication' ? <BoutonTexte label={traduire('Masquer aussi cette publication')} onPress={() => choisir('masquer')} disabled={envoi} /> : null}
            <BoutonTexte label={traduire('Bloquer {0} aussi', cible.pseudo)} danger onPress={() => setEtape('bloquer')} disabled={envoi} />
          </>
        ) : null}

        {etape === 'bloque' ? (
          <>
            {tete('nuage_ok', traduire('C’est fait'), traduire('Tu ne verras plus rien de {0}.', cible.pseudo))}
            <BoutonPrincipal label={traduire('Fermer')} onPress={fermer} />
          </>
        ) : null}

        <Message texte={erreur} erreur />
        {envoi && etape === 'motif' ? <ActivityIndicator color={c.accent} /> : null}
        {!fini ? <BoutonTexte label={traduire('Annuler')} onPress={fermer} /> : null}
      </View>
    </Sheet>
  );
}
