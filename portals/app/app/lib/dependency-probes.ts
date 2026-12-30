const TIMEOUT_MS = 1000;

export async function probeDb(url?: string, query = "SELECT 1"): Promise<boolean | null> {
  if (!url) return null;
  const { Client } = await import("pg");
  const connection = new Client({ connectionString: url, connectionTimeoutMillis: TIMEOUT_MS, query_timeout: TIMEOUT_MS });
  try {
    await connection.connect();
    await connection.query(query);
    return true;
  } catch {
    return false;
  } finally {
    await connection.end().catch(() => {});
  }
}

export async function probeRedis(url?: string): Promise<boolean | null> {
  if (!url) return null;
  const { default: Redis } = await import("ioredis");
  const connection = new Redis(url, {
    lazyConnect: true, connectTimeout: TIMEOUT_MS, commandTimeout: TIMEOUT_MS,
    retryStrategy: () => null, maxRetriesPerRequest: 0,
  });
  try {
    await connection.connect();
    await connection.ping();
    return true;
  } catch {
    return false;
  } finally {
    connection.disconnect();
  }
}
