import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
const walk = async (dir) =>
  (
    await Promise.all(
      (await fs.readdir(dir, { withFileTypes: true })).map((e) =>
        e.isDirectory()
          ? walk(path.join(dir, e.name))
          : [path.join(dir, e.name)],
      ),
    )
  ).flat();
const evidenceRoot=process.env.PLAN_B_EVIDENCE_DIR||'test-results/release';
const files = await walk("dist");
const html = await fs.readFile("dist/index.html", "utf8");
const linked = [...html.matchAll(/(?:src|href)="(\.[^"]+)"/g)].map((m) => m[1]);
const missing = [];
for (const link of linked) {
  try {
    await fs.access(path.join("dist", link));
  } catch {
    missing.push(link);
  }
}
const patterns = [
  ["private key", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/],
  ["API secret shape", /\bsk-[a-zA-Z0-9_-]{30,}\b/],
  ["local user path", /[A-Z]:[\\/]+Users[\\/]/i],
];
const localProfile = path.basename(os.homedir());
const findings = [];
for (const file of files) {
  const text = await fs.readFile(file, "utf8");
  for (const [kind, pattern] of patterns)
    if (pattern.test(text)) findings.push({ file, kind });
  if (localProfile.length > 2 && text.includes(localProfile))
    findings.push({ file, kind: "local profile name" });
}
const sourceFiles = [
  ...(await walk("src")),
  ...(await walk("scripts")),
  ...(await walk("public")),
  ...(await walk("docs")).filter((f) => /\.(?:md|txt|json)$/.test(f)),
  "README.md",
  "README_CN.md",
  "index.html",
  "vite.config.ts",
  "package.json",
  "package-lock.json",
];
const sourceFindings = [];
for (const file of sourceFiles) {
  const text = await fs.readFile(file, "utf8");
  for (const [kind, pattern] of patterns)
    if (pattern.test(text)) sourceFindings.push({ file, kind });
  if (localProfile.length > 2 && text.includes(localProfile))
    sourceFindings.push({ file, kind: "local profile name" });
}
const root = await fs.readdir(".");
const sensitiveRootFiles = root.filter(
  (f) =>
    (/^\.env(?:\.|$)/.test(f) && f !== ".env.example") ||
    /\.(?:pem|key)$/i.test(f),
);
const gitignore = await fs.readFile(".gitignore", "utf8");
const report = {
  buildFiles: files.map((f) => f.replaceAll("\\", "/")),
  relativeHtmlAssets: linked,
  missingHtmlAssets: missing,
  mapChunkPresent: files.some((f) => /RouteMap-.+\.js$/.test(f)),
  sourceMapsIncluded: files.some((f) => f.endsWith(".map")),
  publicArtifactSensitivePatternFindings: findings,
  sourceFilesChecked: sourceFiles.length,
  sourceSensitivePatternFindings: sourceFindings,
  sensitiveRootFiles,
  gitignoreChecks: Object.fromEntries(
    [
      "node_modules/",
      "dist/",
      ".env",
      ".env.*",
      ".codex/",
      ".aws/",
      "*.pem",
      "*.key",
    ].map((rule) => [rule, gitignore.split(/\r?\n/).includes(rule)]),
  ),
  deploymentPerformed: false,
  repositoryCreated: false,
  remotePushPerformed: false,
};
await fs.mkdir(evidenceRoot, { recursive: true });
await fs.writeFile(
  `${evidenceRoot}/deployment-check.json`,
  JSON.stringify(report, null, 2),
);
console.log(JSON.stringify(report, null, 2));
if (
  missing.length ||
  findings.length ||
  sourceFindings.length ||
  sensitiveRootFiles.length ||
  !report.mapChunkPresent ||
  Object.values(report.gitignoreChecks).some((v) => !v)
)
  process.exitCode = 1;
