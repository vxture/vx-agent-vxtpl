import { Pool } from "pg";
import { effectiveConfiguration, type ConfigurationValues } from "@vxturestudio/app-framework/contracts";
import { BRAND } from "@vxtpl/shared/brand";
import type { ProductRegistration } from "../product-host/registration";
import { productRegistrations } from "../product-host/runtime";
import { defaultRecommendation, hasLauncherRecommendation, launcherRegistry, launcherTarget, recommendationKey, recommendationLevel } from "./launcher-settings";

let pool: Pool | undefined;

function database() {
  if (!process.env.DATABASE_URL) throw Error("Product configuration database unavailable");
  return pool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 4, connectionTimeoutMillis: 1000, query_timeout: 2000 });
}

export function launcherPartition(registration: ProductRegistration) {
  return `${BRAND.productCode}:${registration.environment}:${registration.deploymentId}`;
}

export async function launcherConfigurationStore() {
  const { createPostgresConfigurationStore } = await import("@vxturestudio/app-framework-server/operations");
  return createPostgresConfigurationStore(database(), "vxtpl_config", async target => [target]);
}

export async function readLauncherProfile(registration: ProductRegistration) {
  const result = await database().query<{ revision: string; values: ConfigurationValues }>(
    "SELECT revision, values FROM vxtpl_config.config_profile WHERE partition = $1 AND level = $2 AND scope = $3",
    [launcherPartition(registration), launcherTarget.level, launcherTarget.scope],
  );
  return result.rows[0];
}

export async function readLauncherRecommendation() {
  if (!hasLauncherRecommendation) return 0;
  const workforce = productRegistrations.read("workforce");
  if (workforce.status !== "ready" || !process.env.DATABASE_URL) return defaultRecommendation;
  try {
    const row = await readLauncherProfile(workforce.registration);
    const layers = row ? [{ ...launcherTarget, revision: Number(row.revision), values: row.values }] : [];
    return recommendationLevel(effectiveConfiguration(launcherRegistry, layers).values[recommendationKey]);
  } catch {
    return defaultRecommendation;
  }
}
