// Contrôle des phrases qui arrivent à traduire() sans y être écrites : lecture TypeScript (AST).
// Utilisé par scripts/i18n/langues.py (extraction) et __tests__/unit/languesCompletes.test.ts (contrôle).
// Règle : une phrase française qui passe par une constante s'écrit aTraduire("..."), ou directement traduire("...").
// Mode d'emploi : scripts/i18n/LISEZMOI.md, rubrique « Phrases passées par des constantes ».
'use strict';
const path = require('path');
const fs = require('fs');

const RACINE = path.resolve(__dirname, '..', '..');
const ts = require(path.join(RACINE, 'node_modules', 'typescript'));

const DOSSIERS = ['app', 'components', 'lib', 'hooks', 'context', 'constants', 'data', 'utils'];
const STUDIO = ['app/creator-mode', 'app/studio/', 'components/yoroi/v2/studio/', 'app/marketing-kit'];
// fonctions qui rendent une phrase traduite : traduire et ses raccourcis (tr est le traducteur passé en paramètre)
const APPELS = new Set(['traduire', 'tr', 'tg', 'tOutsideReact', 'tA11y']);
const MARQUEUR = 'aTraduire';
const IGNORES = ['lib/i18n/'];
// noms trop généraux pour dire qu'une propriété est lue comme une phrase (id, type, x...)
const NOMS_TROP_LARGES = new Set(['id', 'type', 'kind', 'source', 'app', 'full', 'value', 'cle', 'key', 'category', 'group', 'video', 'joint', 'children', 'provider', 'sport', 'cat', 'mot', 'mots', 'what', 'ceinture', 'fr', 'french', 'ex', 'names', 'mode', 'color', 'icon', 'route', 'ph', 'th', 'pt', 'session_type', 'difficulty', 'univers', 'logoName', 'airQualityCategory']);

function fichiers() {
  const out = [];
  const marche = (d) => {
    let e;
    try { e = fs.readdirSync(path.join(RACINE, d), { withFileTypes: true }); } catch { return; }
    for (const x of e) {
      const p = `${d}/${x.name}`;
      if (x.isDirectory()) {
        if (!['node_modules', '__tests__', '__mocks__'].includes(x.name) && !/ \d$/.test(x.name)) marche(p);
      } else if (/\.tsx?$/.test(x.name) && !/ \d\.\w+$/.test(x.name) && !x.name.endsWith('.d.ts')
        && !STUDIO.some((s) => p.startsWith(s)) && !IGNORES.some((s) => p.startsWith(s))) out.push(p);
    }
  };
  DOSSIERS.forEach(marche);
  return out;
}

const nettoie = (s) => s.replace(/\s+/g, ' ').trim();

