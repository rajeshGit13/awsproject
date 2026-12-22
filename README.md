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

## CI checks

The GitHub Actions workflow runs on pull requests targeting `main` and on pushes to `main`. It reports three checks: **Code quality** (ESLint and TypeScript), **Unit tests** (Vitest), and **Production build** (Next.js build). Configure these check names as required status checks in the `main` branch protection rules if merges must wait for them.

Run the same checks locally with `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.

A separate **SonarQube** workflow runs on pushes to `main` and on pull requests targeting it. It uploads the source code and coverage (`npm run test:coverage`) to SonarQube Cloud, and fails when the quality gate fails. It authenticates with the `SONAR_TOKEN` repository secret. The repository must be imported as a SonarQube Cloud project with Automatic Analysis turned off, and `sonar-project.properties` must name its organization and project key. Pull requests from forks are skipped.

To add the secret from a terminal, create a fine-grained GitHub token limited to the repository with **Secrets: Read and write**, then run the following. It prompts for both tokens without displaying them, and leaves an existing secret unchanged unless you add `--replace` (used when rotating the token).

```powershell
npm.cmd install --no-save libsodium-wrappers
node scripts\set-sonar-secret.mjs rajeshGit13/awsproject
```

The local JSON store is intended for development and single-instance use. For a multi-instance deployment, replace it with a shared database.
