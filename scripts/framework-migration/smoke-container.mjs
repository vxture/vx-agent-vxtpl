/** Validate an isolated, network-disabled local image; never mounts product data. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "../.."), image = process.argv[2], output = process.argv[3];
const registeredCustomer = process.argv[4] === "--registered-customer";
const operations = process.argv[4] === "--operations" || registeredCustomer;
if (process.argv[4] && !operations) throw Error("Unknown smoke option");
if (!image || !/^[a-z0-9][a-z0-9./:_-]+$/.test(image) || !output) throw Error("Supply a local image tag and output JSON path");
const call = args => {
  const result = spawnSync("docker", args, { encoding: "utf8", windowsHide: true, timeout: 60000, maxBuffer: 1024 * 1024 });
  if (result.status !== 0) throw Error("Docker verification failed: " + (result.stderr || result.error?.message || result.status));
  return result.stdout.trim();
};
const inspected = JSON.parse(call(["image", "inspect", image]))[0];
const id = call(["run", "--detach", "--network", "none", ...(registeredCustomer ? ["--env", "VXTPL_IDENTITY_RUNTIME=registered"] : []), image]);
assert.match(id, /^[a-f0-9]{64}$/);
try {
  const probe = `
    (async()=>{
      if(Number(process.versions.node.split('.')[0])!==24)throw Error('Incorrect Node major');
      const origin='http://127.0.0.1:'+process.env.PORT;
      let result;
      for(let attempt=0;attempt<30;attempt++){
        try{const response=await fetch(origin+'/api/health',{signal:AbortSignal.timeout(2000)});if(response.ok){result={status:response.status,body:await response.json()};break;}}catch{}
        await new Promise(resolve=>setTimeout(resolve,500));
      }
      if(!result)throw Error('Health unavailable');
      const response=await fetch(origin+'/',{redirect:'manual',signal:AbortSignal.timeout(5000)});
      const operations=[];
      if(${operations})for(const [path,method] of [['/api/operations/access','GET'],['/api/operations/resources','GET'],['/operations/auth/login','GET'],['/operations/auth/callback','GET'],['/operations/auth/logout','POST']]){
        const r=await fetch(origin+path,{method,redirect:'manual',headers:{cookie:'vx_rp_session=customer-owner'},signal:AbortSignal.timeout(5000)});
        const body=await r.json();
        if(r.status!==503||r.headers.get('cache-control')!=='no-store'||r.headers.has('set-cookie')||body.plane!=='workforce'||body.status!=='unavailable')throw Error('Operations route did not fail closed');
        operations.push({path,method,status:r.status,cacheControl:r.headers.get('cache-control'),body});
      }
      const customer=[];
      if(${registeredCustomer})for(const [path,method] of [['/auth/login','GET'],['/auth/callback','GET'],['/auth/session','GET'],['/auth/logout','POST'],['/auth/events','GET'],['/auth/backchannel-logout','POST'],['/api/access','GET'],['/api/entitlement','GET']]){
        const r=await fetch(origin+path,{method,redirect:'manual',headers:{cookie:'vx_rp_session=old-customer-owner'},signal:AbortSignal.timeout(5000)});
        const body=await r.json();if(r.status!==503||r.headers.get('cache-control')!=='no-store'||r.headers.has('set-cookie'))throw Error('Registered customer route did not fail closed: '+path);
        customer.push({path,method,status:r.status,body});
      }
      process.stdout.write(JSON.stringify({node:process.versions.node,uid:process.getuid(),health:result,entry:{status:response.status,location:response.headers.get('location')},operations,customer}));
    })().catch(error=>{process.stderr.write(error.message);process.exitCode=1;});
  `;
  const observed = JSON.parse(call(["exec", id, "node", "-e", probe]));
  assert.notEqual(observed.uid, 0, "Runner must not use root");
  const product = JSON.parse(await readFile(resolve(root, "portals/packages/shared/package.json"), "utf8")).name.split("/")[0].slice(1);
  assert.equal(observed.health.body.product, product);
  assert.ok([200, 302, 303, 307, 308].includes(observed.entry.status), "Public entry renders or redirects");
  const record = { passed: true, image: inspected.Id, os: inspected.Os, network: "none", mounts: [], publishedPorts: [], observed, productionAcceptance: false };
  const file = resolve(root, output);
  await mkdir(resolve(file, ".."), { recursive: true });
  await writeFile(file, JSON.stringify(record, null, 2) + "\n");
  process.stdout.write(JSON.stringify(record) + "\n");
} finally {
  call(["rm", "--force", id]);
}
