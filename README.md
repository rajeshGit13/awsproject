# Daymark Todo

A small full-stack todo app built with Next.js, React, TypeScript, and Node.js route handlers.

## Architecture

```mermaid
flowchart LR
  subgraph Client["Browser · app/page.tsx"]
    User[User actions]
    UI[Todo dashboard]
    State[React state<br/>tasks · filter · loading · errors]
    User --> UI --> State
  end

  subgraph Server["Next.js App Router · Node.js runtime"]
    Collection["/api/todos<br/>GET · POST"]
    Item["/api/todos/[id]<br/>PATCH · DELETE"]
    Validation[Request validation<br/>JSON responses + status codes]
    Storage["lib/todos.ts<br/>readTodos · updateTodos"]
    Collection --> Validation
    Item --> Validation
    Validation --> Storage
  end

  State <-->|fetch requests / responses| Collection
  State <-->|fetch requests / responses| Item
  Storage -->|read / atomic file replacement| File[(data/todos.json)]
```

### Request and data flow

- **Read:** The dashboard loads tasks with `GET /api/todos`. Filter selection and progress counts are calculated in the browser.
- **Create:** `POST /api/todos` accepts a non-empty title (up to 200 characters), then creates a task with a UUID and timestamp.
- **Update:** `PATCH /api/todos/[id]` changes a task title and/or its completed state.
- **Delete:** `DELETE /api/todos/[id]` removes the task.
- The storage helper serializes writes within the running Node.js process and writes a temporary file before replacing the JSON data file.

Each task has an `id`, `title`, `completed`, and `createdAt` field. The JSON file is a simple local store for development and single-instance use; it is not a shared database or a cross-process locking mechanism.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Features

- Create, complete, filter, and delete tasks
- Responsive daily overview with task counts and progress
- Todo API at `/api/todos` and `/api/todos/[id]`
- Todos saved locally in `data/todos.json`

## Docker

Build and run the image from the repository root:

```bash
docker build -t todo-app .
docker run -d --name todo-app -p 3000:3000 -v todo-data:/app/data todo-app
```

The `todo-data` volume keeps todos when the container is replaced. Run only one container against it.

The **Docker publish** workflow runs on every push to `main`, including merged pull requests. It pushes the image to GitHub Container Registry as `ghcr.io/rajeshgit13/awsproject`, tagged `latest` and the short git commit hash, for example `aec5f28` (use the hash tag to roll back). It authenticates with the built-in `GITHUB_TOKEN`, so no secret is needed. CI does not run again on `main`, so make its checks required before pull requests can merge.

