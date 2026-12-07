/**
 * 7 décembre 2026 : un coureur de la piste.
 * 7 décembre 2026, soir (Houari) : la course se fait doucement, sur une seule horloge partagée par tous (progres, de 0
 * au départ à 1 à l'arrivée, pilote natif) : chacun suit ses clés de trajet (par à coups au moment de ses séances
 * quand on connaît leurs heures, sinon une avance régulière). Pendant le trajet, sa figure :
 *  - moto, vélo, trottinette, cheval : il se cabre (rotation autour de la roue arrière), puis retombe avec un rebond ;
 *  - voiture, kart : il dérape (l'arrière chasse de quelques degrés), avec un petit nuage de fumée derrière ;
 *  - skate : un petit saut ; fusée : elle vibre et crache des flammes.
 * Le badge du rang reste droit au dessus du coureur. Droite à gauche : la position est en « left » (retourné tout
 * seul), les transforms ne le sont pas : on inverse leur sens.
 */
import React, { useMemo } from 'react';
import { Animated, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { EST_RTL } from '@/lib/v2/rtl';
import { clesFigure } from '@/lib/v2/social/courseTemps';
import type { Cles, Figure } from '@/lib/v2/social/courseTemps';

const SENS = EST_RTL ? -1 : 1;

export function CoureurAnime({
  progres,
  trajet,
  utile,
  figure,
  moments,
  largeur,
  hauteur,
  sol,
  badge,
  style,
  children,
}: {
  progres: Animated.Value;
  /** la part de la piste parcourue selon l'instant de la course */
  trajet: Cles;
  /** la longueur utile de la piste, en points */
  utile: number;
  figure: Figure;
  moments: readonly number[];
  largeur: number;
  hauteur: number;
  /** le bas des roues, depuis le haut de la boîte */
  sol: number;
  badge?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const translateX = useMemo(() => progres.interpolate({ inputRange: trajet.entree, outputRange: trajet.sortie.map((f) => SENS * f * utile), extrapolate: 'clamp' }), [progres, trajet, utile]);
  const f = useMemo(() => clesFigure(figure, moments), [figure, moments]);
  const rotate = useMemo(() => progres.interpolate({ inputRange: f.rot.entree, outputRange: f.rot.sortie.map((d) => `${SENS * d}deg`), extrapolate: 'clamp' }), [progres, f]);
  const montee = useMemo(() => progres.interpolate({ inputRange: f.dy.entree, outputRange: f.dy.sortie, extrapolate: 'clamp' }), [progres, f]);
  const effet = useMemo(() => progres.interpolate({ inputRange: f.effet.entree, outputRange: f.effet.sortie, extrapolate: 'clamp' }), [progres, f]);

  // le pivot : la roue arrière pour se cabrer ou sauter, la roue avant pour que l'arrière chasse au dérapage
  const px = SENS * (figure === 'derapage' ? 0.28 : -0.28) * largeur;
  const py = sol - hauteur / 2;
  const avecEffet = figure === 'derapage' || figure === 'fusee';

  return (
    <Animated.View style={[style, { width: largeur, height: hauteur, transform: [{ translateX }] }]}>
      {avecEffet ? <Effet figure={figure} effet={effet} largeur={largeur} sol={sol} /> : null}
      <Animated.View style={{ width: largeur, height: hauteur, transform: [{ translateX: px }, { translateY: py }, { rotate }, { translateX: -px }, { translateY: -py }, { translateY: montee }] }}>
        {children}
      </Animated.View>
      {badge}
    </Animated.View>
  );
}

/** La fumée du dérapage (trois ronds gris qui grossissent et s'effacent) ou les flammes de la fusée */
function Effet({ figure, effet, largeur, sol }: { figure: Figure; effet: Animated.AnimatedInterpolation<number>; largeur: number; sol: number }) {
  if (figure === 'fusee') {
    const t = Math.max(6, largeur * 0.16);
    const echelle = effet.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1.15] });
    return (
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -t * 0.9, top: sol - largeur * 0.3 - t / 2, width: t * 1.6, height: t, opacity: effet, transform: [{ scaleX: echelle }] }}>
        <View style={{ position: 'absolute', left: 0, top: 0, width: t * 1.6, height: t, borderRadius: t, backgroundColor: '#F2643A' }} />
        <View style={{ position: 'absolute', left: t * 0.5, top: t * 0.2, width: t, height: t * 0.6, borderRadius: t, backgroundColor: '#F7B733' }} />
      </Animated.View>
    );
  }
  const ronds = [0, 1, 2];
  const r = Math.max(5, largeur * 0.12);
  return (
    <>
      {ronds.map((i) => {
        const opacite = effet.interpolate({ inputRange: [0, 1], outputRange: [0, 0.55 - i * 0.13] });
        const echelle = effet.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.3, 0.9 + i * 0.25, 1.2 + i * 0.35] });
        return (
          <Animated.View
            key={i}
            pointerEvents="none"
            style={{ position: 'absolute', left: -r * 0.6 - i * r * 0.9, top: sol - r * (1.2 + i * 0.25), width: r * 2, height: r * 2, borderRadius: r, backgroundColor: '#9AA0AE', opacity: opacite, transform: [{ scale: echelle }] }}
          />
        );
      })}
    </>
  );
}
