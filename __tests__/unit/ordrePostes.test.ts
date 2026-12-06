import { posteDe, regrouperParPoste } from '@/lib/v2/programmes/ordrePostes';

const e = (nom: string, enchaine?: boolean) => ({ nom, ...(enchaine ? { enchaine } : {}) });

describe('ordre des exercices par poste (6 décembre 2026)', () => {
  it('reconnaît les postes partagés', () => {
    expect(posteDe('Développé Couché (Barre)')).toBe('banc');
    expect(posteDe('Développé Incliné (Haltères)')).toBe('banc');
    expect(posteDe('Écarté à la poulie')).toBe('poulie');
    expect(posteDe('Extension triceps à la corde')).toBe('poulie');
    expect(posteDe('Squat Barre Libre')).toBe('rack');
    expect(posteDe('Presse à Cuisses')).toBeNull();
    expect(posteDe('Élévations latérales')).toBeNull();
  });
  it('met les exercices au banc à la suite, le premier reste premier', () => {
    const r = regrouperParPoste([e('Développé Couché (Barre)'), e('Élévations latérales'), e('Écarté à la poulie'), e('Développé Incliné (Haltères)'), e('Extension triceps à la corde')]);
    expect(r.map((x) => x.nom)).toEqual(['Développé Couché (Barre)', 'Développé Incliné (Haltères)', 'Élévations latérales', 'Écarté à la poulie', 'Extension triceps à la corde']);
  });
  it('ne perd ni ne duplique rien', () => {
    const l = [e('Squat Barre Libre'), e('Presse à Cuisses'), e('Soulevé de terre roumain'), e('Leg curl'), e('Mollets debout')];
    const r = regrouperParPoste(l);
    expect(r).toHaveLength(l.length);
    expect(new Set(r.map((x) => x.nom)).size).toBe(l.length);
    expect(r[0].nom).toBe('Squat Barre Libre');
    expect(r[1].nom).toBe('Soulevé de terre roumain');
  });
  it('ne touche pas une séance avec des supersets', () => {
    const l = [e('Développé Couché (Barre)'), e('Élévations latérales', true), e('Développé Incliné (Haltères)')];
    expect(regrouperParPoste(l).map((x) => x.nom)).toEqual(l.map((x) => x.nom));
  });
});

describe('postes des exercices du catalogue', () => {
  it('classe les exercices courants', () => {
    expect(posteDe('Écartés Couché (Haltères)')).toBe('banc');
    expect(posteDe('Curl Incliné (Haltères)')).toBe('banc');
    expect(posteDe('Rowing Haltère (One Arm)')).toBe('banc');
    expect(posteDe('Tirage Serré (V-Bar)')).toBe('poulie');
    expect(posteDe('Pull Over Poulie Haute')).toBe('poulie');
    expect(posteDe('Romanian Deadlift (Haltères)')).toBeNull();
    expect(posteDe('Deadlift Roumain')).toBe('rack');
    expect(posteDe('Développé Militaire (Barre)')).toBe('rack');
    expect(posteDe('Leg Curl Couché')).toBeNull();
    expect(posteDe('Chest Press (Machine)')).toBeNull();
  });
});
