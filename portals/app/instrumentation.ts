export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") {
    const { startProductIdentity } = await import("./app/product-host/startup");
    const { startProvisioningReconciliation } = await import("./app/provisioning/lib/reconcile");
    const { startUsageJob } = await import("./app/usage/lib/job");
    if (!await startProductIdentity()) console.warn("Registered product identity startup unavailable");
    startProvisioningReconciliation();
    startUsageJob();
  }
}
