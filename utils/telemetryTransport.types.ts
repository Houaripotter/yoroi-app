/** Contrat du transport de la mesure : la coquille et le transport reel le respectent tous les deux. */
export interface Transport {
  /** Vrai seulement quand Firebase est reellement branche */
  disponible: boolean;
  /** mesure : statistiques d'usage (accord donne) ; plantages : rapports de plantage (par defaut, la mesure) */
  init(mesure: boolean, plantages?: boolean): Promise<void>;
  setActif(mesure: boolean): Promise<void>;
  /** 8 decembre 2026 : les rapports de plantage ont leur propre interrupteur */
  setPlantages(actif: boolean): Promise<void>;
  evenement(nom: string, params?: Record<string, string>): Promise<boolean>;
  filAriane(nom: string, params?: Record<string, string>): void;
  proprietes(p: Record<string, string | undefined>): void;
  idInstance(): Promise<string | null>;
}
