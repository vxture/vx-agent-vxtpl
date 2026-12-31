import { acceptsBrowserOrigin } from "../../../../auth/lib/request-origin";
import { launcherConfigurationStore, launcherPartition } from "../../../../operations/launcher-configuration.server";
import { hasLauncherRecommendation, launcherConfigurationPath, launcherRegistry, launcherTarget, recommendationKey } from "../../../../operations/launcher-settings";
import { productPlanes, productRegistrations } from "../../../../product-host/runtime";
import { launcherWorkflowContext } from "../../../../operations/launcher-workforce.server";

export const dynamic = "force-dynamic";

async function handle(request: Request) {
  const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });
  if (!hasLauncherRecommendation) return reply({ code: "not_found" }, 404);
  const read = productRegistrations.read("workforce");
  if (read.status !== "ready") return reply({ code: "unavailable" }, 503);
  const { registration } = read;
  if (!acceptsBrowserOrigin(request, registration.appOrigin)) return reply({ code: "denied" }, 403);
  const { ConfigurationError } = await import("@vxturestudio/app-framework/contracts");
  const trusted = new Request(new URL(launcherConfigurationPath, registration.appOrigin), {
    method: request.method, headers: request.headers,
  });
  const accessFor = async (write: boolean) => {
    const access = await productPlanes.workforceConfigurationAccess(trusted, write ? "configuration.manage" : "configuration.read", launcherTarget.scope);
    if (!access) throw new ConfigurationError("denied");
    const context = launcherWorkflowContext(registration, access.sessionId, access.subject);
    if (context.scopeKey !== request.headers.get("x-vxtpl-configuration-context")) throw new ConfigurationError("conflict");
    return { access, context };
  };

  try {
    const [{ createConfigurationHttpHandler, createConfigurationService }, store] = await Promise.all([
      import("@vxturestudio/app-framework-server/operations"), launcherConfigurationStore(),
    ]);
    const service = createConfigurationService(launcherRegistry, store, {
      async resolve(target, write) {
        if (target.level !== launcherTarget.level || target.scope !== launcherTarget.scope) throw new ConfigurationError("denied");
        const { access, context } = await accessFor(write);
        return {
          subject: access.subject, stamp: access.stamp, permitted: true,
          context: { ...context, partition: launcherPartition(registration), bindingRevision: String(registration.generation) },
        };
      },
    });
    if (request.method === "GET" && !new URL(request.url).search) {
      const view = await service.view(launcherTarget);
      const { context } = await accessFor(false);
      const canManage = await accessFor(true).then(() => true, error => {
        if (error instanceof ConfigurationError && error.code === "denied") return false;
        throw error;
      });
      return reply({
        context, level: launcherTarget.level, scope: launcherTarget.scope, label: "启动器推荐",
        registry: launcherRegistry, revision: view.revision, values: view.values, effective: view.effective, canManage,
        presentation: { [recommendationKey]: { label: "Emberstorm 推荐等级", group: "launcher", description: "0 关闭推荐，1 至 3 显示相同数量的火焰。" } },
      });
    }
    const handler = createConfigurationHttpHandler(service, { async authorize(_request, write) { await accessFor(write); } });
    return await handler(request);
  } catch (error) {
    if (error instanceof ConfigurationError && error.code === "denied") return reply({ code: "denied" }, 403);
    if (error instanceof ConfigurationError && error.code === "conflict") return reply({ code: "conflict" }, 409);
    return reply({ code: "unavailable" }, 503);
  }
}

export function GET(request: Request) { return handle(request); }
export function POST(request: Request) { return handle(request); }
