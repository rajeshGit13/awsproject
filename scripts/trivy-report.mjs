// Turns a Trivy JSON report into a readable job log, run summary and error annotations.
// Usage: node scripts/trivy-report.mjs <report.json>
import { appendFileSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// Report text comes from an external database, so keep every value on one line.
const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

function howToFix(result, vulnerability) {
  const { VulnerabilityID: id, PkgName: name, PkgPath: path, FixedVersion: fixed } = vulnerability;
  const acceptRisk = `If it does not affect this app, add ${id} to .trivyignore with a comment explaining why.`;

  if (result.Class === "os-pkgs") {
    return fixed
      ? `In the runtime stage of Dockerfile, before "USER node", add: RUN apt-get update && apt-get install -y --only-upgrade ${name} && rm -rf /var/lib/apt/lists/*`
      : `This OS release has no fixed package. Check the details link for a newer release that has the fix, and change the base image in Dockerfile. ${acceptRisk}`;
  }
  if (path?.startsWith("usr/local/lib/node_modules/")) {
    return "This package belongs to a tool in the base image (such as npm), not to the app. Update the base image, or remove the tool in the runtime stage of Dockerfile.";
  }
  return fixed
    ? `Update ${name} to a fixed version (${fixed}) in package.json, using "overrides" if it is not a direct dependency. Then run npm install and commit package-lock.json.`
    : `No fixed release yet. Replace the package or wait for a release. ${acceptRisk}`;
}

export function findVulnerabilities(report) {
  return (report.Results ?? []).flatMap((result) =>
    (result.Vulnerabilities ?? []).map((vulnerability) => ({
      id: clean(vulnerability.VulnerabilityID),
      severity: clean(vulnerability.Severity),
      name: clean(vulnerability.PkgName),
      location: clean(vulnerability.PkgPath || result.Target),
      installed: clean(vulnerability.InstalledVersion),
      fixed:
        clean(vulnerability.FixedVersion) ||
        `none available (status: ${clean(vulnerability.Status) || "unknown"})`,
      title: clean(vulnerability.Title),
      url: clean(vulnerability.PrimaryURL),
      fix: clean(howToFix(result, vulnerability)),
    })),
  );
}

const heading = (findings) =>
  `Image scan failed: ${findings.length} critical ${findings.length === 1 ? "vulnerability" : "vulnerabilities"}. The image was not pushed.`;

export function formatLog(findings) {
  if (findings.length === 0) return "No critical vulnerabilities found.";

  const details = findings.map((finding, index) =>
    [
      `[${index + 1}/${findings.length}] ${finding.id} (${finding.severity})`,
      `  Package:    ${finding.name}`,
      `  Location:   ${finding.location}`,
      `  Installed:  ${finding.installed}`,
      `  Fixed in:   ${finding.fixed}`,
      `  Problem:    ${finding.title}`,
      `  How to fix: ${finding.fix}`,
      `  Details:    ${finding.url}`,
    ].join("\n"),
  );
  return [heading(findings), ...details].join("\n\n");
}

export function formatSummary(findings) {
  if (findings.length === 0) return "## Image scan passed\n\nNo critical vulnerabilities found.\n";

  const text = (value) => value.replaceAll("<", "&lt;").replaceAll("|", "\\|");
  const rows = findings.map(
    (f) => `| [${f.id}](${f.url}) | ${text(f.name)} | ${text(f.installed)} | ${text(f.fixed)} |`,
  );
  const details = findings.map((f) =>
    [
      `### ${f.id} in ${text(f.name)}`,
      `- **Problem:** ${text(f.title)}`,
      `- **Location:** ${text(f.location)}`,
      `- **How to fix:** ${text(f.fix)}`,
    ].join("\n"),
  );

  return [
    `## ${heading(findings)}`,
    ["| Vulnerability | Package | Installed | Fixed version |", "| --- | --- | --- | --- |", ...rows].join("\n"),
    ...details,
  ].join("\n\n") + "\n";
}

export function formatAnnotations(findings) {
  const data = (value) => value.replaceAll("%", "%25");
  const property = (value) => data(value).replaceAll(":", "%3A").replaceAll(",", "%2C");

  return findings.map(
    (f) =>
      `::error title=${property(`${f.id} in ${f.name}`)}::${data(`Installed ${f.installed}, fixed in ${f.fixed}. ${f.fix}`)}`,
  );
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const findings = findVulnerabilities(JSON.parse(readFileSync(process.argv[2], "utf8")));
  console.log([formatLog(findings), ...formatAnnotations(findings)].join("\n"));
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, formatSummary(findings));
  }
}
