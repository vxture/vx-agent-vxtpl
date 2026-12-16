/** Runtime prerequisites for the Framework consumer. No credentials or platform traffic. */
export function runtimeProblems({ engine, versionFile, dockerfile, workflow, runtimeVersion }) {
  const problems = [];
  if (engine !== ">=24 <25") problems.push("package.json must require Node >=24 <25");
  if (versionFile.trim() !== "24") problems.push(".node-version must select Node 24");
  const images = [...dockerfile.matchAll(/^FROM\s+([^\s]+)(?:\s+AS\s+[^\s]+)?\s*$/gim)].map(match => match[1]);
  if (images[0] !== "node:24-alpine" || images.some(image => image.startsWith("node:") && image !== "node:24-alpine")) {
    problems.push("Docker build and runner must inherit the Node 24 base");
  }
  const versions = [...workflow.matchAll(/^\s*node-version:\s*["']?([^\s"']+)["']?\s*$/gm)].map(match => match[1]);
  if (versions.length !== 2 || versions.some(value => value !== "24")) problems.push("CI build and test must both select Node 24");
  if (Number(runtimeVersion.split(".")[0]) !== 24) problems.push("Run product commands with Node 24");
  return problems;
}
