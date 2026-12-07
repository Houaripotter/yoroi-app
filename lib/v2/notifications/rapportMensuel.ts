/**
 * « Rapport mensuel » (7 décembre 2026, d'après Hevy) : la notification du 1er du mois, qui ouvre ton bilan du mois
 * (app/bilan-periode.tsx?type=mois), a son propre interrupteur dans Notifications (socialCards.monthly).
 * Avant ce jour, elle était programmée avec la carte à partager : un réglage sans `monthly` suit donc cet
 * interrupteur, rien ne change pour qui ne touche à rien.
 * Testé dans __tests__/unit/rapportMensuel.test.ts.
 */
export function rapportMensuelActif(s: { enabled?: boolean; monthly?: boolean } | null | undefined): boolean {
  if (typeof s?.monthly === 'boolean') return s.monthly;
  return !!s?.enabled;
}
