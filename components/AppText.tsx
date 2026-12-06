/**
 * Adaptateur Yoroi Chat (6 décembre 2026) : le code d'INRO Chat est repris tel quel et importe AppText.
 * Ici AppText traduit son texte avec traduire() de YOROI (le français est la source, comme dans INRO).
 */
import React, { createContext } from 'react';
import { Text, type TextProps } from 'react-native';
import { traduire } from '@/lib/i18n/tr';

export const PoliceSysteme = createContext(false);

export function AppText({ noTranslate, children, ...props }: TextProps & { noSmall?: boolean; noScale?: boolean; noTranslate?: boolean }) {
  let texte: React.ReactNode = children;
  if (!noTranslate) {
    if (typeof children === 'string') texte = traduire(children);
    else if (Array.isArray(children)) {
      const tout = children.every((c) => typeof c === 'string' || typeof c === 'number');
      const joint = tout ? children.join('') : '';
      const entier = tout ? traduire(joint) : joint;
      texte = tout && entier !== joint ? entier : children.map((c) => (typeof c === 'string' ? traduire(c) : c));
    }
  }
  return (
    <Text maxFontSizeMultiplier={1.35} {...props}>
      {texte}
    </Text>
  );
}

export default AppText;
