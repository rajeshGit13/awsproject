import { describe, expect, it } from "vitest";
import {
  findVulnerabilities,
  formatAnnotations,
  formatLog,
  formatSummary,
} from "../scripts/trivy-report.mjs";

const report = (resultClass: string, vulnerability: object) => ({
  Results: [
    {
      Target: "image (debian 12.15)",
      Class: resultClass,
      Vulnerabilities: [
        {
          VulnerabilityID: "CVE-2000-0001",
          Severity: "CRITICAL",
          PkgName: "example",
          InstalledVersion: "1.0.0",
          ...vulnerability,
        },
      ],
    },
  ],
});

describe("Trivy report", () => {
  it("says when an OS package has no fix", () => {
    const log = formatLog(findVulnerabilities(report("os-pkgs", { Status: "will_not_fix" })));

    expect(log).toContain("Fixed in:   none available (status: will_not_fix)");
    expect(log).toContain("change the base image");
    expect(log).toContain("add CVE-2000-0001 to .trivyignore");
  });

  it("gives advice that matches where the fixable package comes from", () => {
    const fix = (resultClass: string, extra: object = {}) =>
      findVulnerabilities(report(resultClass, { FixedVersion: "1.0.1", ...extra }))[0].fix;

    expect(fix("os-pkgs")).toContain("--only-upgrade example");
    expect(fix("lang-pkgs", { PkgPath: "app/node_modules/example/package.json" })).toContain(
      "Update example to a fixed version (1.0.1) in package.json",
    );
    expect(fix("lang-pkgs", { PkgPath: "usr/local/lib/node_modules/npm/package.json" })).toContain(
      "not to the app",
    );
  });

  it("keeps report text from breaking the summary table or injecting workflow commands", () => {
    const findings = findVulnerabilities(
      report("os-pkgs", { Title: "bad | title\n::warning::injected", FixedVersion: "100%" }),
    );

    expect(formatLog(findings)).not.toMatch(/^::/m);
    expect(formatSummary(findings)).toContain("bad \\| title");
    expect(formatAnnotations(findings)[0]).toContain("fixed in 100%25.");
  });

  it("reports a clean image", () => {
    expect(formatLog(findVulnerabilities({ Results: [{ Target: "image" }] }))).toBe(
      "No critical vulnerabilities found.",
    );
  });
});
