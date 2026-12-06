// YOROI : fonction Edge "moderer" (6 decembre 2026).
//
// Appelee par l'app AVANT de publier sur le fil ou de commenter, avec la session de l'utilisateur.
//  1. verifie qui appelle (jeton de session) ;
//  2. envoie le texte et la photo a la moderation d'OpenAI (gratuite, modele omni-moderation-latest) ;
//  3. si c'est propre, note un feu vert dans private.moderation_ok (lu par create_post et add_comment) ;
//  4. si c'est choquant, refuse, et la photo deja envoyee est effacee tout de suite.
//
// Secret a regler dans Supabase : OPENAI_API_KEY. Sans lui, tout passe (reponse filtre: "non_configure")
// pour que le fil marche pendant les essais. Si OpenAI ne repond pas : le texte seul passe, une photo est refusee.
// La cle service_role est fournie par Supabase. Elle n'est JAMAIS dans l'app.
import { createClient } from 'npm:@supabase/supabase-js@2';

function clesServeur(): string[] {
  const cles: string[] = [];
  const ancienne = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (ancienne) cles.push(ancienne);
  try {
    const nouvelles = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>;
    for (const v of Object.values(nouvelles)) if (typeof v === 'string' && v) cles.push(v);
  } catch {
    // pas de nouvelles cles
  }
  return cles;
}

const ENTETES = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function reponse(corps: unknown, status = 200): Response {
  return new Response(JSON.stringify(corps), { status, headers: { ...ENTETES, 'Content-Type': 'application/json' } });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// Seuils : un peu plus stricts que le "flagged" d'OpenAI pour la nudite (photos de sport torse nu = acceptees,
// le modele les note bas ; une photo sexuelle est notee tres haut).
const SEUILS: Record<string, number> = {
  sexual: 0.5,
  'sexual/minors': 0.2,
  'violence/graphic': 0.6,
  'self-harm': 0.6,
  'self-harm/intent': 0.5,
  'self-harm/instructions': 0.5,
  harassment: 0.8,
  'harassment/threatening': 0.6,
  hate: 0.7,
  'hate/threatening': 0.5,
  illicit: 0.8,
  'illicit/violent': 0.6,
};

type Resultat = { flagged: boolean; categories: Record<string, boolean>; category_scores: Record<string, number> };

function choquant(r: Resultat): string | null {
  for (const [cat, seuil] of Object.entries(SEUILS)) {
    if ((r.category_scores?.[cat] ?? 0) >= seuil) return cat;
  }
  return r.flagged ? Object.keys(r.categories ?? {}).find((k) => r.categories[k]) ?? 'autre' : null;
}

function enBase64(octets: Uint8Array): string {
  let s = '';
  const pas = 0x8000;
  for (let i = 0; i < octets.length; i += pas) s += String.fromCharCode(...octets.subarray(i, i + pas));
  return btoa(s);
}

async function empreinte(texte: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte));
  return Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: ENTETES });
  if (req.method !== 'POST') return reponse({ erreur: 'methode' }, 405);

  const jeton = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!jeton) return reponse({ erreur: 'non_connecte' }, 401);
  const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', clesServeur()[0] ?? '', { auth: { persistSession: false } });
  const { data: u, error: eu } = await admin.auth.getUser(jeton);
  const uid = u?.user?.id;
  if (eu || !uid) return reponse({ erreur: 'non_connecte' }, 401);

  const corps = (await req.json().catch(() => ({}))) as { type?: string; id?: string; texte?: string; photo?: string | null };
  const type = corps.type === 'commentaire' ? 'commentaire' : corps.type === 'publication' ? 'publication' : null;
  if (!type) return reponse({ erreur: 'donnees_invalides' }, 400);
  const texte = String(corps.texte ?? '').trim().slice(0, 2000);
  const photo = corps.photo ? String(corps.photo) : null;
  if (type === 'publication') {
    if (!corps.id || !UUID.test(corps.id)) return reponse({ erreur: 'donnees_invalides' }, 400);
    if (photo && photo !== `${uid}/${corps.id}.jpg`) return reponse({ erreur: 'donnees_invalides' }, 400);
  }

  // la cle du feu vert, relue par create_post (publication) ou add_comment (commentaire)
  const cle = type === 'publication' ? `post:${corps.id}:${await empreinte(texte)}` : `com:${await empreinte(texte)}`;
  const feuVert = async (filtre: string) => {
    const { error } = await admin.rpc('moderation_feu_vert', { p_author: uid, p_cle: cle });
    if (error) return reponse({ erreur: 'serveur', detail: error.message }, 500);
    return reponse({ ok: true, filtre });
  };
  const refuser = async (raison: string) => {
    if (photo) await admin.storage.from('post_photos').remove([photo]).catch(() => {});
    return reponse({ ok: false, raison });
  };

  const cleOpenAI = Deno.env.get('OPENAI_API_KEY');
  if (!cleOpenAI) return await feuVert('non_configure');

  const entrees: unknown[] = [];
  if (texte) entrees.push({ type: 'text', text: texte });
  if (photo) {
    const { data: fichier, error } = await admin.storage.from('post_photos').download(photo);
    if (error || !fichier) return reponse({ erreur: 'photo_absente' }, 400);
    const b64 = enBase64(new Uint8Array(await fichier.arrayBuffer()));
    entrees.push({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${b64}` } });
  }
  if (!entrees.length) return await feuVert('rien_a_verifier');

  try {
    const r = await fetch('https://api.openai.com/v1/moderations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${cleOpenAI}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'omni-moderation-latest', input: entrees }),
    });
    if (!r.ok) throw new Error(`openai ${r.status}`);
    const j = (await r.json()) as { results?: Resultat[] };
    for (const res of j.results ?? []) {
      const cat = choquant(res);
      if (cat) return await refuser(cat);
    }
    return await feuVert('ok');
  } catch (e) {
    console.error('moderation indisponible', e);
    // sans avis du filtre : un texte passe (Signaler reste la), une photo attend
    if (photo) return await refuser('filtre_indisponible');
    return await feuVert('indisponible');
  }
});
