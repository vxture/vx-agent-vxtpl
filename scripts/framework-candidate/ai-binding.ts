import {createHash} from 'node:crypto';
import {sameScope,type RunSnapshot,type SubmitCommand} from '@vxturestudio/ai-framework/contracts';
import {createAiServer,createAiHttpHandler,type AiActor,type AiRuntimePorts,type Operation,type Execution} from '@vxturestudio/ai-framework-server';
import type {ProductApp} from './planes.js';
export interface VxtplAiBinding {
 readonly productCode:'vxtpl';readonly deploymentId:string;readonly plane:'customer'|'workforce';readonly configGeneration:number;
 readonly app:ProductApp;readonly origin:string;readonly namespace:string;
 readonly store:AiRuntimePorts['store'];readonly audit:AiRuntimePorts['audit'];
 /** Explicit business grant: the product selects feature/model/tool/resource authorization. */
 permits(request:Request,operation:Operation,run:RunSnapshot|null):Promise<boolean>;
 /** Required for requests carrying mode/skill options; absence denies those requests. */
 authorizeOptions?(request:Request,actor:AiActor,command:SubmitCommand):Promise<boolean>;
 /** Verify file ownership, metadata and availability using current product storage. */
 authorizeAttachments?(request:Request,actor:AiActor,command:SubmitCommand):Promise<boolean>;
 csrf(request:Request,actor:AiActor):Promise<boolean>;
 execute(context:Execution):Promise<void>;
}
/** Request-scoped bridge: server context and authority are resolved again for every runtime operation. */
export function createVxtplAiBinding(binding:VxtplAiBinding){
 if(binding.productCode!=='vxtpl'||!Number.isSafeInteger(binding.configGeneration)||binding.configGeneration<1||!binding.deploymentId||!binding.namespace)throw Error('Invalid Vxtpl AI binding');
 const makeScope=(subject:string,org:string|null,workspace:string|null)=>({productId:'vxtpl',deploymentId:binding.deploymentId,plane:binding.plane,key:createHash('sha256').update(JSON.stringify([binding.namespace,subject,org,workspace])).digest('hex'),generation:binding.configGeneration});
 async function authenticate(request:Request,operation:Operation='read',run:RunSnapshot|null=null):Promise<AiActor|null>{
  if(binding.plane==='customer'){
   const context=await binding.app.requireAccess(request,'data');if(!context)return null;
   const org=context.claims.active_org,workspace=context.claims.active_workspace;
   if(typeof org!=='string'||!org||typeof workspace!=='string'||!workspace)return null;
   if(!await binding.permits(request,operation,run))return null;
   return {principal:'p'+createHash('sha256').update(context.session.subject).digest('hex'),scope:makeScope(context.session.subject,org,workspace)};
  }
  const context=await binding.app.requirePermission(request,'ai.'+operation,run?.runId??null);if(!context||!await binding.permits(request,operation,run))return null;
  return {principal:'p'+createHash('sha256').update(context.session.subject).digest('hex'),scope:makeScope(context.session.subject,null,null)};
 }
 function runtime(request:Request){return createAiServer({productId:'vxtpl',deploymentId:binding.deploymentId,namespace:binding.namespace},{store:binding.store,audit:binding.audit,execute:binding.execute,authorizeAttachments:async(actor,command)=>{const latest=await authenticate(request);return !!latest&&latest.principal===actor.principal&&sameScope(latest.scope,actor.scope)&&await binding.authorizeAttachments?.(request,latest,command)===true;},authorizeOptions:async(actor,command)=>{const latest=await authenticate(request);return !!latest&&latest.principal===actor.principal&&sameScope(latest.scope,actor.scope)&&await binding.authorizeOptions?.(request,latest,command)===true;},authorize:async(actor,operation,run)=>{const latest=await authenticate(request,operation,run);return !!latest&&latest.principal===actor.principal&&sameScope(latest.scope,actor.scope);}});}
 return Object.freeze({authenticate,handle(request:Request,operation:Parameters<ReturnType<typeof createAiHttpHandler>>[1]){return createAiHttpHandler(runtime(request),{origin:binding.origin,authenticate:req=>authenticate(req),csrf:binding.csrf})(request,operation);},async executeNext(request:Request,signal?:AbortSignal){const actor=await authenticate(request,'execute');if(!actor)return false;return runtime(request).executeNext(actor,signal);}});
}
