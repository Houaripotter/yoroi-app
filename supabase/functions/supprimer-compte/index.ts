// YOROI : fonction Edge "supprimer-compte" (5 decembre 2026).
//
// Appelee par l'app (bouton Supprimer mon compte), avec la session de l'utilisateur.
// Elle fait, dans l'ordre :
//  1. verifie qui appelle (jeton de session) ;
//  2. si l'app envoie un code Apple tout frais, revoque l'acces "Se connecter avec Apple"
//     (regle App Store 5.1.1 v). Il faut pour cela les secrets APPLE_TEAM_ID, APPLE_KEY_ID,
//     APPLE_PRIVATE_KEY (le contenu du fichier .p8) et APPLE_CLIENT_ID (com.houari.yoroi).
//     Sans eux, la suppression se fait quand meme et la reponse le dit (apple: "non_configure") ;
//  3. efface tous ses fichiers : sauvegardes, photos des sauvegardes, photos du fil social ;
//  4. supprime le compte. Tout le reste part par cascade (profil, amis, stats, publications...).
//     Serveur commun (6 decembre 2026) : si la personne a un compte INRO, seul YOROI est efface.
//
// La cle service_role est fournie par Supabase (SUPABASE_SERVICE_ROLE_KEY). Elle n'est JAMAIS dans l'app.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { importPKCS8, SignJWT } from 'npm:jose@5';

// La cle serveur : l'ancienne cle service_role, ou la premiere des nouvelles cles secretes (sb_secret_...)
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

async function revoquerApple(code: string): Promise<string> {
  const equipe = Deno.env.get('APPLE_TEAM_ID');
  const cle = Deno.env.get('APPLE_KEY_ID');
  const prive = Deno.env.get('APPLE_PRIVATE_KEY');
  const client = Deno.env.get('APPLE_CLIENT_ID') ?? 'com.houari.yoroi';
  if (!equipe || !cle || !prive) return 'non_configure';
  try {
    const pk = await importPKCS8(prive.replace(/\\n/g, '\n'), 'ES256');
    const secret = await new SignJWT({})
      .setProtectedHeader({ alg: 'ES256', kid: cle })
      .setIssuer(equipe)
      .setIssuedAt()
      .setExpirationTime('5m')
      .setAudience('https://appleid.apple.com')
      .setSubject(client)
      .sign(pk);

    // le code donne un jeton de rafraichissement, que l'on revoque aussitot
    const r1 = await fetch('https://appleid.apple.com/auth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: client, client_secret: secret, code, grant_type: 'authorization_code' }),
    });
    const t = (await r1.json().catch(() => ({}))) as { refresh_token?: string; access_token?: string };
    const jeton = t.refresh_token ?? t.access_token;
    if (!r1.ok || !jeton) return 'echec_code';

    const r2 = await fetch('https://appleid.apple.com/auth/revoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: client,
        client_secret: secret,
        token: jeton,
        token_type_hint: t.refresh_token ? 'refresh_token' : 'access_token',
      }),
    });
    return r2.ok ? 'revoque' : 'echec_revocation';
  } catch {
    return 'echec';
  }
}

async function viderDossier(admin: ReturnType<typeof createClient>, espace: string, dossier: string): Promise<void> {
  // parcours simple : les fichiers du dossier, puis ses sous dossiers
  for (let page = 0; page < 50; page++) {
    const { data, error } = await admin.storage.from(espace).list(dossier, { limit: 1000 });
    if (error || !data || data.length === 0) return;
    const fichiers = data.filter((o) => o.id).map((o) => `${dossier}/${o.name}`);
    const sousDossiers = data.filter((o) => !o.id).map((o) => `${dossier}/${o.name}`);
    for (const s of sousDossiers) await viderDossier(admin, espace, s);
    if (fichiers.length === 0) return;
    for (let i = 0; i < fichiers.length; i += 100) {
      await admin.storage.from(espace).remove(fichiers.slice(i, i + 100));
    }
    if (fichiers.length < 1000) return;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: ENTETES });
  if (req.method !== 'POST') return reponse({ erreur: 'methode' }, 405);

  const jeton = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!jeton) return reponse({ erreur: 'non_connecte' }, 401);

  const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', clesServeur()[0] ?? '', {
    auth: { persistSession: false },
  });
  const { data: u, error: eu } = await admin.auth.getUser(jeton);
  const uid = u?.user?.id;
  if (eu || !uid) return reponse({ erreur: 'non_connecte' }, 401);

  // 6 decembre 2026 : serveur commun INRO et YOROI. Si la personne a aussi un compte INRO (une ligne dans
  // public.profiles), on efface seulement YOROI : le compte, la connexion Apple et INRO restent intacts.
  const { data: inro } = await admin.from('profiles').select('id').eq('id', uid).maybeSingle();
  const garderCompte = !!inro;

  const corps = (await req.json().catch(() => ({}))) as { apple_code?: string };
  const apple = garderCompte
    ? 'garde_pour_inro'
    : typeof corps.apple_code === 'string' && corps.apple_code.length > 10
      ? await revoquerApple(corps.apple_code)
      : 'sans_code';

  for (const espace of ['sauvegardes', 'sauvegardes_photos', 'post_photos']) {
    try {
      await viderDossier(admin, espace, uid);
    } catch {
      // le declencheur sur auth.users met ce qui reste dans la file de purge
    }
  }

  if (garderCompte) {
    // efface toutes les donnees YOROI ; le reste (fil, amis, classements) part par cascade depuis yoroi_profils
    const utilisateur = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? clesServeur()[0] ?? '', {
      auth: { persistSession: false },
      global: { headers: { Authorization: `Bearer ${jeton}` } },
    });
    const { error: er } = await utilisateur.rpc('delete_my_account');
    if (er) return reponse({ erreur: 'suppression', apple }, 500);
    return reponse({ ok: true, apple, compte_inro_garde: true });
  }

  const { error: ed } = await admin.auth.admin.deleteUser(uid);
  if (ed) return reponse({ erreur: 'suppression', apple }, 500);
  return reponse({ ok: true, apple });
});
