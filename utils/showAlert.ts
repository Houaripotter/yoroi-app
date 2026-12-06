/** Adaptateur Yoroi Chat : les fenêtres d'INRO Chat prennent la fenêtre de YOROI. */
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import type { AlertButton } from 'react-native';

export function showAlert(title: string, message?: string, buttons?: AlertButton[]): void {
  appAlert(title, message, (buttons as never) ?? null);
}
