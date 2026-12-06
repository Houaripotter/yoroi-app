import { decoderPeseeXiaomi, peseeFinale } from '@/lib/v2/balance/xiaomi';

describe('Balance Xiaomi en Bluetooth', () => {
  it('lit une pesée stable de la Body Composition Scale 2 (relevé publié par Gadgetbridge)', () => {
    const p = decoderPeseeXiaomi('181b', '0224EA07070714341BFEFFE63C');
    expect(p).toEqual({ kg: 77.95, stable: true, descendue: false, impedance: null, modele: 'composition2' });
    expect(peseeFinale(p)).toBe(true);
  });

  it('pas stable tant que la balance pèse', () => {
    const p = decoderPeseeXiaomi('181b', '0204EA07070714341B0000E63C');
    expect(p?.stable).toBe(false);
    expect(peseeFinale(p)).toBe(false);
  });

  it('garde l’impédance quand la balance l’a mesurée', () => {
    // drapeaux 0x26 : impédance + stable ; impédance 0x01F4 = 500 ohms
    const p = decoderPeseeXiaomi('181b', '0226EA07070714341BF401E63C');
    expect(p?.impedance).toBe(500);
  });

  it('lit le poids de la Mi Smart Scale 2 (service 181D)', () => {
    const p = decoderPeseeXiaomi('181d', '220c49e6070b06011620');
    expect(p?.kg).toBe(93.5);
    expect(p?.stable).toBe(true);
  });

  it('refuse ce qui n’est pas une pesée', () => {
    expect(decoderPeseeXiaomi('180f', '0102')).toBeNull();
    expect(decoderPeseeXiaomi('181b', 'zz')).toBeNull();
    expect(decoderPeseeXiaomi('181b', '0224')).toBeNull();
  });
});
