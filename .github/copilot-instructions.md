# Copilot instructions

## Repository overview

- This is a DEFRA Core Delivery Platform Node.js frontend, built with Hapi, Vision/Nunjucks, GOV.UK Frontend, and Vite.
- Use Node.js 24 (see `.nvmrc` and `package.json`). The package uses native ES modules (`"type": "module"`).
- The application entry point is `src/index.js`, which starts the Hapi server.
- Server code is in `src/server/`, shared configuration in `src/config/`, and browser assets in `src/client/`.
- Import application modules through the package aliases in `package.json`, especially `#/...` and `#/test-helpers/...`. Use explicit `.js` extensions.

## Setup and commands

- Use `nvm use`, then `npm install`.
- `npm run dev` runs the development server with Nodemon and Vite middleware.
- `npm start` builds the frontend with Vite and starts the production server.
- `npm test` runs the Vitest suite with V8 coverage and `TZ=UTC`.
- `npm run lint` runs ESLint and Stylelint.
- `npm run lint:js` or `npm run lint:js:fix` checks or fixes JavaScript only.
- `npm run lint:scss` checks SCSS.
- `npm run format:check` checks Prettier formatting; `npm run format` applies formatting.
- `npm run build:frontend` creates the production assets in `.public/`.
- Run `npm run format:check && npm run lint && npm test` before completing JavaScript changes. Run `npm run build:frontend` when assets or templates affect the frontend build.
- The pull request workflow also runs `npm run security-audit` and builds Docker; use `npm run git:pre-commit-hook` for the repository's full local gate.
- `node mock-backend/mock-backend.mjs` starts the local mock backend on `http://127.0.0.1:3001`. Run it alongside `npm run dev`.

## Local development with the mock backend

The real backend APIs are not yet available locally. Use the mock backend in `mock-backend/` for local development so the frontend runs end to end without external services.

- `mock-backend/mock-backend.mjs` is a dependency-free `node:http` server that returns static JSON. It currently serves the reports list and filters it by the `ref` query parameter.
- `mock-backend/form-data.json` is the static example of the report form payload (site, satellite images, observations and supporting document references).
- Treat the static data in `mock-backend/` as the local source of the data models. Whenever you add or change a field, payload, response shape, status, endpoint or query parameter used by the frontend, update the mock records, `form-data.json` and mock routes in the same change so `npm run dev` keeps working locally.
- Add new mock endpoints to `mock-backend/mock-backend.mjs` rather than creating another mock server. Match the agreed API contract where one exists; otherwise keep the mock minimal and flag the assumed contract for review.
- Keep static mock data realistic but fictional. Use placeholder grid references and example values; never add real site details, personal data, credentials or production URLs.
- Configure the backend base URL through Convict in `src/config/config.js` with an environment variable, defaulting to the mock backend (`http://127.0.0.1:3001`) for local development. Never hard-code the mock URL in routes, controllers or services.
- Keep API calls in a service/client module outside controllers, so the same code works against the mock locally and the real backend when deployed.
- Do not import `mock-backend/` from `src/` or from tests. Vitest tests must not depend on the mock server running; mock HTTP calls in tests (for example with `vitest-fetch-mock`) using data consistent with the mock models.

## Architecture and conventions

### Server and routes

- `src/server/server.js` creates and registers the Hapi server plugins.
- `src/server/plugins/router.js` registers route plugins and static/Vite asset handling.
- Add application routes under `src/server/routes/<name>/`.
- Follow the existing route shape:
  - `index.js` exports a Hapi plugin that registers routes.
  - `controller.js` exports the thin Hapi controller/handler.
  - `index.njk` contains the Nunjucks page.
  - `controller.test.js` contains server-level Vitest coverage.
- Controllers should call `h.view(...)`; keep business logic and data access outside the view handler.
- Register every new route plugin in `src/server/plugins/router.js`.
- Use `src/server/common/constants/status-codes.js` for status codes rather than duplicating numeric values.
- Use `config.get(...)` for environment-dependent configuration. Add new settings to `src/config/config.js` with Convict metadata, environment variable, format, and default/nullable rules.
- Existing plugins handle logging, tracing, metrics, secure context, CSP, sessions, cookies, and CSRF. Reuse them instead of creating parallel middleware.
- Every POST form must include the Crumb CSRF token in the template and preserve existing CSRF/CSP behavior.

### Templates and frontend

