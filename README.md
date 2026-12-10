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

## Step 2: Core document types

The shared frontend types live in `src/types/document.ts`:

- `DocumentStatus` is a string union for the processing workflow. A misspelled or unsupported state
  is rejected by TypeScript.
- `ExtractedField` describes one extracted value, its original and normalized forms, optional source
  evidence, and validation state. Values and evidence can be `null` so missing information stays
  missing instead of being guessed. `pageIndex` is zero-based, matching JavaScript array indexing.
- `Document` describes the client-visible metadata and the extracted fields for its latest result.
  `createdAt` is an ISO 8601 timestamp string; `sizeBytes` is a byte count.

These are compile-time descriptions, not runtime validation. Data received from an API will still
need validation at the boundary before the app trusts it.

The document model is now used by the sample table in Step 3 below.

## Step 3: Dashboard components

Reusable UI components live in `src/components/`. `AppLayout` composes the page shell and `Sidebar`;
`DocumentTable` renders typed document rows and uses `StatusBadge` for workflow state; `UploadForm`
validates selected MIME types and reports files through a callback. The upload callback is local only:
there is no API request or persistent upload yet.

The data is kept in `src/data/mockDocuments.ts` rather than inside `App.tsx`, so the page stays focused
on layout. The fixture has 20 invoices, receipts, and statements in PDF, JPEG, and PNG formats. Its
statuses cover uploaded, queued, processing, review required, approved, and failed. These are display
fixtures only; there is no backend or OCR result associated with them.

Run `npm test` to verify the rendered row count and status coverage.

## Step 4: Search, filters, and request states

The document page searches filenames, MIME types, and status labels as the user types. The status
select can be combined with search; the count reports the visible matches out of the loaded total.
An empty result set has a different message from an empty document collection.

`loadMockDocuments()` simulates an asynchronous local load with a short delay so the loading state can
be seen. The page also shows a retryable error state if that loader rejects. This is UI practice only:
no network request is made, and the 250 ms delay should be removed when a real API is connected.

Run `npm test` to verify search, status filtering, empty results, loading, and retry after an error.
