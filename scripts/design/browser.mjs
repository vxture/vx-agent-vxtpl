import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { contract } from './static.mjs';
const appRequire=createRequire(resolve('portals/app/package.json'));
const React=appRequire('react');
const {renderToStaticMarkup}=appRequire('react-dom/server');
const DS=await import(pathToFileURL(appRequire.resolve('@vxture/design-system').replace(/\.cjs$/, '.mjs')).href);
const cn={scope:'\u7ec4\u7ec7\u4e0e\u5de5\u4f5c\u7a7a\u95f4',account:'\u8d26\u53f7\u83dc\u5355',language:'\u8bed\u8a00',theme:'\u4e3b\u9898',density:'\u5bc6\u5ea6',font:'\u5b57\u53f7',width:'\u5185\u5bb9\u5bbd\u5ea6',default:'\u9ed8\u8ba4'};
const styleKeys=['fontFamily','fontSize','fontWeight','lineHeight','paddingTop','paddingBottom','paddingLeft','paddingRight','gap','borderRadius'];
async function styles(locator){return locator.evaluate((e,keys)=>Object.fromEntries(keys.map(k=>[k,getComputedStyle(e)[k]])),styleKeys);}
async function within(locator,viewport){const b=await locator.boundingBox();assert.ok(b && b.x>=-1 && b.y>=-1 && b.x+b.width<=viewport.width+1 && b.y+b.height<=viewport.height+1,`Panel outside viewport: ${JSON.stringify(b)}`);assert.ok(Math.abs(b.width-contract.panelWidth)<=1);return b;}
async function panelContent(page,kind,viewport){const d=page.locator('[role="dialog"][data-state="open"]').first();await d.waitFor();await page.waitForTimeout(200);await within(d,viewport);for(const text of kind==='scope'?contract.scopeText:contract.userText)await d.getByText(text,{exact:true}).waitFor({timeout:3000});if(kind==='scope')assert.equal(await d.getByText('\u5bf9\u63a5\u4e2d',{exact:true}).count(),2);else await d.getByText('CN',{exact:true}).waitFor({timeout:3000});return d;}
export async function launcherSize(page, expected) {
 const button=page.locator('header.product-framework-header [data-header-group="1"] button');
 const measure=async()=>({outer:await button.boundingBox(),icon:await button.locator('svg').boundingBox()});
 const assertSize=async(state)=>{const m=await measure();for(const key of ['width','height']){assert.equal(m.outer[key],expected.outerPx,`Launcher ${state} outer ${key}`);assert.equal(m.icon[key],expected.iconPx,`Launcher ${state} icon ${key}`);}return m;};
 await page.waitForTimeout(200);const idle=await assertSize('idle');await button.hover();await assertSize('hover');await button.focus();await assertSize('focus');await button.click();await page.waitForTimeout(200);await assertSize('open');await page.keyboard.press('Escape');await page.waitForTimeout(200);return idle;
}
async function mountReference(page){
 const h=React.createElement;
 const html=renderToStaticMarkup(h(DS.ShellPanelSurface,null,h(DS.ShellPanelRow,{icon:'sparkles',label:contract.scopeText[0],description:'workspace',value:'\u5bf9\u63a5\u4e2d'})));
 await page.evaluate(html=>{const host=document.createElement('div');host.id='ds-reference';host.style.cssText='position:fixed;left:-10000px;top:0;width:320px';host.innerHTML=html;document.body.append(host);},html);
}
export async function gateGeometry(card,viewport) {
 const m=await card.evaluate(e=>{const s=getComputedStyle(e),c=e.querySelector('.vx-entry-content'),cs=getComputedStyle(c);return {width:e.getBoundingClientRect().width,paddingX:parseFloat(s.paddingLeft),paddingY:parseFloat(s.paddingTop),contentMin:parseFloat(cs.minHeight),motif:getComputedStyle(e.querySelector('.vx-entry-motif')).position,actions:[...e.querySelectorAll('.vx-entry-action')].map(a=>({width:a.getBoundingClientRect().width,height:a.getBoundingClientRect().height})),contentWidth:c.getBoundingClientRect().width};});
 assert.ok(m.width<=Math.min(contract.gate.outerWidth,viewport.width-32),'Gate exceeds approved outer width');
 if(viewport.width>480)assert.equal(m.width,contract.gate.outerWidth,'Gate outer width');
 const mobile=viewport.width<=480;
 assert.equal(m.paddingX,mobile?contract.gate.mobilePaddingX:contract.gate.desktopPadding);
 assert.equal(m.paddingY,mobile?contract.gate.mobilePaddingY:contract.gate.desktopPadding);
 assert.equal(m.contentMin,mobile?contract.gate.mobileContentMin:contract.gate.desktopContentMin);
 assert.equal(m.motif,'absolute');for(const a of m.actions){assert.equal(a.width,m.contentWidth);assert.ok(a.height>=48);}
 return m;
}
export async function browserChecks(baseURL,out,record){
 const browser=await chromium.launch({channel:process.env.DESIGN_BROWSER_CHANNEL || undefined,headless:true});
 const evidence=[];
 await record(evidence,{version:browser.version(),channel:process.env.DESIGN_BROWSER_CHANNEL || 'playwright-chromium'});
 const scenario=async(name,work)=>{try{const result=await work();evidence.push({name,status:'passed',result});await record(evidence);}catch(e){evidence.push({name,status:'failed',error:e.stack});await record(evidence);throw e;}};
 try{
 for(const viewport of contract.viewports){
  const context=await browser.newContext({viewport,reducedMotion:'reduce',locale:'zh-CN'});
  const page=await context.newPage();let fixture={authenticated:false};const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/auth/session',r=>r.fulfill({json:fixture}));
  await page.route('**/api/entitlement',r=>r.fulfill({status:503,json:{error:'acceptance_no_platform'}}));
  const name=`${viewport.width}x${viewport.height}`;
  await scenario(`${name}: fallback header and organization structure`,async()=>{
   const response=await page.goto(`${baseURL}/home`);assert.equal(response.status(),200);
   const homeSpacing=await page.locator('.workspace-overview').evaluate(e=>{const hero=e.querySelector('.workspace-overview-hero');return {height:hero.getBoundingClientRect().height,gap:parseFloat(getComputedStyle(e.querySelector('.workspace-overview-copy')).gap),sectionGap:parseFloat(getComputedStyle(e.querySelector('.workspace-work-section')).marginBlockStart),overflow:document.documentElement.scrollWidth>innerWidth};});
   assert.ok(homeSpacing.height>=(viewport.width>640?360:320));assert.equal(homeSpacing.gap,viewport.width>640?48:32);assert.equal(homeSpacing.sectionGap,viewport.width>640?48:32);assert.equal(homeSpacing.overflow,false);
   const grouping=await page.locator('.workspace-overview-copy').evaluate(e=>{const group=e.querySelector('.workspace-overview-heading'),actions=e.querySelector('.product-workspace-actions'),s=getComputedStyle(actions);return {groups:e.children.length,title:group?.querySelector('h1')?.parentElement===group,description:group?.querySelector('.workspace-overview-description')?.parentElement===group,innerGap:parseFloat(getComputedStyle(group).gap),padding:[s.paddingTop,s.paddingRight,s.paddingBottom,s.paddingLeft],margin:[s.marginTop,s.marginRight,s.marginBottom,s.marginLeft]};});
   assert.equal(grouping.groups,3);assert.equal(grouping.title,true);assert.equal(grouping.description,true);assert.equal(grouping.innerGap,16);assert.deepEqual(grouping.padding,['0px','0px','0px','0px']);assert.deepEqual(grouping.margin,['0px','0px','0px','0px']);
   assert.equal(await page.locator('.workspace-overview-brand').evaluate(e=>parseFloat(getComputedStyle(e).fontSize)),20);
   assert.equal((await page.locator('.workspace-overview-brand svg').boundingBox()).width,20);
   const peerTitles=await page.locator('#workspace-summary-title,#workspace-recent-title,#workspace-watch-title').evaluateAll(es=>es.map(e=>{const h=e.closest('h2'),s=getComputedStyle(h);return {size:s.fontSize,weight:s.fontWeight,family:s.fontFamily,line:s.lineHeight};}));
   assert.equal(peerTitles.length,3);for(const t of peerTitles)assert.deepEqual(t,peerTitles[0]);assert.equal(peerTitles[0].size,'16px');
   await page.locator('[data-work-state="locked"]').waitFor();assert.equal(await page.locator('.workspace-work-state').count(),0);
   const header=page.locator('header.product-framework-header');
   for(let i=1;i<=9;i++)await header.locator(`[data-header-group="${i}"]`).waitFor({state:'attached'});
   assert.equal(await header.getByText('\u767b\u5f55',{exact:true}).count(),0);
   const launcher=await launcherSize(page,contract.launcher);
   const brandTypography=await header.locator('.vx-brand-name').evaluate(e=>{const s=getComputedStyle(e);return {size:s.fontSize,line:s.lineHeight,family:s.fontFamily,expected:getComputedStyle(document.documentElement).getPropertyValue('--vx-font-brand').trim()};});assert.equal(brandTypography.size,'18px');assert.equal(brandTypography.line,'28px');assert.equal(brandTypography.family.replace(/["']/g,''),brandTypography.expected.replace(/["']/g,''));
   const scope=header.locator('[data-header-group="4"] button');await scope.getByText('Ruyin',{exact:true}).waitFor();
   const identity=await scope.locator('[data-scope-name]').evaluate(e=>{const a=getComputedStyle(e),b=getComputedStyle(e.parentElement.querySelector('[data-scope-workspace]'));return {nameSize:parseFloat(a.fontSize),workspaceSize:parseFloat(b.fontSize),nameColor:a.color,workspaceColor:b.color};});
   assert.ok(identity.nameSize>identity.workspaceSize);assert.notEqual(identity.nameColor,identity.workspaceColor);await scope.locator('[data-scope-workspace]').getByText('\u00b7 Preview workspace',{exact:true}).waitFor();
   const before=await scope.boundingBox();await scope.hover();assert.equal((await scope.boundingBox()).width,before.width);await scope.click();assert.equal((await scope.boundingBox()).width,before.width);
   const d=await panelContent(page,'scope',viewport);await d.getByText('\u5982\u5f71\u667a\u80fd\u79d1\u6280\u6709\u9650\u516c\u53f8',{exact:true}).waitFor();
   const links=await d.getByRole('link').evaluateAll(es=>es.map(e=>({text:e.textContent,href:e.href})));
   assert.equal(new URL(links[0].href).origin,contract.appCenterOrigin);assert.ok(new URL(links[1].href).pathname.endsWith('/tenant'));assert.ok(new URL(links[2].href).pathname.endsWith('/workspaces'));
   await mountReference(page);
   const actual=d.getByText(contract.scopeText[0],{exact:true});const reference=page.locator('#ds-reference').getByText(contract.scopeText[0],{exact:true});
   const labelStyles=await styles(actual);assert.equal(labelStyles.fontSize,'14px');assert.equal(labelStyles.fontWeight,'500');assert.equal(labelStyles.lineHeight,'20px');assert.deepEqual(labelStyles,await styles(reference),'Resource label diverged from installed DS');
   assert.deepEqual(await styles(actual.locator('../..')),await styles(reference.locator('../..')),'Resource geometry diverged from installed DS');
   await page.screenshot({path:resolve(out,`${name}-scope.png`)});await page.keyboard.press('Escape');await page.locator('#ds-reference').evaluate(e=>e.remove());
   return {links,launcher,triggerWidth:before.width,dsRowStyles:labelStyles};
  });
  await scenario(`${name}: hero actions preserve DS sizes across density and text preferences`,async()=>{
   const saved=await page.locator('html').getAttribute('class');const results=[];
   const stable=await page.addStyleTag({content:'* {transition:none !important;}'});
   const actions=page.locator('.workspace-overview-hero .product-workspace-actions > a');
   const verify=async(font)=>{const measured=await actions.evaluateAll(es=>es.map(e=>({height:e.getBoundingClientRect().height,font:parseFloat(getComputedStyle(e).fontSize),line:parseFloat(getComputedStyle(e).lineHeight)})));assert.equal(measured.length,2);for(const m of measured){assert.equal(m.height,48,'Hero target must remain DS xl');assert.equal(m.font,{small:14,default:16,large:16}[font]);assert.ok(m.line<=m.height);}
    const typography=await page.locator('.workspace-overview-heading').evaluate(e=>{const h=getComputedStyle(e.querySelector('h1')),p=getComputedStyle(e.querySelector('p'));return {title:parseFloat(h.fontSize),description:parseFloat(p.fontSize),descriptionLine:parseFloat(p.lineHeight)};});
    assert.equal(typography.description,{small:14,default:16,large:16}[font],'Hero description must follow DS body-large');
    assert.equal(typography.title,(viewport.width>640?{small:36,default:48,large:60}:{small:24,default:30,large:36})[font],'Hero title must follow DS display role');
    assert.ok(typography.descriptionLine>=typography.description);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);return {buttons:measured,typography};};
   try{
    for(const density of ['compact','default','comfortable'])for(const font of ['small','default','large']){
     await page.evaluate(({density,font})=>{const h=document.documentElement;for(const c of [...h.classList])if(c.startsWith('density-')||c.startsWith('vx-font-'))h.classList.remove(c);h.classList.add(`density-${density}`,`vx-font-${font}`);},{density,font});
     results.push({density,font,measured:await verify(font)});
    }
    const broken=await page.addStyleTag({content:'.workspace-overview-hero .product-workspace-actions > a {block-size:24px !important;}'});await assert.rejects(()=>verify('large'),/Hero target/);await broken.evaluate(e=>e.remove());
   }finally{await page.locator('html').evaluate((e,saved)=>{if(saved===null)e.removeAttribute('class');else e.setAttribute('class',saved);},saved);await stable.evaluate(e=>e.remove());}
   await page.screenshot({path:resolve(out,`${name}-hero-controls.png`)});
   const cards=[];
   for(const [route,label] of [['/system/frameworks/cards?view=home','home'],['/system/frameworks/cards?view=work','work']]){
    await page.goto(baseURL+route);const card=page.locator('.workspace-work-card').first();await card.waitFor();
    const layout=await card.evaluate(e=>{const s=getComputedStyle(e),grid=getComputedStyle(e.parentElement),copy=getComputedStyle(e.querySelector('.workspace-work-card-copy'));return {gridGap:grid.gap,padding:s.paddingLeft,gap:s.gap,copyGap:copy.gap,title:getComputedStyle(e.querySelector('h3')).fontSize,description:getComputedStyle(e.querySelector('.workspace-work-card-copy p')).fontSize,overflow:document.documentElement.scrollWidth>innerWidth};});
    assert.deepEqual(layout,{gridGap:'24px',padding:'24px',gap:'16px',copyGap:'8px',title:'16px',description:'12px',overflow:false});
    assert.equal(await card.locator('.workspace-work-progress').evaluate(e=>getComputedStyle(e).paddingTop),'8px');assert.equal(await card.locator('.workspace-work-progress-percent').evaluate(e=>getComputedStyle(e).fontSize),'18px');assert.equal(await card.locator('.workspace-work-progress-label').evaluate(e=>e.getBoundingClientRect().height),32);
    const footer=card.locator('.collection-card-footer');assert.equal(await footer.locator('.collection-card-footer-meta > span').count(),3);assert.equal(await footer.getByRole('link',{name:/进入/}).evaluate(e=>e.getBoundingClientRect().height),32);const more=footer.getByRole('button',{name:/更多操作/});await more.click();await page.getByRole('menuitem',{name:'复制链接',exact:true}).waitFor();await page.keyboard.press('Escape');
    await card.locator('[data-work-actor=owner]').getByText('Stone',{exact:true}).waitFor();await card.locator('[data-work-actor=agent]').getByText('小影',{exact:true}).waitFor();assert.equal(await card.getByText('负责人',{exact:true}).count(),0);assert.equal(await card.getByText('智能体',{exact:true}).count(),0);
    const broken=await page.addStyleTag({content:'.workspace-work-grid{gap:8px!important}'});await assert.rejects(async()=>assert.equal(await card.evaluate(e=>getComputedStyle(e.parentElement).gap),'24px'));await broken.evaluate(e=>e.remove());
    await page.screenshot({path:resolve(out,`${name}-${label}-cards.png`),fullPage:true});cards.push({label,...layout});
   }
   await page.goto(baseURL+'/home');return {preferences:results,cards};
  });
  await scenario(`${name}: user structure, destinations and native preferences`,async()=>{
   await page.getByRole('button',{name:cn.account,exact:true}).click();const d=await panelContent(page,'user',viewport);
   const account=await d.getByRole('link',{name:'\u8d26\u53f7\u4e2d\u5fc3',exact:true}).getAttribute('href');assert.equal(new URL(account).origin,contract.accountOrigin);assert.equal(new URL(account).pathname,'/account');
   for(const [group,select,reset] of [[cn.theme,'\u6df1\u8272','\u7cfb\u7edf'],[cn.density,'\u7d27\u51d1',cn.default],[cn.font,'\u8f83\u5927',cn.default],[cn.width,'\u5bbd\u5c4f',cn.default]]){
    const g=d.getByRole('radiogroup',{name:group,exact:true});const r=g.getByRole('radio',{name:select,exact:true});await r.click();assert.equal(await r.getAttribute('aria-checked'),'true');
    if(group===cn.theme)assert.equal(await page.locator('html').evaluate(e=>e.classList.contains('dark')),true);
    if(group===cn.width)assert.equal(await page.locator('html').getAttribute('data-vxtpl-content-width'),'wide');
    await g.getByRole('radio',{name:reset,exact:true}).click();
   }
   const lang=d.getByRole('button',{name:cn.language,exact:true});await lang.click();await page.getByText('English',{exact:true}).click();await page.locator('[role="dialog"][data-state="open"]').first().getByText('US',{exact:true}).waitFor();
   await page.locator('[role="dialog"][data-state="open"]').first().getByRole('button',{name:'Language',exact:true}).click();await page.getByText('\u7b80\u4f53\u4e2d\u6587',{exact:true}).click();
   await page.locator('[role="dialog"][data-state="open"]').first().getByText('CN',{exact:true}).waitFor();
   await page.waitForTimeout(200);await page.screenshot({path:resolve(out,`${name}-user.png`)});await page.keyboard.press('Escape');await page.waitForFunction(label=>document.activeElement?.getAttribute('aria-label')===label,cn.account,{timeout:3000});assert.equal(await page.getByRole('button',{name:cn.account,exact:true}).evaluate(e=>document.activeElement===e),true);
   return {account};
  });
  await scenario(`${name}: actual identity and partial-data fallback`,async()=>{
   fixture={authenticated:true,user:{displayName:'Fixture Person',activeOrgShortName:'Fixture Short',activeOrgName:'Fixture Full Organization',activeOrgType:'organization',activeWorkspaceName:'Fixture Workspace',phoneNumber:'+8613800000000'}};
   await page.reload();const scope=page.locator('[data-header-group="4"] button');await scope.getByText('Fixture Short',{exact:true}).waitFor();await scope.click();const d=await panelContent(page,'scope',viewport);await d.getByText('Fixture Full Organization',{exact:true}).waitFor();await page.keyboard.press('Escape');
   fixture={authenticated:true,user:{activeOrgName:'Only Full Organization'}};await page.reload();await scope.getByText('\u7ec4\u7ec7',{exact:true}).waitFor();await scope.click();await panelContent(page,'scope',viewport);await page.keyboard.press('Escape');await page.getByRole('button',{name:cn.account,exact:true}).click();await panelContent(page,'user',viewport);await page.keyboard.press('Escape');
   assert.deepEqual(errors,[]);return {pageErrors:errors};
  });
  await scenario(`${name}: typography, canvas portal theme, recovery language and chat safety`,async()=>{
   await page.goto(`${baseURL}/system/frameworks/operations`);
   const headings=await page.locator('.operations-preview h1,.operations-preview h2,.operations-preview h3').evaluateAll(es=>es.map(e=>{const s=getComputedStyle(e),role=`heading-${e.tagName.slice(1)}`;const probe=document.createElement('span');probe.style.font=`var(--${role}-font-weight) var(--${role}-font-size) / var(--${role}-line-height) var(--${role}-font-family)`;e.append(probe);const ref=getComputedStyle(probe);const result={tag:e.tagName,size:s.fontSize,family:s.fontFamily,expectedSize:ref.fontSize,expectedFamily:ref.fontFamily};probe.remove();return result;}));
   for(const h of headings){assert.equal(h.size,h.expectedSize);assert.equal(h.family,h.expectedFamily);}assert.ok(new Set(headings.map(h=>h.size)).size>1,'Heading hierarchy collapsed');
   await page.goto(`${baseURL}/home`);await page.getByRole('button',{name:cn.account,exact:true}).click();await page.locator('[role="dialog"][data-state="open"]').first().getByRole('radio',{name:'\u6d45\u8272',exact:true}).click();await page.keyboard.press('Escape');
   await page.goto(`${baseURL}/system/frameworks/canvas`);
   await page.waitForFunction(()=>document.documentElement.classList.contains('dark'));
   assert.equal(await page.locator('html').evaluate(e=>e.classList.contains('dark')),true);
   await page.locator('[data-header-group="4"] button').click();await page.waitForTimeout(250);
   const panel=page.locator('[role="dialog"][data-state="open"]').first();const colors=await panel.evaluate(e=>({actual:getComputedStyle(e).backgroundColor,expected:getComputedStyle(document.documentElement).getPropertyValue('--popover')}));assert.notEqual(colors.actual,'rgb(255, 255, 255)');
   await page.screenshot({path:resolve(out,`${name}-canvas-theme.png`)});await page.keyboard.press('Escape');
   // Client navigation must release the canvas rendering scope.
   await page.locator('header a.vx-brand-lockup').click();await page.waitForURL('**/home');assert.equal(await page.locator('html').evaluate(e=>e.classList.contains('dark')),false);
   await page.route('**/api/chat',r=>r.fulfill({status:403,json:{code:'WORKSPACE_ACCESS_REQUIRED'}}));
   await page.goto(`${baseURL}/chat`);const recovery=page.locator('dialog.vx-entry-recovery');await recovery.waitFor();await recovery.getByText('\u5c1a\u672a\u5f00\u901a',{exact:true}).waitFor();await recovery.getByText('\u91cd\u65b0\u68c0\u67e5',{exact:true}).waitFor();assert.equal(await recovery.locator('.vx-entry-card').getAttribute('lang'),'zh-CN');await gateGeometry(recovery.locator('.vx-entry-card'),viewport);await page.screenshot({path:resolve(out,`${name}-recovery-zh.png`)});
   await page.goto(`${baseURL}/home`);await page.getByRole('button',{name:cn.account,exact:true}).click();await page.locator('[role="dialog"][data-state="open"]').first().getByRole('button',{name:cn.language,exact:true}).click();await page.getByText('English',{exact:true}).click();
   await page.goto(`${baseURL}/chat`);await page.locator('dialog.vx-entry-recovery').getByText('Subscription required',{exact:true}).waitFor();assert.equal(await page.locator('.vx-entry-recovery .vx-entry-card').getAttribute('lang'),'en-US');
   await page.goto(`${baseURL}/system/frameworks/gate`);await gateGeometry(page.locator('.vx-entry-card').first(),viewport);
   const wrongGate=await page.addStyleTag({content:'.vx-entry-card {inline-size:408px !important;}'});await assert.rejects(()=>gateGeometry(page.locator('.vx-entry-card').first(),viewport),/Gate/);await wrongGate.evaluate(e=>e.remove());
   await page.goto(`${baseURL}/chat`);
   await page.unroute('**/api/chat');await page.route('**/api/chat',r=>r.fulfill({json:{scopeKey:'acceptance-chat',tier:'pro',productAccess:true,models:[],skills:[],atlasSource:'mock'}}));await page.reload();await page.waitForTimeout(500);assert.equal(await page.locator('dialog.vx-entry-recovery[open]').count(),0);
   const clearance=await page.locator('main.product-framework-content').evaluate(e=>getComputedStyle(e).paddingBottom);assert.equal(clearance,'80px');await page.screenshot({path:resolve(out,`${name}-chat-safety.png`)});
   await page.goto(`${baseURL}/home`);await page.getByRole('button',{name:'Account menu',exact:true}).click();await page.locator('[role="dialog"][data-state="open"]').first().getByRole('button',{name:'Language',exact:true}).click();await page.getByText('\u7b80\u4f53\u4e2d\u6587',{exact:true}).click();await page.keyboard.press('Escape');
   return {headings,colors,clearance,recoveryLocales:['zh-CN','en-US']};
  });
  if(viewport.width>1000){
   await scenario('desktop: G5 geometry, title hover and focus',async()=>{
    const menu=page.locator('header .product-framework-nav');const measured=await menu.evaluate(e=>{const s=getComputedStyle(e);const a=getComputedStyle(e.querySelector('a'));return {fontSize:a.fontSize,fontWeight:a.fontWeight,gap:s.gap,paddingLeft:s.paddingLeft,paddingRight:s.paddingRight};});
    assert.deepEqual(measured,{fontSize:contract.menu.fontSize,fontWeight:contract.menu.fontWeight,gap:contract.menu.gap,paddingLeft:contract.menu.padding,paddingRight:contract.menu.padding});
    const brand=page.locator('header a.vx-brand-lockup');await brand.hover();assert.equal(await brand.evaluate(e=>getComputedStyle(e).textDecorationLine),'none');await brand.focus();assert.equal(await brand.evaluate(e=>document.activeElement===e),true);return measured;
   });
   await scenario('desktop: operations navigation collapse and employee gate',async()=>{
    await page.goto(`${baseURL}/system/frameworks/operations`);const sidebar=page.locator('.operations-sidebar');await sidebar.waitFor();const before=await sidebar.boundingBox();await sidebar.getByRole('button',{name:'\u6536\u8d77\u5bfc\u822a',exact:true}).click();const collapsed=await sidebar.boundingBox();assert.ok(collapsed.width<before.width);await sidebar.getByRole('button',{name:'\u5c55\u5f00\u5bfc\u822a',exact:true}).click();
    const h=React.createElement;
    const navHtml=renderToStaticMarkup(h(DS.ShellSidebarFrame,{mode:'expanded'},h(DS.ShellSidebarNav,{sections:[{title:'Reference',items:[{href:'/reference',label:'Reference item',icon:'home'}]}],collapsed:false,onToggleCollapsed:()=>{},isActive:()=>false,storageKeyPrefix:'acceptance-reference'})));
    await page.evaluate(html=>{const host=document.createElement('div');host.id='nav-reference';host.style.cssText='position:fixed;left:-10000px;top:0;height:600px;display:flex';host.innerHTML=html;document.body.append(host);},navHtml);
    await page.waitForTimeout(200);
    const reference=page.locator('#nav-reference').locator(':scope > *');
    assert.deepEqual(await styles(sidebar),await styles(reference),'Navigation frame differs from installed DS');
    const actualLink=sidebar.getByRole('link').first();const refLink=page.locator('#nav-reference').getByRole('link').first();
    assert.deepEqual(await styles(actualLink),await styles(refLink),'Navigation item typography/spacing differs from installed DS');
    await page.locator('#nav-reference').evaluate(e=>e.remove());
    await page.screenshot({path:resolve(out,'operations-navigation.png')});
    await page.getByLabel('Preview administration access state',{exact:true}).selectOption('anonymous');await page.getByRole('heading',{name:'\u5458\u5de5\u767b\u5f55',exact:true}).waitFor();assert.equal(await page.locator('header').getByText('\u767b\u5f55',{exact:true}).count(),0);await page.screenshot({path:resolve(out,'employee-gate.png')});return {expanded:before.width,collapsed:collapsed.width};
   });
   await scenario('browser negative controls: missing row, locale marker and typography must fail',async()=>{
    await page.goto(`${baseURL}/home`);await page.locator('[data-header-group="4"] button').click();await panelContent(page,'scope',viewport);await mountReference(page);
    const d=page.locator('[role="dialog"][data-state="open"]').first();const label=d.getByText(contract.scopeText[0],{exact:true});
    const injected=await page.addStyleTag({content:'[role="dialog"] .text-label {font-size:9px !important;}'});
    await assert.rejects(async()=>assert.deepEqual(await styles(label),await styles(page.locator('#ds-reference').getByText(contract.scopeText[0],{exact:true}))));await injected.evaluate(e=>e.remove());
    await label.locator('../..').evaluate(e=>e.remove());await assert.rejects(()=>panelContent(page,'scope',viewport));await page.keyboard.press('Escape');await page.locator('#ds-reference').evaluate(e=>e.remove());
    await page.getByRole('button',{name:cn.account,exact:true}).click();await panelContent(page,'user',viewport);await page.locator('[role="dialog"][data-state="open"]').first().getByText('CN',{exact:true}).evaluate(e=>e.remove());await assert.rejects(()=>panelContent(page,'user',viewport));await page.keyboard.press('Escape');await page.waitForTimeout(200);const smallLauncher=await page.addStyleTag({content:'.product-launcher-trigger {width:24px !important;height:24px !important;}'});await assert.rejects(()=>launcherSize(page,contract.launcher),/Launcher idle outer/);await smallLauncher.evaluate(e=>e.remove());return {caught:['typography override','missing resource','missing locale marker','launcher outer size regression']};
   });
  }
  await context.close();
 }
 return evidence;
 }finally{await browser.close();}
}
