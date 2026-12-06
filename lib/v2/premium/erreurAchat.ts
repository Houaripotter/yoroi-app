/**
 * Le message d'un achat raté, selon ce que dit la boutique (6 décembre 2026, audit « casse ton app » : avant, chaque
 * échec disait « Vérifie ta connexion », même une carte refusée ou un paiement simplement en attente).
 * Codes : PURCHASES_ERROR_CODE de RevenueCat (chaînes « 0 », « 2 », « 20 »…). Code pur, testé dans
 * __tests__/unit/erreurAchat.test.ts. `boutique` : « Apple » ou « Google ».
 */
import { traduire } from '@/lib/i18n/tr';

export type TypeEchecAchat = 'attente' | 'bloque' | 'deja' | 'indisponible' | 'reseau' | 'boutique' | 'autre';

export function typeEchecAchat(code: unknown): TypeEchecAchat {
  switch (String(code ?? '')) {
    case '20': return 'attente';
    case '3': return 'bloque';
    case '6': case '7': case '13': return 'deja';
    case '5': case '18': return 'indisponible';
    case '10': case '35': case '32': return 'reseau';
    case '2': case '12': case '16': return 'boutique';
    default: return 'autre';
  }
}

export function messageEchecAchat(code: unknown, boutique: string): string {
  switch (typeEchecAchat(code)) {
    case 'attente':
      return traduire('Ton paiement est en attente de validation (par exemple une demande d’achat à un parent). Premium s’activera tout seul dès qu’il sera accepté.');
    case 'bloque':
      return traduire('Les achats sont bloqués sur ce téléphone. Regarde dans Réglages, Temps d’écran, Restrictions, ou demande au titulaire du compte {0}.', boutique);
    case 'deja':
      return traduire('Cet abonnement est déjà acheté avec ce compte {0}. Touche Restaurer mes achats pour le récupérer.', boutique);
    case 'indisponible':
      return traduire('Cette offre n’est pas disponible pour ton compte en ce moment. Essaie une autre formule.');
    case 'reseau':
      return traduire('Pas de réseau au moment de payer. Rien n’a été acheté : réessaie quand tu as du réseau.');
    case 'boutique':
      return traduire('La boutique {0} ne répond pas pour le moment. Réessaie dans quelques minutes.', boutique);
    default:
      return traduire('L’achat n’a pas pu aboutir. Vérifie ta connexion, puis ton moyen de paiement dans les réglages de ton compte {0}.', boutique);
  }
}