// ─── Détection du français (même idée que scripts/i18n/scan.js) ──────────────
const MOTS = new Set(`le la les un une des du de au aux et ou est sont pas plus avec pour par sur dans sans sous ton ta tes votre vos mon ma mes ce cette ces qui que quoi tu te toi vous nous il elle ils elles ne jour jours semaine semaines mois an ans année heure heures minute minutes seconde secondes séance séances entraînement entrainement poids taille sommeil eau repos ajouter supprimer modifier enregistrer annuler valider fermer retour suivant précédent terminer commencer démarrer aujourd hier demain matin soir nuit lundi mardi mercredi jeudi vendredi samedi dimanche restant total objectif objectifs niveau rang victoire défaite combat combats erreur succès attention impossible aucun aucune nouveau nouvelle toutes tous tout toute très bien bravo réglages paramètres profil accueil historique données oui non mesures mesure perte gain cible actuel depuis encore déjà fois série séries répétitions exercice exercices durée distance vitesse fréquence blessure douleur santé calories glucides protéines repas choisir chaque ici voir moins avant après pendant entre force muscle gras endurance charge lourd léger`.split(/\s+/));
const MOTS_EN = new Set('the and you your with for this that is are of to in on at from all not no yes day days week'.split(' '));
function estFrancais(t) {
  if (!/[A-Za-zÀ-ÿ]/.test(t)) return false;
  const s = t.trim();
  if (/^[\w.\-]+$/.test(s) && /[._]/.test(s)) return false;
  if (/^(https?:|\/|#|\.\.?\/|@)/.test(s)) return false;
  if (/^[a-z]+([A-Z][a-z0-9]*)+$/.test(s)) return false;
  const mots = s.toLowerCase().match(/[a-zà-ÿœ']+/g) || [];
  let fr = 0, en = 0;
  for (let w of mots) { w = w.replace(/^(l|d|j|n|s|t|qu|c)'/, ''); if (MOTS.has(w)) fr++; if (MOTS_EN.has(w)) en++; }
  if (/[éèêëàâçùûôîïœ]/i.test(s)) fr += 2;
  if (/\b(l|d|j|n|s|t|qu|c)['’][a-zà-ÿ]/i.test(s)) fr += 1;
  return fr > en && (fr >= 2 || mots.length >= 2);
}

const estTexte = (n) => ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n);
const nomAppel = (n) => (ts.isIdentifier(n.expression) ? n.expression.text : null);
const OPS_DEFAUT = [ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken];
const enveloppe = (n) => ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isNonNullExpression(n) || ts.isSatisfiesExpression?.(n);

// Textes littéraux d'une expression : branches d'un ternaire, ?? et ||, parenthèses
function litteraux(n, out = []) {
  if (estTexte(n)) out.push(n.text);
  else if (enveloppe(n)) litteraux(n.expression, out);
  else if (ts.isConditionalExpression(n)) { litteraux(n.whenTrue, out); litteraux(n.whenFalse, out); }
  else if (ts.isBinaryExpression(n) && OPS_DEFAUT.includes(n.operatorToken.kind)) { litteraux(n.left, out); litteraux(n.right, out); }
  return out;
}
function toutLitteral(n) {
  if (estTexte(n)) return true;
  if (enveloppe(n)) return toutLitteral(n.expression);
  if (ts.isConditionalExpression(n)) return toutLitteral(n.whenTrue) && toutLitteral(n.whenFalse);
  if (ts.isBinaryExpression(n) && OPS_DEFAUT.includes(n.operatorToken.kind)) return toutLitteral(n.left) && toutLitteral(n.right);
  if (ts.isIdentifier(n) && n.text === 'undefined') return true;
  return n.kind === ts.SyntaxKind.NullKeyword;
}
const estAppelTraduction = (x) => ts.isCallExpression(x) && ts.isIdentifier(x.expression) && (x.expression.text === MARQUEUR || APPELS.has(x.expression.text));

// Noms lus par traduire(...) : x.label donne label, TAB[i] donne TAB, f(...) donne ()f
function nomsDe(n, out = new Set()) {
  if (enveloppe(n)) nomsDe(n.expression, out);
  else if (ts.isPropertyAccessExpression(n)) out.add(n.name.text);
  else if (ts.isElementAccessExpression(n)) nomsDe(n.expression, out);
  else if (ts.isIdentifier(n)) out.add(n.text);
  else if (ts.isConditionalExpression(n)) { nomsDe(n.whenTrue, out); nomsDe(n.whenFalse, out); }
  else if (ts.isBinaryExpression(n)) { nomsDe(n.left, out); nomsDe(n.right, out); }
  else if (ts.isCallExpression(n)) {
    if (ts.isIdentifier(n.expression)) out.add('()' + n.expression.text);
    else if (ts.isPropertyAccessExpression(n.expression)) out.add('()' + n.expression.name.text);
  }
  return out;
}

/**
 * Lit tout le code.
 *  marquees : phrases écrites dans aTraduire("...") ou dans les branches de traduire(a ? "x" : "y") : { phrase: "fichier:ligne" }
 *  ouverts : appels traduire(x) dont l'argument n'est pas un texte
 *  suspects : phrases françaises écrites dans une constante lue par traduire(), sans marqueur : { phrase: "fichier:ligne" }
 */
function lire() {
  const marquees = {};
  const ouverts = [];
  const noms = new Set();
  const analyses = [];
  for (const f of fichiers()) {
    let src;
    try { src = fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch { continue; }
    if (!/[A-Za-zÀ-ÿ]/.test(src)) continue;
    const sf = ts.createSourceFile(f, src, ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const ligne = (n) => sf.getLineAndCharacterOfPosition(n.getStart()).line + 1;
    const note = (t, n) => { const k = nettoie(t); if (k && !(k in marquees)) marquees[k] = `${f}:${ligne(n)}`; };
    const visite = (n) => {
      if (ts.isCallExpression(n) && n.arguments[0]) {
        const nom = nomAppel(n);
        const a = n.arguments[0];
        if (nom === MARQUEUR) litteraux(a).forEach((t) => note(t, n));
        else if (nom && APPELS.has(nom)) {
          if (estTexte(a)) { if (nom !== 'traduire') note(a.text, n); } // tr("...") : raccourci de traduire
          else {
            litteraux(a).forEach((t) => note(t, n));
            if (!toutLitteral(a) && !estAppelTraduction(a)) {
              ouverts.push({ f, ligne: ligne(n), expr: a.getText().slice(0, 90), gabarit: ts.isTemplateExpression(a) });
              if (!ts.isTemplateExpression(a)) nomsDe(a).forEach((x) => { if (x.length > 2 && !NOMS_TROP_LARGES.has(x)) noms.add(x); });
            }
          }
        }
      }
      ts.forEachChild(n, visite);
    };
    visite(sf);
    analyses.push({ f, sf, ligne });
  }
  // Deuxième passe : textes français écrits dans une propriété ou une constante lue par traduire()
  const suspects = {};
  const occurrences = []; // chaque endroit où une phrase suspecte est écrite : { f, debut, fin, phrase }
  const retours = new Set([...noms].filter((x) => x.startsWith('()')).map((x) => x.slice(2)));
  const dansTraduction = (n) => {
    for (let p = n.parent; p; p = p.parent) {
      if (estAppelTraduction(p) || ts.isJsxAttribute(p) || ts.isTypeNode(p) || ts.isImportDeclaration(p)) return true;
    }
    return false;
  };
  const exclu = (n) => {
    const p = n.parent;
    if (!p) return false;
    if (ts.isBinaryExpression(p) && /^(===|!==|==|!=)$/.test(p.operatorToken.getText())) return true;
    if (ts.isCaseClause(p) || ts.isElementAccessExpression(p) || ts.isLiteralTypeNode(p) || ts.isNewExpression(p)) return true;
    if (ts.isCallExpression(p) && !estAppelTraduction(p) && /^(console|logger|Sentry|require|\w+\.(includes|startsWith|endsWith|indexOf|match|test|split|replace|getItem|setItem))/.test(p.expression.getText())) return true;
    return false;
  };
  for (const { f, sf, ligne } of analyses) {
    const ajoute = (n, texte) => {
      const k = nettoie(texte);
      if (!k || !estFrancais(k) || (k in marquees) || exclu(n) || dansTraduction(n)) return;
      if (!(k in suspects)) suspects[k] = `${f}:${ligne(n)}`;
      occurrences.push({ f, debut: n.getStart(), fin: n.getEnd(), phrase: k });
    };
    const textesDans = (n) => {
      const v = (x) => {
        if (estTexte(x)) { ajoute(x, x.text); return; }
        // une clé d'objet n'est jamais une phrase affichée : seule la valeur compte
        if (ts.isPropertyAssignment(x)) { v(x.initializer); return; }
        if (ts.isShorthandPropertyAssignment(x) || ts.isComputedPropertyName(x) || ts.isEnumMember(x)) return;
        if (estAppelTraduction(x) || ts.isTemplateExpression(x) || ts.isJsxElement(x) || ts.isJsxSelfClosingElement(x) || ts.isJsxFragment(x)) return;
        ts.forEachChild(x, v);
      };
      v(n);
    };
    const retoursDe = (corps) => {
      const r = (x) => {
        if (ts.isReturnStatement(x) && x.expression) textesDans(x.expression);
        if (!ts.isFunctionLike(x)) ts.forEachChild(x, r);
      };
      if (ts.isBlock(corps)) corps.statements.forEach(r); else textesDans(corps);
    };
    const visite = (n) => {
      if (ts.isPropertyAssignment(n) && (ts.isIdentifier(n.name) || ts.isStringLiteral(n.name)) && noms.has(n.name.text)) textesDans(n.initializer);
      if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer) {
        const fn = ts.isArrowFunction(n.initializer) || ts.isFunctionExpression(n.initializer);
        if (!fn && noms.has(n.name.text)) textesDans(n.initializer);
        if (fn && retours.has(n.name.text)) retoursDe(n.initializer.body);
      }
      if ((ts.isFunctionDeclaration(n) || ts.isMethodDeclaration(n)) && n.name && ts.isIdentifier(n.name) && retours.has(n.name.text) && n.body) retoursDe(n.body);
      ts.forEachChild(n, visite);
    };
    visite(sf);
  }
  return { marquees, ouverts, suspects, occurrences, noms: [...noms] };
}

module.exports = { lire, nettoie, estFrancais };

if (require.main === module) {
  const r = lire();
  if ((process.argv[2] || 'json') === 'json') process.stdout.write(JSON.stringify({ marquees: r.marquees, suspects: r.suspects }));
  else {
    console.log('marquees', Object.keys(r.marquees).length, 'appels ouverts', r.ouverts.length, 'suspects', Object.keys(r.suspects).length);
    fs.writeFileSync(process.argv[3] || '/tmp/constantes-rapport.json', JSON.stringify(r, null, 1));
  }
}
