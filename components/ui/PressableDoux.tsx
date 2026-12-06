/**
 * Adaptateur Yoroi Chat : le Pressable d'INRO Chat qui pâlit un peu sous le doigt.
 */
import React, { forwardRef } from 'react';
import { Pressable, StyleSheet, type PressableProps, type View, type ViewStyle } from 'react-native';

function estUnVoile(style: unknown): boolean {
  const s = StyleSheet.flatten(style as ViewStyle) as ViewStyle | undefined;
  return !!s && s.position === 'absolute' && s.top === 0 && s.left === 0 && (s.right === 0 || s.width === '100%') && (s.bottom === 0 || s.height === '100%');
}

export const PressableDoux = forwardRef<View, PressableProps>(function PressableDoux(props, ref) {
  const { style, onPress, onLongPress, disabled } = props;
  if (typeof style === 'function' || (!onPress && !onLongPress) || disabled || estUnVoile(style)) {
    return <Pressable ref={ref} {...props} />;
  }
  return <Pressable ref={ref} {...props} style={({ pressed }) => [style, pressed && { opacity: 0.78 }]} />;
});
