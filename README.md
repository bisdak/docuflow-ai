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
previews the selected filenames, file types, and sizes before submission. It accepts PDF, JPEG, and PNG
MIME types and rejects individual files larger than 10 MiB. These are client-side checks for the mock
flow; a real API must independently validate type and size.

The data is kept in `src/data/mockDocuments.ts` rather than inside `App.tsx`, so the page stays focused
on layout. The fixture has 20 invoices, receipts, and statements in PDF, JPEG, and PNG formats. Its
statuses cover uploaded, queued, processing, review required, approved, and failed. These are display
fixtures only; there is no backend or OCR result associated with them.

Run `npm test` to verify the rendered row count and status coverage.

## Step 4: Search, filters, and request states

The document page searches filenames, MIME types, and status labels as the user types. The status
select can be combined with search; the count reports the visible matches out of the loaded total.
An empty result set has a different message from an empty document collection.

`MockDocumentApi.listDocuments()` simulates an asynchronous load with a short delay so the loading
state can be seen. The page also shows a retryable error state if the adapter rejects. This is UI
practice only: no network request is made, and the mock delay should be removed when a real API is
connected.

Run `npm test` to verify search, status filtering, empty results, loading, and retry after an error.

## Step 5: Client-side routes

`src/App.tsx` defines the routes inside a shared `AppLayout`:

- `/documents` lists and filters the mock documents.
- `/documents/:id` displays one document's mock metadata and extracted fields.
- `/upload` hosts the local file-selection form.
- `/metrics` summarizes the mock data by status.

The root path redirects to `/documents`, and unknown paths show a not-found page. Selecting a filename
in the table opens its detail route. All page data now flows through a typed API contract backed by an
in-memory mock adapter; there is still no network API or database connection.

## Step 6: Typed API contract and mock adapter

`src/api/DocumentApi.ts` defines the `DocumentApi` interface for listing documents, looking up one
by ID, adding uploaded files, and retrieving status metrics. `src/api/MockDocumentApi.ts` implements
that contract using the existing typed fixtures. Uploads store file metadata only, then create clearly
labeled sample extraction fields so the new record can be reviewed and approved. Mock records, decisions,
and activity are held in tab-scoped `sessionStorage`, so refreshes within the same tab preserve the flow;
no original file bytes are stored or sent to a server.

Pages depend on the shared `documentApi` instance exported from `src/api/index.ts`, not on fixture
storage details. Later, a real HTTP adapter can implement the same interface, while the UI can keep
using the same method signatures. The interface provides compile-time checking; any real server
response will still need runtime validation at the API boundary.

The API tests cover list, lookup, upload, and metrics behavior. Run `npm test` to check them alongside
the existing route and UI tests.

## Step 7: Human review workspace

`/documents/:id/review` presents a responsive two-pane workspace: an illustrative document panel on
the left and editable extracted values, original values, validation states, and page evidence on the
right. The document detail page links into this review route.

The current fixtures contain no original file bytes or preview URL, so the left pane is explicitly a
mock representation derived from fixture evidence—not a rendering of the real PDF. Edits remain in
React state until a reviewer submits a decision. The mock API then stores corrected field values and the
status change in the tab's session, switching the document to `approved` or `rejected` and adding
correction/decision events to the activity timeline. The timeline starts with mock upload and extraction
events. Rejections may
include a reason. Mock decisions, edits, and activity survive refreshes in the same tab through
`sessionStorage`, but disappear when the tab session ends. API failures are surfaced without clearing
local edits. The route tests include the full upload → documents → details → review → approve flow.

On small screens, the preview and field editor stack vertically, decision buttons become full-width, and
spacing is reduced to avoid horizontal overflow. Each editable field announces its original extracted
value, source evidence, and validation state. `src/pages/ReviewPage.test.tsx` covers semantic labels,
keyboard navigation, save-error behavior, and an axe-core WCAG scan.