- Views use Nunjucks and extend `src/server/common/templates/layouts/page.njk`, which extends `govuk/template.njk`.
- Pass `pageTitle` and `heading` consistently from controllers. The layout renders `<title>` as `pageTitle | serviceName`.
- Prefer GOV.UK Frontend Nunjucks macros over custom HTML. Search the installed `node_modules/govuk-frontend/dist/govuk/components/` for the exact component API available in this version.
- Reusable custom components belong in `src/server/common/components/<name>/`.
- Browser JavaScript starts at `src/client/javascripts/application.js`.
- SCSS is under `src/client/stylesheets/`. Use the existing GOV.UK Sass imports and variables/functions rather than hard-coded GOV.UK colours or spacing.
- Prefix custom CSS classes with `app-`.
- Vite builds assets from `src/client/assets.html`, `src/client/javascripts/application.js`, and `src/client/stylesheets/application.scss` into `.public/`.
- Do not add inline scripts or `style` attributes: CSP blocks them.
- Preserve progressive enhancement and accessibility. Do not remove GOV.UK focus styles or rely on JavaScript for core form behavior.

### Cookies and sessions

- Session caching supports in-memory Catbox locally and Redis by default in production.
- `SESSION_CACHE_ENGINE` may be `redis` or `memory` (validated by Convict); memory cache is not for production.
- Sensitive configuration is redacted in production through the existing logger configuration. Do not log cookies, authorization headers, passwords, tokens, or personal data.

## Testing

- Vitest is configured in `vitest.config.js`; test files use the `.test.js` suffix and live beside implementation files.
- Server route tests should create and initialize `createServer()`, inject requests through Hapi, assert status codes and rendered content, then stop the server.
- Use existing test helpers and patterns:
  - `test-helpers/component-helpers.js` for rendering Nunjucks components.
  - `src/server/common/constants/status-codes.js` for status assertions.
- Tests run as Node-only tests. Set environment-sensitive behavior through Convict/config and existing test setup rather than process globals.
- Add focused tests for behavior changes and edge cases. Preserve coverage for the files being changed.

## Code style

- ESLint uses Neostandard plus Node and Vitest environments. Follow its formatting and no semicolon style.
- Prettier is the source of truth for formatting.
- Use `node:*` imports for built-in modules where an existing file does not already establish another pattern.
- Keep modules small and specific. Follow existing export names and lowercase route directories.
- Do not introduce TypeScript or a different test runner without a specific repository requirement.
- Do not edit generated `.public/`, `coverage/`, `.cache/`, or `node_modules/` outputs.
- Avoid unrelated dependency upgrades or broad formatting changes.

## Security and data handling

- Validate route payloads with Joi and Hapi `options.validate` when adding forms or APIs.
- Do not bypass Hapi validation or CSRF.
- Keep secrets in environment variables; there are defaults only for local/test convenience and they must not be treated as production credentials.
- Preserve CSP, secure cookies, HSTS, XSS/no-sniff/X-frame settings, tracing, and redaction behavior.
- Escape template values through Nunjucks autoescape; do not use `safe` unless the output has been explicitly reviewed and sanitized.

## Change workflow

1. Inspect the nearest route, plugin, helper, template, and test before implementing.
2. Make the smallest complete change and use existing helpers/components/patterns.
3. Add or update route/component tests beside the changed code.
4. For page or form changes, follow GOV.UK Design System component and pattern guidance. The repository skill `.github/defra-frontend-pages-forms/SKILL.md` contains DEFRA-specific requirements.
5. Run the smallest relevant test first, then the format/lint suite and full tests for shared or server-wide changes.

## Project Overview

The Waste Observation Reports UI is a web application being developed for the Department for Environment, Food & Rural Affairs (Defra).

The application enables authorised Defra users to capture waste observation information from satellite imagery, submit investigations for automated report generation, and manage generated reports.

The frontend communicates with backend APIs responsible for processing submissions, generating Microsoft Word reports and managing report data and documents.

The application is being developed as a Proof of Concept (POC), with an emphasis on simplicity, usability, maintainability and adherence to government design standards.

## Core Functionality

### 1. Authentication and Authorisation

- Restrict application access to Defra employees authenticated through Microsoft Entra ID.
- Users must authenticate before accessing protected application functionality.
- Unauthenticated or unauthorised users must not be able to access protected pages.
- Backend APIs must independently validate authentication and authorisation.

### 2. Reports Dashboard

Provide a dashboard allowing users to:

- View a paginated list of waste observation reports.
- Search reports by reference number or site location.
- View report reference, site location, creation date, last modified date, status and recommended actions.
- Open existing reports.
- Start a new report.

### 3. Report Creation

Provide a form for capturing waste observation information.

**Site Information**

- Site Name
- Site Road
- Site Town
- Site Location (10-digit OS grid reference)
- Site Description and Setting

**Satellite Imagery**

- Before satellite image and capture date.
- After satellite image and capture date.

**Image Observations**

- Multiple individual image observations.
- Image Limitation.
- Image Citation.

**Supporting Report References**

- Multiple NIRS references with associated dates.
- Multiple MEMEX references.
- Multiple Hostile Site references.

Supporting report references are optional.

The form must validate mandatory fields and provide clear, accessible validation messages.

