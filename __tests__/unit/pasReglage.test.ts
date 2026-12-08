/**
 * 8 décembre 2026 (Houari : « de 1 en 1, comme avant, puis ça accélère, 5, 10 ») : les − / + sous la série
 * (lib/v2/seance/pasReglage.ts), la règle du Stepper (pasRapide.ts) : 10 pas de 1, puis 5 jusqu'au 15e, puis 10.
 */
import { appuiReglage, etiquettePas, grosPasMaintenu, pasDuReglage } from '@/lib/v2/seance/pasReglage';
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
