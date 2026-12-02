// Second scan : textes affichés hors traduire(), contexte d'affichage, absents du dictionnaire
const path=require('path'),fs=require('fs');const ROOT=process.argv[2];
const ts=require(path.join(ROOT,'node_modules/typescript'));
const vivants=new Set(JSON.parse(fs.readFileSync(process.argv[3],'utf8')).map(f=>path.isAbsolute(f)?path.relative(ROOT,f):f));
const en=JSON.parse(fs.readFileSync(path.join(ROOT,'lib/i18n/dict/en.json'),'utf8'));
const norm=s=>s.replace(/\s+/g,' ').trim();
const keys=new Set(Object.keys(en).map(norm));
const TR=/^(traduire|traduirePluriel|traduireSens|t)$/;
const SKIPCALL=/^(console\.|logger\.|log\.|l\.log|.*\.log\?\.|.*\.(info|warn|error|debug)$|require$|StyleSheet\.create$|AsyncStorage\.|router\.|Sentry\.|addBreadcrumb$|captureException$|.*Async$|.*\.execute$|.*\.(getItem|setItem|removeItem|includes|startsWith|endsWith|indexOf|split|replace|match|test|has|get|set|add|delete)$|RegExp$|new RegExp$|Error$|.*Error$|super$|.*\.push$|navigate$|push$|replace$)/;
const UI=/^(over|title|sub|subtitle|label|texte|text|message|description|placeholder|accessibilityLabel|accessibilityHint|hint|caption|body|content|cta|ctaLabel|badge|tag|titre|sousTitre|detail|details|legende|aide|explication|note|notes|raison|resume|ligne|lignes|nom|name|unit|unite|header|headerTitle|tabBarLabel|buttonText|confirmText|cancelText|emptyText|tooltip|valeur|value|info|quand|pourquoi|conseil|consigne|phrase)$/;
const out=[];
function txtOf(n){ if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)) return n.text;
  if(ts.isTemplateExpression(n)) return n.head.text+n.templateSpans.map(s=>'{x}'+s.literal.text).join(''); return null}
function lettres(t){const w=t.replace(/\{x\}/g,' ').match(/[A-Za-zÀ-ÿœ]{2,}/g)||[];return w}
function callName(c){const e=c.expression;return e.getText().replace(/\s+/g,'')}
function walk(sf,n,file){
  const t=txtOf(n);
  if(t!==null){
    const w=lettres(t);
    if(w.length && !/^[\w.\-:\/@#]+$/.test(t.replace(/\{x\}/g,'')) && !/^(https?:|data:|file:)/.test(t)){
      // remonte jusqu'au contexte
      let p=n.parent,ctx='',ok=null,depth=0;
      while(p&&depth<8){
        if(ts.isCallExpression(p)){const nm=callName(p);if(TR.test(nm)){ok=false;break} if(SKIPCALL.test(nm)){ok=false;break} if(!ctx)ctx='call:'+nm.slice(0,30)}
        if(ts.isJsxExpression(p)&&p.parent&&(ts.isJsxElement(p.parent)||ts.isJsxFragment(p.parent))){ok=true;ctx=ctx||'jsxtext';break}
        if(ts.isJsxAttribute(p)){const an=p.name.getText();ok=UI.test(an)?true:false;ctx='attr:'+an;break}
        if(ts.isPropertyAssignment(p)){const pn=p.name.getText().replace(/['"]/g,'');if(UI.test(pn)){ok=true;ctx='prop:'+pn;break} ctx=ctx||'prop:'+pn}
        if(ts.isBinaryExpression(p)&&(p.operatorToken.kind===ts.SyntaxKind.EqualsEqualsEqualsToken||p.operatorToken.kind===ts.SyntaxKind.ExclamationEqualsEqualsToken)){ok=false;break}
        if(ts.isCaseClause(p)||ts.isImportDeclaration(p)||ts.isTypeNode(p)||ts.isElementAccessExpression(p)){ok=false;break}
        if(ts.isVariableDeclaration(p)||ts.isReturnStatement(p)){ctx=ctx||(ts.isReturnStatement(p)?'return':'var:'+p.name.getText().slice(0,25));break}
        p=p.parent;depth++}
      if(ok!==false && !keys.has(norm(t))){
        const accent=/[éèêëàâçùûôîïœ’]/i.test(t);
        if(ok||accent){
          const {line}=sf.getLineAndCharacterOfPosition(n.getStart());
          out.push({f:file,line:line+1,ctx,ui:!!ok,text:t.slice(0,160)})}}
    }
  }
  ts.forEachChild(n,c=>walk(sf,c,file))
}
for(const f of vivants){ if(!/^(app|components|lib|constants|context|hooks)\//.test(f)) continue; if(/\.(test|spec)\./.test(f)||/\/i18n\//.test(f)) continue;
  let s;try{s=fs.readFileSync(path.join(ROOT,f),'utf8')}catch{continue}
  const sf=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,f.endsWith('x')?ts.ScriptKind.TSX:ts.ScriptKind.TS);walk(sf,sf,f)}
fs.writeFileSync(process.argv[4],JSON.stringify(out,null,0));
console.log('trouves',out.length,'ui',out.filter(x=>x.ui).length);
