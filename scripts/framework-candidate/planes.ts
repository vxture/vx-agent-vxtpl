import {createCustomerApp,createWorkforceApp,type CustomerAppConfig,type CustomerAppPorts,type WorkforceAppConfig,type WorkforceAppPorts} from '@vxturestudio/app-framework-server';
export type ProductApp=ReturnType<typeof createCustomerApp>;
export interface ProductPlaneBindings {
 readonly customer:{readonly config:CustomerAppConfig;readonly ports:CustomerAppPorts};
 readonly workforce?:{readonly config:WorkforceAppConfig;readonly ports:WorkforceAppPorts};
}
/** Product explicitly supplies each independent registration and secret accessor. No fallback credentials. */
export function createProductPlanes(bindings:ProductPlaneBindings){
 const c=bindings.customer,w=bindings.workforce;
 if(c.config.productCode!=='vxtpl'||c.config.plane!=='customer')throw Error('Vxtpl customer binding required');
 if(w&&(w.config.productCode!=='vxtpl'||w.config.plane!=='workforce'||w.config.clientId===c.config.clientId||w.config.deploymentId!==c.config.deploymentId||w.config.environment!==c.config.environment||w.config.appOrigin!==c.config.appOrigin||w.ports.authorization===c.ports.authorization||w.config.cookieName&&w.config.cookieName===c.config.cookieName))throw Error('Independent workforce registration required');
 const customer=createCustomerApp(c.config,c.ports),workforce=w?createWorkforceApp(w.config,w.ports):null;
 return Object.freeze({customer,workforce,async handle(request:Request){const pathname=new URL(request.url).pathname;const staff=pathname==='/operations'||pathname.startsWith('/operations/')||pathname.startsWith('/api/operations/');if(staff&&!workforce)return Response.json({error:'workforce-unconfigured'},{status:503,headers:{'cache-control':'no-store'}});return (staff?workforce!:customer).handleMounted(request);},dispose(){customer.dispose();workforce?.dispose();}});
}
