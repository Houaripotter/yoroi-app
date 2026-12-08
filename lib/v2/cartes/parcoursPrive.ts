/**
 * 8 décembre 2026 (« Ton parcours », Houari : les parcours GPS sur le fil et en story) : la logique PURE du parcours partagé.
 * Confidentialité, par défaut :
 *  - le début et la fin du tracé sont retirés (300 m par défaut, réglable), pour ne jamais montrer la porte de la maison ;
 *  - jamais de fond de carte réel ni de nom de lieu ;
 *  - aucune coordonnée GPS ne part sur le serveur : seule l'image de la carte part.
 * Testée dans __tests__/unit/parcoursPrive.test.ts.
 */

export type PointGps = { latitude?: number; longitude?: number };

/** Les distances proposées dans le réglage, en mètres (0 : rien n'est caché) */
export const CACHER_CHOIX = [0, 200, 300, 500] as const;
export const CACHER_DEFAUT = 300;

/** Ce qui doit rester du parcours après la coupe, en mètres : en dessous, on ne montre rien */
export const RESTE_MINI_M = 150;

const RAYON_TERRE_M = 6371000;
const enRad = (x: number) => (x * Math.PI) / 180;

/** Distance entre deux points GPS, en mètres (formule de haversine) */
export function distanceM(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const dLat = enRad(b.latitude - a.latitude);
  const dLon = enRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(enRad(a.latitude)) * Math.cos(enRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * RAYON_TERRE_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Le réglage reçu (texte, nombre, absent) ramené à l'un des choix ; absent ou illisible : 300 m */
export function cacherValide(v: unknown): number {
  const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN;
  return (CACHER_CHOIX as readonly number[]).includes(n) ? n : CACHER_DEFAUT;
}

type Pt = { latitude: number; longitude: number };

function valides<T extends PointGps>(pts: T[] | null | undefined): (T & Pt)[] {
  if (!Array.isArray(pts)) return [];
  return pts.filter((p) => p && Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && Math.abs(p.latitude!) <= 90 && Math.abs(p.longitude!) <= 180 && !(p.latitude === 0 && p.longitude === 0)) as (T & Pt)[];
}

/** Longueur du parcours en mètres */
export function longueurM(pts: PointGps[] | null | undefined): number {
  const l = valides(pts);
  let t = 0;
  for (let i = 1; i < l.length; i++) t += distanceM(l[i - 1], l[i]);
  return t;
}

function pointA(a: Pt, b: Pt, f: number): Pt {
  return { latitude: a.latitude + f * (b.latitude - a.latitude), longitude: a.longitude + f * (b.longitude - a.longitude) };
}

/**
 * Retire les `cacherM` premiers et les `cacherM` derniers mètres du tracé. Le nouveau premier et dernier point sont
 * placés par calcul exactement à cette distance (jamais un point plus proche qui trahirait le départ).
 * Renvoie null si le tracé est trop court pour qu'il en reste au moins RESTE_MINI_M : on ne montre alors aucun parcours.
 * cacherM à 0 : le tracé est rendu tel quel (points valides seulement).
 */
export function couperExtremites<T extends PointGps>(pts: T[] | null | undefined, cacherM: number): Pt[] | null {
  const l = valides(pts).map((p) => ({ latitude: p.latitude, longitude: p.longitude }));
  if (l.length < 2) return null;
  const c = Math.max(0, Number.isFinite(cacherM) ? cacherM : CACHER_DEFAUT);
  if (c === 0) return l;
  const cum = [0];
  for (let i = 1; i < l.length; i++) cum.push(cum[i - 1] + distanceM(l[i - 1], l[i]));
  const total = cum[cum.length - 1];
  if (total - 2 * c < RESTE_MINI_M) return null;
  const debut = c;
  const fin = total - c;
  const out: Pt[] = [];
  for (let i = 0; i < l.length; i++) {
    if (cum[i] > debut && cum[i] < fin) {
      if (!out.length) {
        const f = (debut - cum[i - 1]) / Math.max(1e-9, cum[i] - cum[i - 1]);
        out.push(pointA(l[i - 1], l[i], f));
      }
      out.push(l[i]);
    }
  }
  // aucun sommet entre les deux bornes (segments très longs) : les deux bornes seules
  const premier = out.length ? out : [];
  const iDebut = cum.findIndex((x) => x >= debut);
  const iFin = cum.findIndex((x) => x >= fin);
  if (!premier.length) {
    const a = pointA(l[iDebut - 1], l[iDebut], (debut - cum[iDebut - 1]) / Math.max(1e-9, cum[iDebut] - cum[iDebut - 1]));
    out.push(a);
  }
  const b = pointA(l[iFin - 1], l[iFin], (fin - cum[iFin - 1]) / Math.max(1e-9, cum[iFin] - cum[iFin - 1]));
  out.push(b);
  return out.length >= 2 ? out : null;
}

/**
 * Ramène un tracé (points entre 0 et 1, ratio largeur sur hauteur) dans une boîte w x h, mis à l'échelle sans déformation
 * et centré. Renvoie les points en pixels de la boîte (x0, y0 = coin haut gauche).
 */
export function cadrerTrace(points: [number, number][], ratio: number, boite: { x: number; y: number; w: number; h: number }): [number, number][] {
  const r = ratio > 0 ? ratio : 1;
  const w = r > boite.w / boite.h ? boite.w : boite.h * r;
  const h = r > boite.w / boite.h ? boite.w / r : boite.h;
  const x0 = boite.x + (boite.w - w) / 2;
  const y0 = boite.y + (boite.h - h) / 2;
  return points.map(([x, y]) => [x0 + x * w, y0 + y * h]);
}

const CLES_GPS = /^(latitude|longitude|lat|lon|lng|routepoints|route|trace|points|coords?|coordinates|startlatitude|startlongitude|routeboundingbox|location_lat|location_lon)$/i;

/** Vrai si l'objet (ou l'un de ses sous-objets) porte une coordonnée GPS : sert de garde avant d'envoyer un résumé */
export function contientGps(v: unknown, profondeur = 0): boolean {
  if (v == null || profondeur > 6) return false;
  if (Array.isArray(v)) return v.some((x) => contientGps(x, profondeur + 1));
  if (typeof v === 'object') {
    return Object.entries(v as Record<string, unknown>).some(([k, x]) => CLES_GPS.test(k) || contientGps(x, profondeur + 1));
  }
  return false;
}
