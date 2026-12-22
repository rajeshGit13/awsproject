// Stores SONAR_TOKEN as a GitHub Actions repository secret.
// Usage: node scripts/set-sonar-secret.mjs <owner/repo> [--replace]
import { createRequire } from "node:module";
import { createInterface } from "node:readline";

const sodium = createRequire(import.meta.url)("libsodium-wrappers");
const apiUrl = process.env.GITHUB_API_URL ?? "https://api.github.com";
const [repo, ...flags] = process.argv.slice(2);

async function askHidden(variable) {
  if (process.env[variable]) return process.env[variable];
  if (!process.stdin.isTTY) throw new Error(`Set ${variable} or run in an interactive terminal.`);

  const input = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  process.stdout.write(`${variable} (hidden): `);
  input._writeToOutput = () => {};
  const answer = await new Promise((resolve) => input.question("", resolve));
  input.close();
  process.stdout.write("\n");
  if (!answer.trim()) throw new Error(`${variable} is empty.`);
  return answer.trim();
}

async function main() {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo ?? "")) {
    throw new Error("Usage: node scripts/set-sonar-secret.mjs <owner/repo> [--replace]");
  }

  const githubToken = await askHidden("GITHUB_TOKEN");
  const secrets = (method, name, body) =>
    fetch(`${apiUrl}/repos/${repo}/actions/secrets/${name}`, {
      method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${githubToken}`,
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body: body && JSON.stringify(body),
    });
  const expectOk = (response, action) => {
    if (!response.ok) throw new Error(`${action} failed: HTTP ${response.status}`);
    return response;
  };

  // Fetching the public key first proves access, so a later 404 means the secret is absent.
  const { key, key_id } = await expectOk(await secrets("GET", "public-key"), "Reading the public key").json();
  const existing = await secrets("GET", "SONAR_TOKEN");
  if (existing.status !== 404) {
    expectOk(existing, "Checking for an existing secret");
    if (!flags.includes("--replace")) {
      console.log("SONAR_TOKEN already exists and was not changed. Add --replace to overwrite it.");
      return;
    }
  }

  const sonarToken = await askHidden("SONAR_TOKEN");
  await sodium.ready;
  const sealed = sodium.crypto_box_seal(
    sodium.from_string(sonarToken),
    sodium.from_base64(key, sodium.base64_variants.ORIGINAL),
  );
  expectOk(
    await secrets("PUT", "SONAR_TOKEN", {
      encrypted_value: sodium.to_base64(sealed, sodium.base64_variants.ORIGINAL),
      key_id,
    }),
    "Saving the secret",
  );

  const saved = await expectOk(await secrets("GET", "SONAR_TOKEN"), "Verifying the secret").json();
  console.log(`${saved.name} saved in ${repo} (updated ${saved.updated_at}).`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
