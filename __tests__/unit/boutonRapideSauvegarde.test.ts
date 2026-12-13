import { etatBoutonRapide } from '@/lib/v2/sauvegarde/boutonRapide';

const base = { enLigneAllumee: false, compteConnecte: false, dossierRelie: false, dossierPerdu: false };

describe('bouton rapide Sauvegarder', () => {
  it('en ligne allumée et compte connecté : Sauvegarder', () => {
    const r = etatBoutonRapide({ ...base, enLigneAllumee: true, compteConnecte: true });
    expect(r.action).toBe('sauvegarder');
    expect(r.libelle).toBe('Sauvegarder');
    expect(r.sousTitre).toBeNull();
  });
  it('dossier cloud accessible, pas de compte : Sauvegarder', () => {
    expect(etatBoutonRapide({ ...base, dossierRelie: true }).action).toBe('sauvegarder');
  });
  it('en ligne allumée mais déconnecté : Me connecter', () => {
    const r = etatBoutonRapide({ ...base, enLigneAllumee: true, dossierRelie: true });
    expect(r.action).toBe('connecter');
    expect(r.libelle).toBe('Me connecter');
    expect(r.sousTitre).toBe('Connecte toi pour sauvegarder en ligne');
  });
  it('rien de configuré : Activer', () => {
    const r = etatBoutonRapide(base);
    expect(r.action).toBe('activer');
    expect(r.libelle).toBe('Activer');
    expect(r.sousTitre).toBe('Pas encore activée');
  });
  it('dossier perdu : Choisir le dossier', () => {
    const r = etatBoutonRapide({ ...base, dossierPerdu: true });
    expect(r.action).toBe('choisir_dossier');
    expect(r.libelle).toBe('Choisir le dossier');
    expect(r.sousTitre).not.toBeNull();
  });
  it('dossier perdu mais compte en ligne connecté : Sauvegarder', () => {
    expect(etatBoutonRapide({ ...base, enLigneAllumee: true, compteConnecte: true, dossierPerdu: true }).action).toBe('sauvegarder');
  });
  it('compte déconnecté prime sur le dossier perdu', () => {
    expect(etatBoutonRapide({ ...base, enLigneAllumee: true, dossierPerdu: true }).action).toBe('connecter');
  });
});
