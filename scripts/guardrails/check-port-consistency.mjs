#!/usr/bin/env node
// Verify the app listen port and repository defaults against each other.
// The port registry allocates ports. The deploy host can override the published port.

import { readFileSync } from "node:fs";

const STRICT = process.argv.includes("--strict");

/**
 * Each site: where the number lives, and how to pull it out.
 *
 * Adding a place that states the port means adding it here. That is the point -
 * a new file with a hardcoded port and no entry is exactly the drift this
 * catches, so the list is maintained by hand rather than guessed at.
 */
const SITES = [
  {
    file: "docker-compose.yml",
    what: "container-internal port (app listens here)",
    re: /^\s*PORT:\s*"(\d+)"/m,
  },
  {
    file: "docker-compose.yml",
    what: "published mapping, container side",
    re: /^\s*-\s*"\$\{APP_PUBLISH_PORT:-\d+\}:(\d+)"/m,
  },
  {
    file: "docker-compose.yml",
    what: "published mapping, repo default for the host side",
    re: /^\s*-\s*"\$\{APP_PUBLISH_PORT:-(\d+)\}:\d+"/m,
  },
  {
    file: "docker-compose.yml",
    what: "healthcheck target",
    re: /healthcheck[\s\S]*?127\.0\.0\.1:(\d+)\/api\/health/,
  },
  {
    file: "portals/app/Dockerfile",
    what: "image PORT default",
    re: /^ENV\s+.*\bPORT=(\d+)/m,
  },
  {
    file: "portals/app/Dockerfile",
    what: "image EXPOSE",
    re: /^EXPOSE\s+(\d+)/m,
  },
  {
    file: "deploy/deploy.sh",
    what: "verify target",
    re: /^APP_CONTAINER_PORT=(\d+)/m,
  },
  {
    file: "portals/app/package.json",
    what: "dev server",
    re: /"dev":\s*"next dev -p (\d+)"/,
  },
  {
    file: ".env.example",
    what: "operator template default",
    re: /^APP_PUBLISH_PORT=(\d+)/m,
  },
  {
    file: "configs/edge/vxtpl.vxture.com.conf",
    what: "edge upstream (source of record for the installed vhost)",
    re: /set \$upstream\s+"[^":]+:(\d+)"/,
  },
];

const found = [];
const missing = [];

for (const site of SITES) {
  let text;
  try {
    text = readFileSync(site.file, "utf8");
  } catch {
    missing.push({ ...site, why: "file not found" });
    continue;
  }
  const m = site.re.exec(text);
  if (!m) {
    missing.push({ ...site, why: "pattern did not match - the file changed shape" });
    continue;
  }
  found.push({ ...site, port: m[1] });
}

const ports = [...new Set(found.map((f) => f.port))];

if (missing.length === 0 && ports.length === 1) {
  console.log(`[port-consistency] OK - ${found.length} sites all state :${ports[0]}.`);
  process.exit(0);
}

if (missing.length > 0) {
  console.error(`[port-consistency] ${missing.length} site(s) could not be read:\n`);
  for (const m of missing) console.error(`  ${m.file}  (${m.what})\n      ${m.why}`);
  console.error(
    `\nA site that stopped matching is not a pass. Either the port moved somewhere this\n` +
      `check does not look, or the file was restructured - fix the pattern in\n` +
      `scripts/guardrails/check-port-consistency.mjs so it keeps watching.`,
  );
}

if (ports.length > 1) {
  console.error(`\n[port-consistency] the repo states ${ports.length} different ports:\n`);
  for (const f of found) console.error(`  :${f.port}  ${f.file}  (${f.what})`);
  console.error(
    `\nOne product, one number. The registry allocates it and is the only source that\n` +
      `may; this check only asks that the repo agree with itself. If you are moving the\n` +
      `port, move every site above - and remember the deploy host's own .env and the\n` +
      `installed edge vhost are NOT in this repo and must move in the same window.`,
  );
}

process.exit(STRICT ? 1 : 0);
