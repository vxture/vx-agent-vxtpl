import { readFileSync, readdirSync } from 'node:fs';
import { resolve, relative, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const require = createRequire(resolve(root, 'portals/app/package.json'));
const ts = require('typescript');
const postcss = require('postcss');
export const contract = JSON.parse(readFileSync(resolve(root, 'scripts/design/contract.json'), 'utf8'));
export function sources() {
  const files = new Map();
  function walk(dir) {
    for (const e of readdirSync(resolve(root, dir), {withFileTypes:true})) {
      const name = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(name);
      else if (/\.(tsx?|css)$/.test(name)) files.set(name, readFileSync(resolve(root, name), 'utf8'));
    }
  }
  walk('portals/app/app');
  for (const name of ['portals/app/package.json', '.github/workflows/ci.yml','docs/30-design/48-product-header.contract.json']) files.set(name, readFileSync(resolve(root,name),'utf8'));
  return files;
}
export function acceptanceInputs() {
 const files=sources();
 for(const name of ['package.json','scripts/design/contract.json','scripts/design/static.mjs','scripts/design/static.test.mjs','scripts/design/browser.mjs','scripts/design/check.mjs','scripts/design/evidence.mjs','pnpm-lock.yaml','portals/app/next.config.mjs'])files.set(name,readFileSync(resolve(root,name),'utf8'));
 return files;
}
function walk(node, fn) { fn(node); ts.forEachChild(node, child => walk(child, fn)); }
function jsx(node) { return ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node); }
function attr(node, name) { return node.attributes.properties.find(p => ts.isJsxAttribute(p) && p.name.text === name); }
function expression(node, name) { const a=attr(node,name); return a?.initializer && ts.isJsxExpression(a.initializer) ? a.initializer.expression : a?.initializer; }
function elements(node, tag) { const result=[]; walk(node,n=>{if(jsx(n) && n.tagName.getText()===tag) result.push(n);}); return result; }
function literal(node) { return node && ts.isStringLiteral(node) ? node.text : undefined; }
function importsFrom(tree,moduleName,names) {
 const imported=new Set();
 for(const n of tree.statements)if(ts.isImportDeclaration(n)&&literal(n.moduleSpecifier)===moduleName){const b=n.importClause?.namedBindings;if(b&&ts.isNamedImports(b))for(const e of b.elements)if(!e.propertyName||e.propertyName.text===e.name.text)imported.add(e.name.text);}
 return names.every(n=>imported.has(n));
}
function publishedTokenNames() {
 const names=new Set(),seen=new Set();
 function scan(file){if(seen.has(file)||!file.endsWith('.css'))return;seen.add(file);const css=readFileSync(file,'utf8');for(const m of css.matchAll(/(?:^|[{;\s])(--[\w-]+)\s*:/g))names.add(m[1]);for(const m of css.matchAll(/@import\s+["']([^"']+)["']/g)){try{scan(m[1].startsWith('.')?resolve(dirname(file),m[1]):createRequire(file).resolve(m[1]));}catch{}}}
 for(const entry of ['@vxture/design-system/styles/globals.css','@vxture/design-system/styles/brands/vxture.css'])scan(require.resolve(entry));
 return names;
}
function headerContractForScope(files){return JSON.parse(files.get('docs/30-design/48-product-header.contract.json')||'{}').tenant?.includeWorkspaceInTrigger===true;}
export function inspect(files) {
 const errors=[];
 const check=(ok,id,message)=>{if(!ok)errors.push({id,message});};
 const get=p=>files.get(`portals/app/app/${p}`) ?? '';
 const parse=p=>ts.createSourceFile(p,get(p),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 const fn=(tree,name)=>tree.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name);
 const tree=parse('session-control.tsx');
 check(importsFrom(tree,'./ds',['ShellPanelContent','ShellPanelHeader','ShellPanelRow','ShellPanelSection','ShellScopeButton','ShellUserMenu','ShellPreferencePanel']),'DS000','Panel components must resolve to the shared DS boundary');
 const scope=fn(tree,'SessionScope'); const user=fn(tree,'SessionControl'); const prefs=fn(tree,'AccountPreferences');
 check(!!scope&&!!user&&!!prefs,'DS001','Shared session functions must exist');
 if (scope && user && prefs) {
  for (const tag of ['ShellPanelContent','ShellPanelHeader','ShellPanelSection','ShellPanelRow','ShellScopeButton']) check(elements(scope,tag).length>0,'DS002',`Scope requires ${tag}`);
  const rows=elements(scope,'ShellPanelRow');
  for (const name of contract.scopeRows) {
   const row=rows.find(n=>{const e=expression(n,'label');return e && ts.isCallExpression(e)&&literal(e.arguments[1])===name;});
   check(!!row,'DS003',`Missing standard scope row: ${name}`);
   if (row) { let p=row.parent; let conditional=false; while(p && p!==scope){if(ts.isConditionalExpression(p)||ts.isBinaryExpression(p))conditional=true;p=p.parent;} check(!conditional,'DS004',`Scope row must survive missing data: ${name}`); }
   if (row && ['AI credits','Storage'].includes(name)) {
    check(!attr(row,'href')&&!attr(row,'onClick'),'DS005','Unconnected resources are read-only');
    const val=expression(row,'value'); check(val && ts.isCallExpression(val) && literal(val.arguments[1])==='Not connected','DS005','Unknown resource must say not connected');
   }
  }
  const button=elements(scope,'ShellScopeButton')[0]; const heading=elements(scope,'ShellPanelHeader')[0];
  check(button && expression(button,'label')?.getText().includes('activeOrgShortName'),'DS006','Trigger requires independent organization short name');
  check(headerContractForScope(files),'DS066','Owner contract requires workspace in G4');
  const labelContent=button&&expression(button,'label')?.getText();
  check(labelContent?.includes('data-scope-workspace')&&labelContent.includes('text-body-small')&&labelContent.includes('text-muted-foreground')&&labelContent.includes('data-scope-name')&&labelContent.includes('text-label'),'DS066','G4 requires differentiated organization and workspace labels');
  check(heading && expression(heading,'title')?.getText().includes('organization'),'DS006','Panel requires organization full name');
  check(heading && !!attr(heading,'titleAside') && !!attr(heading,'metaRows'),'DS007','Tenant type and workspace must remain in panel heading');
  for (const n of elements(scope,'ShellPanelHeader').concat(rows,elements(scope,'ShellPanelSection'))) check(!attr(n,'className')&&!attr(n,'style'),'DS008','Do not override DS panel content typography/layout');
  const pref=elements(prefs,'ShellPreferencePanel')[0];
  check(!!pref && !!attr(pref,'locales')&&!attr(pref,'localeOptions'),'DS009','Use native DS locale presentation metadata');
  for(const name of ['showContentWidth','contentWidth','onContentWidthChange','onDensityChange','onFontSizeChange','onThemeChange'])check(pref&&!!attr(pref,name),'DS010',`Native preference prop missing: ${name}`);
  check(!elements(prefs,'SegmentedControl').length&&!elements(prefs,'ShellPanelControlRow').length,'DS010','No handwritten preference rows');
  const menu=elements(user,'ShellUserMenu')[0];
  check(!!menu,'DS011','Use DS user menu');
  check(menu && expression(menu,'settings')?.getText()==='<AccountPreferences />','DS010','User menu must actually mount the standard preferences');
  const u=menu&&expression(menu,'user');
  check(u&&ts.isObjectLiteralExpression(u)&&['statusTag','uniqueLine','displayName'].every(name=>u.properties.some(p=>p.name?.getText()===name)),'DS011','User title requires name, contact fallback and explicit status');
  check(user.getText().includes('Phone number pending')&&user.getText().includes('Status unknown'),'DS012','Missing identity must retain explicit fallback');
  check(user.getText().includes('new URL("/account", accountsUrl)'),'DS013','Account link must target Accounts /account');
  const actions=menu&&expression(menu,'actions');
  check(actions&&ts.isArrayLiteralExpression(actions)&&['switch-user','logout'].every(key=>actions.elements.some(el=>ts.isObjectLiteralExpression(el)&&el.properties.some(p=>p.name?.getText()==='key'&&literal(p.initializer)===key))),'DS014','Both switch-user and logout actions required');
 }
 const headerContract=JSON.parse(files.get('docs/30-design/48-product-header.contract.json')||'{}');
 check(JSON.stringify(contract.launcher)===JSON.stringify(headerContract.launcher),'DS015','Launcher checks must match the existing owner-approved Header contract');
 const launcher=parse('framework/product-launcher.tsx');
 const launcherButton=elements(launcher,'ShellIconButton').find(n=>literal(expression(n,'icon'))==='app-grid');
 check(launcherButton&&literal(expression(launcherButton,'iconClassName'))==='size-icon-lg','DS016','Launcher requires the DS 24px icon slot');
 const nav=parse('framework/management-navigation.tsx');
 check(importsFrom(nav,'../ds',['ShellSidebarFrame','ShellSidebarNav']),'DS000','Navigation components must resolve to the shared DS boundary');
 for(const tag of ['ShellSidebarFrame','ShellSidebarNav'])check(elements(nav,tag).length===1,'DS020',`Management navigation requires one ${tag}`);
 for(const tag of ['aside','nav','a'])check(elements(nav,tag).length===0,'DS020',`No competing navigation markup: ${tag}`);
 for(const consumer of contract.navigationConsumers){const t=parse(consumer);check(elements(t,'ManagementNavigation').length>0&&!elements(t,'aside').length,'DS021',`Use shared navigation: ${consumer}`);for(const n of elements(t,'ManagementNavigation'))check(!attr(n,'domainName'),'DS021','No extra navigation domain title');}
 const gate=parse('access/administration-gate.tsx');
 check(elements(gate,'EntryCard').length===1 && ['Card','section','h1','button'].every(tag=>!elements(gate,tag).length),'DS022','Employee gate must adapt EntryCard');
 for(const [file,text] of files)if(file.endsWith('.tsx') && !file.endsWith('/framework/management-navigation.tsx')) {const ast=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);check(!elements(ast,'ShellSidebarNav').length&&!elements(ast,'ShellSidebarFrame').length,'DS023',`Competing navigation composition: ${file}`);}
 const ds=JSON.parse(files.get('portals/app/package.json')||'{}').dependencies?.['@vxture/design-system'];
 check(ds===contract.dsVersion,'DS030','DS upgrade requires explicit contract revalidation');
 const homeAst=parse('(product)/home/page.tsx');
 const hero=elements(homeAst,'header').find(n=>literal(expression(n,'className'))==='workspace-overview-hero');
 const homeControls=hero?elements(hero.parent,'Button'):[];
 check(homeControls.length>=2 && homeControls.every(n=>literal(expression(n,'size'))==='xl'),'DS069','Home hero actions require the DS xl scenario size');

 for(const file of ['agent-composer.tsx','agent-confirmation.tsx','agent-resources.tsx','agent-run-receipt.tsx','agent-message.tsx']){
  const expected=file==='agent-message.tsx'?'sm':'default';
  check(elements(parse('framework/'+file),'Button').every(n=>literal(expression(n,'size'))===expected),'DS071','Agent action size must follow owner-approved scenario: '+file);
 }
 check(elements(homeAst,'Button').filter(n=>!homeControls.includes(n)).every(n=>literal(expression(n,'size'))==='default'),'DS071','Home actions outside Hero use default');
 const chatButtons=elements(parse('chat/page.tsx'),'Button');
 check(chatButtons.filter(n=>literal(expression(n,'type'))==='submit').every(n=>literal(expression(n,'size'))==='default'),'DS071','Chat submit uses default');
 const receiptButtons=elements(parse('chat/chat-verification.tsx'),'Button');
 check(receiptButtons.filter(n=>literal(expression(n,'className'))==='chat-receipt-close').every(n=>literal(expression(n,'size'))==='icon-default'),'DS071','Receipt close uses icon-default');
 for(const [file,text] of files)if(file.endsWith('.tsx')){
  const ast=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  check(elements(ast,'Button').every(n=>!['md','icon-md'].includes(literal(expression(n,'size')))),'DS072',`Use canonical DS17 Button size: ${file}`);
  check(!/\btext-(?:body-(?:md|sm|lg)|title-(?:xl|lg|md|sm)|label-(?:md|sm))\b/.test(text),'DS073',`Removed typography utility: ${file}`);
 }
 const homeCss=files.get('portals/app/app/framework/workspace-home.css')||'';
 const cardCss=files.get('portals/app/app/framework/content-cards.css')||'';
 const cardRules=postcss.parse(cardCss).nodes.filter(n=>n.type==='rule');
 const gridRecipe=cardRules.find(n=>n.selector.includes('.workspace-work-grid'));
 const cardRecipe=cardRules.find(n=>n.selector.includes('.workspace-work-card,'));
 const cardValue=(r,prop)=>r?.nodes.find(d=>d.prop===prop)?.value;
 check(cardValue(gridRecipe,'gap')==='var(--space-lg)' && cardValue(cardRecipe,'padding')==='var(--space-lg)' && cardValue(cardRecipe,'gap')==='var(--space-md)','DS077','Collection cards require owner-approved DS 24px grid, 24px padding and 16px information spacing');
 postcss.parse(homeCss).walkRules(rule=>{if(/product-workspace-actions/.test(rule.selector) && /(?:>\s*a|button|data-slot)/.test(rule.selector))rule.walkDecls(d=>check(!/^(?:height|min-height|block-size|min-block-size|padding|font|line-height)/.test(d.prop),'DS070','Home actions must not override DS target, padding or typography'));});

 for(const [file,text] of files)if(file.endsWith('.css')){
  try { postcss.parse(text).walkRules(rule=>{
   const selector=rule.selector;
   const protectedPanel=/product-(?:scope-panel|account-preferences)|\[data-design-panel/.test(selector);
   const protectedNav=/\.(?:operations|management)-sidebar\b/.test(selector);
   rule.walkDecls(d=>{
    if(/product-launcher-trigger/.test(selector))check(!/^(?:width|height|inline-size|block-size|min-|max-|padding|transform|zoom)/.test(d.prop),'DS017','Launcher outer dimensions must come from DS ShellIconButton, not local CSS');
    if(protectedPanel) check(['width','inline-size','max-width','max-inline-size','max-height','overflow-y'].includes(d.prop),'DS040',`${file}: panel override ${selector}: ${d.prop}`);
    if(protectedNav) check(!/^(?:font|line-height|letter-spacing|padding|gap|background|border)/.test(d.prop),'DS041',`${file}: navigation override ${selector}: ${d.prop}`);
    if(/(?:title-link|brand|framework-nav)/.test(selector)&&/^text-decoration/.test(d.prop))check(!d.value.includes('underline'),'DS042',`${file}: title underline`);
   });
  }); } catch(e){check(false,'DS043',`${file}: invalid CSS: ${e.message}`);}
 }
 const tokenNames=publishedTokenNames();
 const dsTypographyTokens=new Set([...tokenNames].filter(n=>/font|text|leading|tracking|letter-spacing|line-height/.test(n)));
 for(const [file,text] of files)if(file.endsWith('.css'))postcss.parse(text).walkDecls(d=>{
  if(!/^(?:font(?:-family|-size|-weight|-style|-stretch)?|line-height|letter-spacing|word-spacing)$/.test(d.prop))return;
  if(['inherit','normal','italic','oblique'].includes(d.value))return;
  const refs=[...d.value.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)];
  const residue=d.value.replace(/var\(\s*--[\w-]+\s*\)/g,'').replace(/[\s/]/g,'');
  check(refs.length>0 && residue==='' && refs.every(m=>dsTypographyTokens.has(m[1])),'DS074',`${file}: typography must use published DS tokens: ${d.prop}: ${d.value}`);
 });
 for(const [file,text] of files)if(file.endsWith('.tsx')){
  const ast=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  walk(ast,n=>{
   if(ts.isJsxAttribute(n)&&n.name.getText(ast)==='style' && n.initializer)check(!/\b(?:fontSize|fontFamily|fontWeight|lineHeight|letterSpacing|font)\s*:/.test(n.initializer.getText(ast)),'DS075',`${file}: inline typography bypass`);
   if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n))check(!/(?:text|font|leading|tracking)-\[[^\]]*(?:\d|font|size|family|weight)/.test(n.text),'DS075',`${file}: arbitrary typography utility`);
   if(ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.EqualsToken&&ts.isPropertyAccessExpression(n.left)&&n.left.name.text==='font')check(/getComputedStyle\(/.test(n.right.getText(ast)) || (file.endsWith('/play/deck/game-view.tsx') && /^hudFonts\.current\.(score|label)$/.test(n.right.getText(ast)) && /score: getComputedStyle\(hudScoreRef.current\).font/.test(text) && /label: getComputedStyle\(hudLabelRef.current\).font/.test(text)),'DS076',`${file}: Canvas font must resolve computed DS typography`);
  });
 }
 for(const [file,text] of files)if(file.endsWith('.css'))for(const m of text.matchAll(/(?:^|[{;\s])(--[\w-]+)\s*:/g))tokenNames.add(m[1]);
 for(const [file,text] of files)if(file.endsWith('.css'))for(const m of text.matchAll(/var\(\s*(--[\w-]+)\s*\)/g))if(!/^--(?:radix-|tw-)/.test(m[1]))check(tokenNames.has(m[1]),'DS065',`${file}: unresolved CSS variable ${m[1]}`);
 const obsolete=/--(?:body-(?:md|sm)|label-(?:md|sm)|title-(?:xl|lg|md|sm))-(?:font-(?:family|size|weight)|line-height)\b/;
 for(const [file,text] of files)if(file.endsWith('.css')) {
  check(!obsolete.test(text),'DS060',`${file}: obsolete typography token reference`);
  postcss.parse(text).walkRules(rule=>{if(/(?:^|,)\s*h[1-6]\s*(?:,|$)/.test(rule.selector)){let layered=false;for(let n=rule.parent;n;n=n.parent)if(n.type==='atrule'&&n.name==='layer')layered=true;rule.walkDecls(d=>{if(/^(font|line-height|letter-spacing)/.test(d.prop))check(layered,'DS061',`${file}: unlayered heading typography overrides DS`);});}});
 }
 check(get('access/recovery-dialog.tsx').includes('useProductPreferences')&&!get('access/recovery-dialog.tsx').includes('locale="en-US"'),'DS062','Recovery gate must consume product locale');
 for(const file of ['access/product-gate.tsx','chat/workspace-access.tsx'])check(get(file).includes('entryActionsFor(') && get(file).includes('entryStatusFor('),'DS078',`${file}: gates must share status and action policy`);
 const entryCard=get('access/entry-card.tsx');
 check(entryCard.includes('vx-entry-motif') && entryCard.includes('vx-entry-identity') && entryCard.includes('{copy[zh ? 1 : 3]}</p>'),'DS078','Gate card must preserve standard artwork, verified identity and state-specific footnote');
 check(!get('access/product-gate.tsx').includes('<section className="vx-entry-card'),'DS078','Landing must reuse EntryCard rather than duplicate its structure');
 check(!get('framework/canvas-workspace.tsx').includes('canvas-workspace dark'),'DS063','Canvas must not trap theme in a local ancestor outside portal');
 check(headerContract.tenant?.fallback==='neutral-organization-label','DS064','Tenant fallback must match owner-approved neutral label');
 const home=parse('(product)/home/page.tsx');
 for(const n of elements(home,'SectionHeader'))check(literal(expression(n,'level'))===undefined && expression(n,'level')?.getText()==='2' && expression(n,'divider')?.getText()==='false','DS067','Home peer headings must use native level 2 without dividers');
 check(elements(home,'EmptyState').length===1&&!get('(product)/home/page.tsx').includes('className="workspace-work-state"'),'DS068','Recent work must use DS EmptyState for non-ready content');
 check(!/\.workspace-section-title\s+h2/.test(get('framework/workspace-home.css')),'DS067','No local peer heading typography override');
 const ci=files.get('.github/workflows/ci.yml')||'';
 check(/needs:\s*\[[^\]]*design-checks/.test(ci)&&ci.includes('pnpm check:design'),'DS050','quality-gate must depend on real design checks');
 return errors;
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 const errors=inspect(sources());
 if(errors.length){for(const e of errors)console.error(`${e.id}: ${e.message}`);process.exitCode=1;}
 else console.log(`Design structure passed (${contract.revision})`);
}
