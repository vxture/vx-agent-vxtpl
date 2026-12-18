import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { acceptanceInputs, contract } from './static.mjs';
const root=resolve('.'); const out=resolve('output/design');
const report={status:'running',startedAt:new Date().toISOString(),contractRevision:contract.revision,dsVersion:contract.dsVersion,checks:[],limitations:['Fixture-backed UI acceptance; no real SSO, quota backend or pixel parity proof.']};
const hash=s=>createHash('sha256').update(s).digest('hex');
await mkdir(out,{recursive:true});
async function save(){await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n');}
await save();
let server;
let originalNextEnv;
try{originalNextEnv=await readFile('portals/app/next-env.d.ts','utf8');}catch{}
function assertBrowserComplete(){if(report.browser?.length!==contract.viewports.length*5+3 || report.browser.some(e=>e.status!=='passed'))throw new Error('Browser acceptance incomplete');}
function run(args){return new Promise((yes,no)=>{const p=spawn(process.execPath,args,{cwd:root,stdio:['ignore','pipe','pipe']});let logs='';p.stdout.on('data',d=>{logs+=d;process.stdout.write(d);});p.stderr.on('data',d=>{logs+=d;process.stderr.write(d);});p.on('error',no);p.on('exit',code=>{report.checks.push({command:args,status:code===0?'passed':'failed',output:logs});code===0?yes():no(new Error(`Check exited ${code}: ${args.join(' ')}`));});});}
async function port(){const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const n=s.address().port;await new Promise(r=>s.close(r));return n;}
try{
 const digestFiles=acceptanceInputs();
 const runDir=resolve(out,`run-${Date.now()}`);await mkdir(runDir,{recursive:true});report.artifactDirectory=relative(root,runDir).replaceAll('\\','/');
 report.sourceDigests=Object.fromEntries([...digestFiles].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,hash(v)]));
 report.sourceDigest=hash(JSON.stringify(report.sourceDigests));await save();
 await run(['scripts/design/static.mjs']);await run(['--test','scripts/design/static.test.mjs']);
 // Retain the existing broad DS/token/navigation/gate regressions.
 const appRequire=createRequire(resolve('portals/app/package.json'));
 await run(['--import',pathToFileURL(appRequire.resolve('tsx')).href,'--test','portals/app/app/design-reuse.test.ts','portals/app/app/design-system.test.ts']);
 let baseURL;
 const flag=process.argv.indexOf('--base-url');
 if(flag>=0){baseURL=process.argv[flag+1];const u=new URL(baseURL);if(u.protocol!=='http:'||!['localhost','127.0.0.1'].includes(u.hostname)||u.username||u.password)throw new Error('Only a local HTTP acceptance server is allowed');report.serverMode='existing local server';}
 else{
  await writeFile('portals/app/.design-check.tsconfig.json',JSON.stringify({extends:'./tsconfig.json',include:['next-env.d.ts','**/*.ts','**/*.tsx','.next-design-check/types/**/*.ts'],exclude:['node_modules']},null,2)+'\n');
  const n=await port();baseURL=`http://127.0.0.1:${n}`;report.serverMode='isolated owned server';
  server=spawn(process.execPath,[appRequire.resolve('next/dist/bin/next'),'dev','--hostname','127.0.0.1','--port',String(n)],{cwd:resolve('portals/app'),env:{...process.env,NODE_ENV:'development',DEPLOY_STAGE:'dev',OIDC_RP_ENABLED:'off',VXTPL_DESIGN_CHECK:'1',NEXT_PUBLIC_CONSOLE_URL:'https://console.vxture.com',NEXT_PUBLIC_ACCOUNTS_URL:contract.accountOrigin,NEXT_PUBLIC_APP_CENTER_URL:contract.appCenterOrigin},stdio:['ignore','pipe','pipe']});
  // The acceptance log records server diagnostics; never inject credentials.
  let logs='';server.stdout.on('data',d=>{logs+=d;});server.stderr.on('data',d=>{logs+=d;});server.on('error',e=>{logs+=e.stack;});
  server.on('exit',()=>writeFile(resolve(out,'server.log'),logs).catch(()=>{}));
  let ready=false;const deadline=Date.now()+120000;
  while(Date.now()<deadline){if(server.exitCode!==null)throw new Error(`Acceptance server exited ${server.exitCode}`);try{const r=await fetch(`${baseURL}/home`,{signal:AbortSignal.timeout(5000)});if(r.ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,500));}
  await writeFile(resolve(out,'server.log'),logs);if(!ready)throw new Error('Acceptance server did not become ready');
 }
 report.baseURL=baseURL;
 const {browserChecks}=await import('./browser.mjs');
 await browserChecks(baseURL,runDir,async (evidence,environment)=>{report.browser=evidence;if(environment)report.browserEnvironment=environment;await save();});
 // Detect an edit made during verification rather than certifying mixed source.
 assertBrowserComplete();
 report.artifacts={};for(const name of contract.requiredArtifacts)report.artifacts[name]=hash(await readFile(resolve(runDir,name)));
 const now=acceptanceInputs();if(now.size!==digestFiles.size)throw new Error('Acceptance input inventory changed');for(const [name,text] of digestFiles){const current=now.get(name);if(hash(current)!==hash(text))throw new Error(`Source changed during acceptance: ${name}`);}
 report.status='passed';report.finishedAt=new Date().toISOString();await save();
 console.log(`Design acceptance passed. Evidence: ${relative(root,out)}/report.json`);
}catch(e){report.status='failed';report.error=e.stack;report.finishedAt=new Date().toISOString();await save();console.error(e.stack);process.exitCode=1;}
finally{if(server){if(process.platform==='win32'){await new Promise(r=>{const p=spawn('taskkill',['/PID',String(server.pid),'/T','/F'],{stdio:'ignore'});p.on('exit',r);p.on('error',r);});}else server.kill('SIGTERM');
 if(originalNextEnv){const current=await readFile('portals/app/next-env.d.ts','utf8');if(current.includes('.next-design-check/types/routes.d.ts'))await writeFile('portals/app/next-env.d.ts',originalNextEnv);}
 }}
