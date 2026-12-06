/**
 * Yoroi Chat (6 décembre 2026) : les jeux de soignants d'Yoroi Chat (normes bio, médicaments, calcul de dose,
 * quiz et versus médicaux) restent dans YOROI. Ici leurs données sont vides et les jeux sont retirés de la liste
 * (app/messenger/jeux/[id].tsx). Le code des jeux reste identique à YOROI pour garder un seul serveur commun.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const BIO_NORMS: any[] = [];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const MEDICATIONS: any[] = [];
export function getDrugClassLabel(_c?: string): string {
  return '';
}
export const DAILY_QUESTIONS: { enonce: string; choix: string[]; bonnes: number[]; explication: string; source: { organisme: string } }[] = [
  { enonce: '', choix: ['', ''], bonnes: [0], explication: '', source: { organisme: '' } },
];
export type QuizTopic = string;
export function generateQuiz(_t: QuizTopic, _n: number): { question: string; options: string[]; correctIndex: number; explanation?: string; source?: string }[] {
  return [];
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const DUELS: any[] = [{}];
/** Les jeux gardés dans Yoroi Chat */
export const JEUX_YOROI = new Set(['aligne4', 'navale', 'mines', 'morpion']);