### 4. Report Submission

Users can submit completed report information to backend services for processing.

The application must:

- Validate form information before submission.
- Submit data using the agreed backend API contract.
- Display submission confirmation and the report reference.
- Handle submission failures appropriately.
- Preserve entered information following failed submissions.
- Prevent accidental duplicate submissions.

Report generation is performed asynchronously by backend services.

### 5. Report Management

Users can view and edit existing report information, subject to report lifecycle restrictions.

**Report Statuses**

- In Progress
- Ready for Review
- Requires Action
- Complete

**Report Priorities**

- Not Set (default)
- Critical
- High
- Medium
- Low

Users can provide a Report Priority Description explaining the assigned priority.

**Recommended Actions**

When a report has the status Requires Action, users can select multiple recommended actions:

- No Further Action
- Further Intelligence Required
- Site Visit / Inspection
- Remote Monitoring
- Preventative Intervention
- Compliance Assessment
- Enforcement Assessment
- Partner Agency Referral
- Urgent Operational Review
- Refer for Operational Triage

Users can provide additional information through the Recommended Action Details field.

Users can also:

- Mark reports as complete.
- Save permitted changes.
- Re-submit modified reports for processing.
- View previously generated report versions.
- Download generated reports as Microsoft Word (.docx) documents.

### 6. Report History

The application must support multiple generations of the same report.

- Previous generated reports must remain accessible.
- Re-submission must not overwrite historical documents.
- Users must be able to identify and download individual generated reports.

## Design and Accessibility

The application must follow the GOV.UK Design System.

Reference:
https://design-system.service.gov.uk/

When implementing UI functionality:

- Prefer established GOV.UK components and patterns.
- Follow GOV.UK guidance for forms, validation, error summaries and error messages.
- Use clear labels, hints and accessible form controls.
- Support keyboard navigation and assistive technologies.
- Use semantic HTML.
- Ensure layouts are responsive.
- Avoid introducing custom components where suitable GOV.UK components already exist.

Use the existing `rpa-ai-guidance-hub-ui` project as a reference for established implementation patterns where appropriate.

## Backend Integration

The frontend communicates with backend APIs for:

- Retrieving and searching reports.
- Creating and submitting reports.
- Uploading satellite images.
- Retrieving and updating report information.
- Re-submitting reports.
- Retrieving report history.
- Downloading generated documents.
- Authentication and authorisation.

Satellite images and generated Word documents are stored in Amazon S3 by backend services.

The frontend must not directly manage S3 storage unless explicitly required by the agreed architecture.

API contracts should be treated as the source of truth for request and response structures.

During local development the frontend uses the mock backend in `mock-backend/` (see "Local development with the mock backend"). Keep its static models in step with any frontend data changes.

Do not invent API endpoints, payload properties or backend behaviour where an agreed contract exists.

## Development Guidelines

When generating or modifying code:

1. Follow the existing project's architecture, conventions and folder structure.
2. Prefer existing components, utilities and patterns over introducing new implementations.
3. Keep components focused, reusable and maintainable.
4. Separate presentation logic from API integration where practical.
5. Use consistent naming conventions.
6. Implement appropriate loading, success, empty and error states.
7. Handle API failures gracefully.
8. Preserve user-entered information when operations fail.
9. Avoid unnecessary dependencies or architectural complexity.
10. Do not introduce functionality outside the agreed POC scope without an explicit requirement.

## Testing Expectations

Implement appropriate tests for new functionality.

Tests should cover:

- Successful user interactions.
- Mandatory field validation.
- Invalid input handling.
- Conditional field visibility.
- Repeatable form fields.
- API success and failure responses.
- Authentication and access restrictions.
- Report lifecycle restrictions.
- Submission and re-submission behaviour.
- Accessibility where applicable.

Tests should reflect the acceptance criteria defined in the relevant Jira user stories.

Acceptance criteria use the GIVEN / WHEN / THEN format.

## Scope Boundaries

The following are outside the initial POC scope unless explicitly requested:

- Uploading modified generated Word documents.
- Editing generated DOCX content directly in the UI.
- Replacing the mandatory OS grid-reference input with map-based polygon selection.

Interactive map-based site boundary selection is a potential enhancement.

## Important Instructions for Copilot

- Always consider the existing project architecture before suggesting changes.
- Follow the GOV.UK Design System for all user-facing functionality.
- Use the latest approved requirements and relevant Jira stories as the source of truth.
- Do not assume that proposed API contracts are implemented.
- Do not invent business rules or report lifecycle transitions.
- Respect mandatory and optional field requirements.
- Prefer simple solutions appropriate for a POC.
- Keep implementation changes focused on the requested functionality.
- Highlight ambiguities or missing requirements rather than making unsupported assumptions.
- Ensure new functionality is testable and consistent with existing application behaviour.
