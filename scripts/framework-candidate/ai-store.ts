import type {AiStore,CasValue} from '@vxturestudio/ai-framework-server';
export interface ProductSql {query(sql:string,parameters:readonly unknown[]):Promise<{rows:ReadonlyArray<Record<string,unknown>>}>}
const select='SELECT version::text AS version, value FROM vxtpl_ai.scope_state WHERE scope_key = $1';
const insert='INSERT INTO vxtpl_ai.scope_state(scope_key,version,value) VALUES($1,1,$2) ON CONFLICT(scope_key) DO NOTHING RETURNING version::text AS version';
const update='UPDATE vxtpl_ai.scope_state SET version=version+1,value=$3 WHERE scope_key=$1 AND version=$2::bigint RETURNING version::text AS version';
/** Product adapter. DDL is applied by db-init, never by the application runtime. */
export function createProductAiStore(db:ProductSql):AiStore {
 const key=(value:string)=>{if(!/^ai:[a-f0-9]{64}$/.test(value))throw Error('Invalid AI storage key');return value;};
 return {
  async load(scopeKey):Promise<CasValue|null>{const rows=(await db.query(select,[key(scopeKey)])).rows;if(!rows.length)return null;const row=rows[0]!;const version=Number(row.version);if(rows.length!==1||!Number.isSafeInteger(version)||version<1||typeof row.value!=='string'||row.value.length>16777216)throw Error('Invalid AI storage record');return {version,value:row.value};},
  async compareExchange(scopeKey,expected,value){key(scopeKey);if(!Number.isSafeInteger(expected)||expected<0||typeof value!=='string'||value.length>16777216)throw Error('Invalid AI CAS');const rows=(await db.query(expected===0?insert:update,expected===0?[scopeKey,value]:[scopeKey,expected,value])).rows;if(rows.length>1)throw Error('Invalid CAS result');return rows.length===1;}
 };
}