Before pushing, the workflow scans the built image with [Trivy](https://trivy.dev). Any `CRITICAL` vulnerability, including one with no fix available yet, fails the run and nothing is pushed, so `latest` stays on the last image that passed. The **Report vulnerabilities and how to fix them** step, and the summary table on the run page, list each vulnerability with its package, installed version, fixed version and suggested fix. Apply the fix and merge again. To accept a vulnerability that does not affect the app, add its ID to a `.trivyignore` file in the repository root, with a comment explaining why.

A new package is private by default. To pull it on a server, create a classic GitHub personal access token with `read:packages`, then:

```bash
docker login ghcr.io -u <github-username>   # paste the token at the password prompt
docker pull ghcr.io/rajeshgit13/awsproject:latest
docker run -d --name todo-app --restart unless-stopped -p 3000:3000 -v todo-data:/app/data ghcr.io/rajeshgit13/awsproject:latest
```

To update, pull again, run `docker rm -f todo-app`, and repeat the `docker run` command.

## CI checks

The GitHub Actions workflow runs on pull requests targeting `main`, so SonarQube Cloud analyzes pull requests only and its `main` branch results are not updated. It checks **Code linting** (ESLint and TypeScript), **Unit tests** (Vitest), **Check build** (Next.js build), **Docker build** (builds the image and smoke-tests a container), **SonarQube analysis**,  and Terraform formatting/validation. It also creates an offline Terraform plan for the bootstrap root; production and staging validation is offline, while their AWS-backed plans require access for the AMI lookup and remote state. The offline plan uses empty state and is only a configuration check: it does not represent actual AWS changes and must not be applied. Configure these check names as required status checks in the `main` branch protection rules if merges must wait for them.

Run the same checks locally with `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.

The **SonarQube analysis** job uploads the source code and coverage (`npm run test:coverage`) to SonarQube Cloud, and fails when the quality gate fails. It authenticates with the `SONAR_TOKEN` repository secret. The repository must be imported as a SonarQube Cloud project with Automatic Analysis turned off, and `sonar-project.properties` must name its organization and project key. Pull requests from forks are skipped.

To add the secret from a terminal, create a fine-grained GitHub token limited to the repository with **Secrets: Read and write**, then run the following. It prompts for both tokens without displaying them, and leaves an existing secret unchanged unless you add `--replace` (used when rotating the token).

```powershell
npm.cmd install --no-save libsodium-wrappers
node scripts\set-sonar-secret.mjs rajeshGit13/awsproject
```

The local JSON store is intended for development and single-instance use. For a multi-instance deployment, replace it with a shared database.

## AWS environments with Terraform

The reusable VPC resources are in `infra/terraform/modules/vpc`, and the EC2 resources are in `infra/terraform/modules/ec2-instance`; the private S3 storage module is in `infra/terraform/modules/s3-bucket`. Staging and production have separate roots under `infra/terraform/environments`. The previous root-level dev configuration has been removed; create `infra/terraform/environments/dev` when rebuilding dev. Staging and production keep separate state keys in S3 bucket `terraformstaterajesh-591312852252-ap-south-1-an`, with S3-native state locking. Each environment creates its own VPC, public subnet, internet gateway, route table, and default security group. The EC2 module explicitly depends on the VPC module, and its subnet and security group are outputs from that same VPC. Each environment creates five EC2 instances using the `application_names` list and `count`; each instance uses Amazon Linux 2023, an existing key pair, an encrypted root volume, and IMDSv2. SSH ingress is disabled by default.

Staging also provisions a versioned S3 bucket with public access blocked, server-side encryption, and a policy requiring TLS. Set `app_bucket_name` in the staging tfvars to a globally unique name before planning. Bucket versioning can increase storage costs. The sample environment files use key pair `Serverpem` and region `ap-south-1`; replace these with values for your AWS account. The production sample uses `t3.small`, which can incur AWS charges. Do not apply until you have reviewed the plan and the account, region, network, and cost settings.

The existing bucket `inapptestaws` is managed by staging. An `import` block brings only the bucket resource into staging state on the next apply; existing objects and bucket access, ownership, versioning, and encryption settings are left unchanged. Do not declare the same bucket as a managed resource in production. The bucket has `prevent_destroy`, so `terraform destroy` in staging fails while it is declared. To tear down staging but keep the bucket, first delete its `import`, `resource`, and output blocks, then run `terraform state rm aws_s3_bucket.inapptestaws`.

The state bucket is provisioned separately because an S3 backend bucket must exist before Terraform can initialize that backend. Bootstrap it once with local state:

```powershell
cd infra\terraform\bootstrap\state-bucket
terraform init
terraform validate
terraform plan
terraform apply
```

Then initialize the target environment. If it already has local state to move, use `terraform init -migrate-state` instead of `terraform init`:

```powershell
# Staging
cd infra\terraform\environments\staging
Copy-Item terraform.tfvars.example terraform.tfvars
terraform init
terraform validate
terraform plan

# Production
cd infra\terraform\environments\production
Copy-Item terraform.tfvars.example terraform.tfvars
terraform init
terraform validate
terraform plan
```

The S3 backend requires Terraform 1.10 or later. Run `terraform apply` only after reviewing the plan. To remove an environment, run `terraform destroy` from that environment's root. Keep `terraform.tfvars`, Terraform state, and private key files out of version control. The state bucket is shared by staging and production but uses distinct keys; do not destroy it while either environment uses it.

This is an infrastructure starting point, not an application deployment: it does not install the Next.js app, provide HTTPS/load balancing or high availability, or replace the app's local JSON store with shared durable storage. The current JSON store is for development and single-instance use, so this setup alone is not sufficient for a production application.
