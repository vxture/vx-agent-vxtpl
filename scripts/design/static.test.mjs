import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sources, inspect } from './static.mjs';
const base=sources();
const session='portals/app/app/session-control.tsx';
function rejects(name, file, mutate, id){test(name,()=>{const f=new Map(base);const before=f.get(file);const after=mutate(before);assert.notEqual(after,before,'Mutation must change source');f.set(file,after);assert.ok(inspect(f).some(e=>e.id===id),`Mutation escaped ${id}`);});}
test('current source satisfies independent design contract',()=>assert.deepEqual(inspect(base),[]));
rejects('removing a standard resource row fails',session,s=>s.replace('"AI credits"','"Removed"'),'DS003');
rejects('hiding a resource when data is absent fails',session,s=>s.replace('<ShellPanelRow icon="sparkles"','{state.tier && <ShellPanelRow icon="sparkles"').replace('"Not connected")} />','"Not connected")} />}'),'DS004');
rejects('fake resource success fails',session,s=>s.replace('"Not connected"','"Connected"'),'DS005');
rejects('using full name in short-name trigger fails',session,s=>s.replace('state.user?.activeOrgShortName?.trim()', 'state.user?.activeOrgName?.trim()'),'DS006');
rejects('local typography on DS row fails',session,s=>s.replace('<ShellPanelRow icon="sparkles"','<ShellPanelRow className="text-xs" icon="sparkles"'),'DS008');
rejects('losing native locale metadata fails',session,s=>s.replace('locales={productLocales.map(option => option.locale)}','localeOptions={[...productLocales]}'),'DS009');
rejects('handwritten width control bypass fails',session,s=>s.replace('showContentWidth','showManualWidth'),'DS010');
rejects('omitting identity fallback fails',session,s=>s.replace('"Phone number pending"','""'),'DS012');
rejects('account link sent to console fails',session,s=>s.replace('new URL("/account", accountsUrl)','new URL("/", consoleUrl)'),'DS013');
rejects('missing switch-user action fails',session,s=>s.replace('key: "switch-user"','key: "removed"'),'DS014');
rejects('parallel navigation markup fails','portals/app/app/framework/management-navigation.tsx',s=>s.replace('<ShellSidebarNav ', '<nav '),'DS020');
rejects('custom gate fails','portals/app/app/access/administration-gate.tsx',s=>s.replace('<EntryCard ', '<section '),'DS022');
rejects('unreviewed DS upgrade fails','portals/app/package.json',s=>s.replace('"17.0.0"','"99.0.0"'),'DS030');
rejects('panel CSS override fails','portals/app/app/globals.css',s=>s+'\n.product-scope-panel { font-size: 10px; padding: 1px; }','DS040');
rejects('sidebar CSS override from any stylesheet fails','portals/app/app/globals.css',s=>s+'\n:is(.operations-sidebar) a { font-size: 10px; }','DS041');
rejects('title underline fails','portals/app/app/globals.css',s=>s+'\n.title-link:hover { text-decoration: underline; }','DS042');
rejects('disconnecting quality-gate fails','.github/workflows/ci.yml',s=>s.replace('needs: [static-checks, design-checks]','needs: [static-checks]'),'DS050');

rejects('inline DS row styling fails',session,s=>s.replace('<ShellPanelRow icon="sparkles"','<ShellPanelRow style={{fontSize:9}} icon="sparkles"'),'DS008');
rejects('unused native preferences do not count as integration',session,s=>s.replace('settings={<AccountPreferences />}','settings={<div />}'),'DS010');
test('a new page cannot bypass the shared navigation adapter',()=>{const f=new Map(base);f.set('portals/app/app/new-config/page.tsx','export default function Page(){return <ShellSidebarNav sections={[]} />}');assert.ok(inspect(f).some(e=>e.id==='DS023'));});

rejects('DS-named local imitations do not qualify',session,s=>s.replace('from "./ds"','from "./fake-ds"'),'DS000');

rejects('launcher icon cannot shrink to the ordinary icon slot','portals/app/app/framework/product-launcher.tsx',s=>s.replace('iconClassName="size-icon-lg"','iconClassName="size-icon-sm"'),'DS016');
rejects('launcher outer size cannot be overridden locally','portals/app/app/framework/product-launcher.css',s=>s+'\n.product-launcher-trigger { inline-size: var(--space-control-md); block-size:24px; }','DS017');

rejects('removed typography roles cannot return','portals/app/app/globals.css',s=>s+'\n.card {font-size:var(--body-md-font-size)}','DS060');
rejects('unlayered heading typography cannot return','portals/app/app/globals.css',s=>s+'\nh1,h2 {font-family:system-ui;font-weight:700}','DS061');
rejects('recovery gate cannot hard-code locale','portals/app/app/access/recovery-dialog.tsx',s=>s.replace('locale={locale}','locale="en-US"'),'DS062');
rejects('canvas cannot isolate dark theme from portals','portals/app/app/framework/canvas-workspace.tsx',s=>s.replace('canvas-workspace"','canvas-workspace dark"'),'DS063');
rejects('organization fallback contract cannot drift','docs/30-design/48-product-header.contract.json',s=>s.replace('neutral-organization-label','verified-active_org_name'),'DS064');

