import { isIP } from "node:net";
import Redis, { type RedisOptions } from "ioredis";

function connectionOptions(value: string | undefined): RedisOptions | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if ((url.protocol !== "redis:" && url.protocol !== "rediss:") || !url.hostname ||
        url.port === "0" || url.search || url.hash || !/^\/?(?:\d+)?$/.test(url.pathname)) return null;
    const db = Number(url.pathname.slice(1));
    const host = url.hostname.replace(/^\[|\]$/g, "");
    const username = decodeURIComponent(url.username);
    const password = decodeURIComponent(url.password);
    if (!Number.isSafeInteger(db) || (username && !password)) return null;
    return {
      host,
      port: url.port ? Number(url.port) : 6379,
      db,
      username,
      password,
      tls: url.protocol === "rediss:" ? { servername: isIP(host) ? undefined : host } : undefined,
    };
  } catch {
    return null;
  }
}

export function identityRedisStatus(value: string | undefined) {
  if (!value) return "unconfigured";
  return connectionOptions(value) ? "configured" : "invalid";
}

/** One product-owned connection for the registered planes, closed with their mounts. */
export async function openIdentityRedis(value: string | undefined) {
  const options = connectionOptions(value);
  if (!options) throw new Error("Identity Redis configuration is invalid");
  const unavailable = () => new Error("Identity Redis is unavailable");
  const { db, username, password, ...transport } = options;
  const client = new Redis({
    ...transport,
    lazyConnect: true,
    connectTimeout: 3500,
    commandTimeout: 3500,
    enableReadyCheck: false,
    disableClientInfo: true,
    enableOfflineQueue: false,
    autoResendUnfulfilledCommands: false,
  });

  const verify = async () => {
    // Verify credentials and database selection on each connection before forwarding scripts.
    if (password && await (username ? client.auth(username, password) : client.auth(password)) !== "OK") return false;
    if (db && await client.select(db) !== "OK") return false;
    return await client.eval("return 1", 0) === 1;
  };
  let verification = Promise.resolve(false);
  client.on("ready", () => { verification = verify().catch(() => false); });
  try {
    await client.connect();
    if (!await verification || client.status !== "ready") throw unavailable();
  } catch {
    client.disconnect();
    throw unavailable();
  }

  return Object.freeze({
    redis: Object.freeze({
      async eval(script: string, keys: readonly string[], args: readonly string[]): Promise<unknown> {
        const current = verification;
        if (!await current || current !== verification || client.status !== "ready") throw unavailable();
        try {
          return await client.eval(script, keys.length, ...keys, ...args);
        } catch {
          throw unavailable();
        }
      },
    }),
    dispose() {
      verification = Promise.resolve(false);
      client.disconnect();
    },
  });
}
