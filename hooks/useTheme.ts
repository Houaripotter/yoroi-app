/** Adaptateur Yoroi Chat : le thème d'INRO Chat prend les couleurs de YOROI. */
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';

export function useTheme() {
  const { theme } = useYoroiTheme();
  const c = theme.colors as unknown as Record<string, string>;
  return { isTactical: false, isDark: false, colors: { ...c, accent: c.accent ?? c.primary, text: c.ink, background: c.background, card: c.surface, backgroundCard: c.surface, border: c.border, textSecondary: c.textSecondary, textMuted: c.textMuted ?? c.textSecondary } as Record<string, string> };
}
