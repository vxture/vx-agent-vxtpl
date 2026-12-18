import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { acceptanceInputs, contract } from './static.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
try {
 const r=JSON.parse(readFileSync('output/design/report.json','utf8'));
 if(r.status!=='passed' || r.contractRevision!==contract.revision)throw new Error('No passing evidence for this contract');
 const inputs=acceptanceInputs();if(inputs.size!==Object.keys(r.sourceDigests).length)throw new Error('Source inventory changed');
 for(const [name,text] of inputs)if(hash(text)!==r.sourceDigests[name])throw new Error(`Stale evidence: ${name}`);
 if(r.browser.length!==contract.viewports.length*5+3||r.browser.some(x=>x.status!=='passed'))throw new Error('Browser evidence incomplete');
 const dir=resolve(r.artifactDirectory);const allowed=resolve('output/design');if(!dir.startsWith(allowed+'/')&&!dir.startsWith(allowed+'\\'))throw new Error('Invalid artifact directory');
 for(const name of contract.requiredArtifacts)if(hash(readFileSync(resolve(dir,name)))!==r.artifacts[name])throw new Error(`Missing or changed artifact: ${name}`);
 console.log(`Evidence matches current sources: ${r.sourceDigest}`);
}catch(e){console.error(e.message);process.exitCode=1;}
