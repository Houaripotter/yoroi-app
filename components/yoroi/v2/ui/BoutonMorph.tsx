/**
 * 7 décembre 2026 (Houari : « les animations quand on valide, fais pareil pour les touches quand tu abandonnes,
 * quand tu continues, ça fait plus premium, c'est grave important ») : n'importe quel bouton se resserre en rond
 * de couleur avec la coche, puis l'action part. Le même geste que BoutonPrincipal (MorphRond), pour les boutons
 * secondaires : Continuer, Abandonner, Annuler, les choix des fenêtres.
 */
import React from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { impactAsync, ImpactFeedbackStyle } from '@/lib/v2/vibrations';
import { MorphRond, VERT_REUSSI } from '@/components/yoroi/v2/ui/BoutonPrincipal';

/** le temps du rond avant que l'action parte : le resserrement (320 ms) et la coche qui arrive */
export const DUREE_MORPH_MS = 560;

type Props = Omit<PressableProps, 'onPress' | 'style' | 'children'> & {
  onPress: () => void;
  style: PressableProps['style'];
  children: PressableProps['children'];
  /** couleur du rond : vert par défaut */
  couleur?: string;
  /** le cadre pendant le rond (flex: 1 dans une rangée, par exemple) */
  cadre?: StyleProp<ViewStyle>;
  /** ce que le lecteur d'écran annonce pendant le rond */
  libelleOk?: string;
  rayon?: number;
};

export function BoutonMorph({ onPress, style, children, couleur = VERT_REUSSI, cadre, libelleOk, rayon = 18, disabled, ...reste }: Props) {
  const [taille, setTaille] = React.useState({ l: 0, h: 54 });
  const [rond, setRond] = React.useState(false);
  const monte = React.useRef(true);
  const minuteur = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => {
    monte.current = false;
    if (minuteur.current) clearTimeout(minuteur.current);
  }, []);
  if (rond) return <MorphRond style={cadre} largeur={taille.l} hauteur={taille.h} rayon={rayon} libelle={libelleOk ?? (typeof reste.accessibilityLabel === 'string' ? reste.accessibilityLabel : '')} couleur={couleur} />;
  return (
    <Pressable
      {...reste}
      disabled={disabled}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width > 0) setTaille({ l: Math.round(width), h: Math.round(Math.max(44, height)) });
        reste.onLayout?.(e);
      }}
      onPress={() => {
        if (rond) return;
        impactAsync(ImpactFeedbackStyle.Medium).catch(() => {});
        setRond(true);
        minuteur.current = setTimeout(() => {
          onPress();
          // l'écran reste (une feuille qui se ferme) : le bouton revient pour la prochaine fois
          minuteur.current = setTimeout(() => { if (monte.current) setRond(false); }, 400);
        }, DUREE_MORPH_MS);
      }}
      style={style}
    >
      {children}
    </Pressable>
  );
}
