/**
 * Adaptateur Yoroi Chat : les icônes Ionicons d'INRO Chat, retournées en arabe et en hébreu pour les flèches.
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import { Ionicons as Base } from '@expo/vector-icons';
import { EST_RTL } from '@/lib/v2/rtl';

type Props = React.ComponentProps<typeof Base>;
const SENS = /^(chevron|arrow|caret)-(back|forward)/;

export function estIconeSens(nom: unknown): boolean {
  return typeof nom === 'string' && SENS.test(nom);
}

function IoniconsRTLBase(props: Props) {
  if (!EST_RTL || !estIconeSens(props.name)) return <Base {...props} />;
  const plat = StyleSheet.flatten(props.style) ?? {};
  const t = Array.isArray(plat.transform) ? plat.transform : [];
  return <Base {...props} style={[props.style, { transform: [...t, { scaleX: -1 }] }]} />;
}

export const Ionicons = Object.assign(IoniconsRTLBase, { glyphMap: Base.glyphMap });