rejects('any unknown DS variable without fallback fails','portals/app/app/globals.css',s=>s+'\n.card {font-size:var(--unknown-ds-type)}','DS065');
test('explicit fallback for an optional variable is accepted',()=>{const f=new Map(base);const name='portals/app/app/globals.css';f.set(name,f.get(name)+'\n.optional {background:var(--optional-overlay, transparent)}');assert.deepEqual(inspect(f),[]);});

rejects('workspace distinction cannot disappear',session,s=>s.replace('data-scope-workspace','data-removed'),'DS066');

rejects('home title override cannot return','portals/app/app/framework/workspace-home.css',s=>s+'\n.workspace-section-title h2 {font-size:18px}','DS067');
rejects('recent-work state cannot regress to plain text','portals/app/app/(product)/home/page.tsx',s=>s.replace('<EmptyState','<div'),'DS068');

rejects('hero cannot shrink to a toolbar action','portals/app/app/(product)/home/page.tsx',s=>s.replace('size="xl"','size="default"'),'DS069');
rejects('hero control geometry cannot be overridden','portals/app/app/framework/workspace-home.css',s=>s+'\n.workspace-overview-hero .product-workspace-actions > a {block-size:24px}','DS070');

rejects('ordinary home action cannot become xl','portals/app/app/(product)/home/page.tsx',s=>s.replace('action={items?.length ? <Button size="default"','action={items?.length ? <Button size="xl"'),'DS071');
rejects('copy action cannot become xl','portals/app/app/framework/agent-message.tsx',s=>s.replace('size="sm"','size="xl"'),'DS071');
rejects('composer action cannot become xl','portals/app/app/framework/agent-composer.tsx',s=>s.replace('size="default"','size="xl"'),'DS071');
rejects('receipt close cannot masquerade as sm','portals/app/app/chat/chat-verification.tsx',s=>s.replace('size="icon-default"','size="sm"'),'DS071');

rejects('chat send cannot shrink to sm','portals/app/app/chat/page.tsx',s=>s.replace('type="submit" size="default"','type="submit" size="sm"'),'DS071');

rejects('legacy Button alias cannot return in header','portals/app/app/framework/product-chrome.tsx',s=>s.replace('size="icon-default"','size="icon-md"'),'DS072');
rejects('removed text utility cannot return','portals/app/app/framework/agent-message.tsx',s=>s.replace('text-body whitespace','text-body-md whitespace'),'DS073');

for(const [name,css] of [
 ['fluid font size','font-size:clamp(15px,1.1vw,18px)'],
 ['numeric font weight','font-weight:650'],
 ['numeric line height','line-height:1.65'],
 ['local tracking','letter-spacing:.12em'],
 ['local font stack','font-family:Arial,sans-serif'],
 ['local token alias','font-size:var(--vxtpl-fake-font)'],
 ['literal fallback','font-size:var(--body-font-size,17px)'],
 ['font shorthand','font:600 17px Arial']
])rejects(name+' cannot bypass DS','portals/app/app/framework/workspace-home.css',s=>s+'\n.typography-regression {'+css+'}','DS074');
rejects('inline font size cannot bypass DS','portals/app/app/framework/agent-message.tsx',s=>s.replace('className="text-body whitespace','style={{fontSize:17}} className="text-body whitespace'),'DS075');
rejects('arbitrary typography utility cannot bypass DS','portals/app/app/framework/agent-message.tsx',s=>s.replace('text-body whitespace','text-[17px] whitespace'),'DS075');
rejects('Canvas hardcoded font cannot return','portals/app/app/play/deck/game-view.tsx',s=>s.replace('ctx.font = hudFonts.current.score','ctx.font = "600 26px monospace"'),'DS076');
rejects('Canvas font cache cannot hide hardcoded stack','portals/app/app/play/deck/game-view.tsx',s=>s.replace('score: getComputedStyle(hudScoreRef.current).font','score: "600 26px monospace"'),'DS076');

rejects('card grid cannot shrink','portals/app/app/framework/content-cards.css',s=>s.replace('gap: var(--space-lg)','gap: var(--space-md)'),'DS077');
rejects('card padding cannot shrink','portals/app/app/framework/content-cards.css',s=>s.replace('padding: var(--space-lg)','padding: var(--space-md)'),'DS077');
rejects('card information gap cannot shrink','portals/app/app/framework/content-cards.css',s=>s.replace('gap: var(--space-md)','gap: var(--space-xs)'),'DS077');

rejects('recovery cannot invent a separate access policy','portals/app/app/chat/workspace-access.tsx',s=>s.replace('entryActionsFor(status','customActions(status'),'DS078');
rejects('gate artwork cannot disappear','portals/app/app/access/entry-card.tsx',s=>s.replace('vx-entry-motif','custom-art'),'DS078');
rejects('gate state-specific footnote cannot become generic','portals/app/app/access/entry-card.tsx',s=>s.replace('{copy[zh ? 1 : 3]}</p>','Generic identity message</p>'),'DS078');
