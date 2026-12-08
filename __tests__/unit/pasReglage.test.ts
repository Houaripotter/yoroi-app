/**
 * 8 décembre 2026 (Houari : « de 1 en 1, comme avant, puis ça accélère, 5, 10 ») : les − / + sous la série
 * (lib/v2/seance/pasReglage.ts), la règle du Stepper (pasRapide.ts) : 10 pas de 1, puis 5 jusqu'au 15e, puis 10.
 */
import { appuiFin, appuiReglage, etiquettePas, grosPasMaintenu, lireSaisie, pasDuReglage, PAS_FIN } from '@/lib/v2/seance/pasReglage';
import { RAFALE_VIDE, type Rafale } from '@/lib/v2/seances/pasRapide';

/** n appuis sur le même bouton, espacés de `ecart` ms ; les valeurs après chaque appui */
function appuis(cle: 'weight' | 'reps' | 'plaques', dir: 1 | -1, depart: number, n: number, ecart: number, pasBase?: number) {
  let r: Rafale = RAFALE_VIDE;
  let v = depart;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = appuiReglage(r, cle, dir, v, 1000 + i * ecart, Infinity, pasBase);
    r = a.rafale;
    v = a.valeur;
    out.push(v);
  }
  return out;
}

describe('pas des − / + de la séance', () => {
  it('le pas de base est 1 (kilos, livres, répétitions, plaques)', () => {
    expect(pasDuReglage('weight').pas).toBe(1);
    expect(pasDuReglage('reps')).toEqual({ pas: 1, saut: null });
    expect(appuis('weight', 1, 40, 1, 0)).toEqual([41]);
  });

  it('appuis lents : toujours 1', () => {
    expect(appuis('weight', 1, 40, 20, 600)[19]).toBe(60);
  });

  it('appuis rapprochés : 10 pas de 1, puis 5, puis 10', () => {
    const v = appuis('weight', 1, 40, 18, 150);
    expect(v[9]).toBe(50);
    expect(v[10]).toBe(55); // 11e : pas moyen, calé sur 5
    expect(v[14]).toBe(75);
    expect(v[15]).toBe(80); // 16e : saut de 10, calé sur 10
    expect(v[16]).toBe(90);
  });

  it('jamais sous 0', () => {
    expect(appuis('weight', -1, 2, 5, 600)).toEqual([1, 0, 0, 0, 0]);
    expect(appuis('reps', -1, 1, 3, 600)).toEqual([0, 0, 0]);
  });

  it('répétitions : toujours 1, même en appuis rapides', () => {
    expect(appuis('reps', 1, 10, 20, 100)[19]).toBe(30);
  });

  it('secondes : le pas imposé, sans accélération', () => {
    expect(appuis('reps', 1, 30, 12, 100, 5)[11]).toBe(90);
  });

  it('appui maintenu : 1, puis 5 après 10 pas, puis 10 après 15', () => {
    expect(grosPasMaintenu('weight', 10)).toBeNull();
    expect(grosPasMaintenu('weight', 11)).toBe(5);
    expect(grosPasMaintenu('weight', 16)).toBe(10);
    expect(grosPasMaintenu('reps', 30)).toBeNull();
    expect(grosPasMaintenu('plaques', 16)).toBe(5);
  });

  it('la bulle quand le pas change', () => {
    expect(etiquettePas(1, 5)).toBe('+5');
    expect(etiquettePas(-1, 10)).toBe('−10');
    expect(etiquettePas(1, null)).toBeNull();
  });
});

describe('livres', () => {
  it('pas de 1 lb, puis 10, puis 20, comme le Stepper', () => {
    expect(pasDuReglage('weight', undefined, true)).toEqual({ pas: 1, saut: 20 });
    expect(grosPasMaintenu('weight', 11, undefined, true)).toBe(10);
    expect(grosPasMaintenu('weight', 16, undefined, true)).toBe(20);
  });
});

/**
 * 8 décembre 2026 (Houari : « le 0,1 pour ajouter sur les poids a disparu aussi ») : les petits −0,1 / +0,1
 * reviennent à l'identique du commit 0cbf87ce0 (Stepper, fine={0.1}), et le clavier lit 31,5 comme 31.5.
 */
describe('petits boutons −0,1 / +0,1 de la charge', () => {
  it('le pas fin est 0,1', () => {
    expect(PAS_FIN).toBe(0.1);
  });

  it('31,5 + 0,1 donne 31,6, sans erreur de virgule flottante', () => {
    expect(appuiFin(31.5, 1)).toBe(31.6);
    expect(appuiFin(39, -1)).toBe(38.9);
    let v = 39;
    for (let i = 0; i < 10; i++) v = appuiFin(v, 1);
    expect(v).toBe(40);
  });

  it('jamais d accélération : 30 appuis donnent 3 kg', () => {
    let v = 40;
    for (let i = 0; i < 30; i++) v = appuiFin(v, 1);
    expect(v).toBe(43);
  });

  it('jamais sous 0, jamais au dessus du maximum', () => {
    expect(appuiFin(0, -1)).toBe(0);
    expect(appuiFin(0.05, -1)).toBe(0);
    expect(appuiFin(500, 1, 500)).toBe(500);
  });

  it('les gros − / + gardent le pas de 1 et l accélération', () => {
    expect(appuis('weight', 1, 31.5, 1, 0)).toEqual([32.5]);
    const v = appuis('weight', 1, 40, 16, 150);
    expect(v[9]).toBe(50);
    expect(v[15]).toBe(80);
  });
});

describe('saisie au clavier', () => {
  it('accepte la virgule et le point décimal', () => {
    expect(lireSaisie('31,5')).toBe(31.5);
    expect(lireSaisie('31.5')).toBe(31.5);
    expect(lireSaisie(' 31, 5 ')).toBe(31.5);
    expect(lireSaisie('31,')).toBe(31);
    expect(lireSaisie('0,1')).toBe(0.1);
    expect(lireSaisie('40')).toBe(40);
  });

  it('refuse ce qui n est pas un nombre positif', () => {
    expect(lireSaisie('')).toBeNull();
    expect(lireSaisie(',')).toBeNull();
    expect(lireSaisie('abc')).toBeNull();
    expect(lireSaisie('-5')).toBeNull();
    expect(lireSaisie('3,1,5')).toBeNull();
  });
});
