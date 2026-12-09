# DocuFlow AI

A document-processing application built incrementally as a learning project.

## Step 1: Frontend project foundation

This folder was initialized as a React + TypeScript app using Vite's `react-ts` template.
Vite provides the development server and production build; React renders the interface, and TypeScript
checks the application's types.

### Prerequisites

- Node.js and npm
- Git

### Setup from an empty project folder

```sh
npm create vite@latest . -- --template react-ts --no-interactive
npm install
```

The `.` means “scaffold into the current folder.” The template is explicitly `react-ts`, so the
result uses React with TypeScript. `npm install` installs dependencies listed in `package.json` and
writes `package-lock.json` to record the resolved dependency tree.

### Quality checks

```sh
npm run lint
npm run format:check
npm run build
```

- `lint` runs Oxlint, included by the current Vite template, to find common code issues.
- `format` applies the shared Prettier style; `format:check` checks without changing files.
- `build` runs the TypeScript project checks and creates an optimized Vite production build.

To start the local development server, run `npm run dev` and open the local URL printed in the
terminal. Stop it with Ctrl+C.

### Why Oxlint rather than ESLint?

The generated template currently includes Oxlint. Its lint script is already configured, so this
project keeps that working default instead of adding a second linter. An attempted ESLint setup
revealed that the template's TypeScript 7 dependency is outside the supported TypeScript peer range
of the current typescript-eslint release. We did not bypass that compatibility check or downgrade
TypeScript just to add another tool. Revisit the choice if the project needs ESLint-specific plugins.

### Git setup

Git is initialized on the `main` branch. The template's `.gitignore` excludes generated dependencies
and build output; local environment files are also excluded. Review changes with:

```sh
git status --short
git diff --cached
```

After reviewing the initial files, create a milestone commit with:

```sh
git add .
git commit -m "chore: initialize React TypeScript app"
```

Do not commit secrets, uploaded documents, or private datasets.

## Learning notes

This first step establishes a runnable, type-checked, linted, consistently formatted frontend. It does
not yet implement the dashboard or document-processing features. The next planned task is to define
the first document types and render mock documents.
