---
name: defra-frontend-pages-forms
description: Build accessible GOV.UK Design System pages and forms in this DEFRA Hapi/Nunjucks frontend, using govuk-frontend components and Nunjucks macros. Use when asked to add or change a page, route, form, question, error summary, component, layout, or styling, or to review UI for GOV.UK / WCAG 2.2 AA compliance.
---

# DEFRA frontend: GOV.UK pages and forms

Every page and form must meet the GOV.UK Design System standard (WCAG 2.2 AA). Never invent custom UI where a GOV.UK component or pattern exists.

References (check them rather than guessing markup or options):
- Components: https://design-system.service.gov.uk/components/
- Patterns: https://design-system.service.gov.uk/patterns/ (question pages, validation, check answers, confirmation, etc.)
- Styles: https://design-system.service.gov.uk/styles/ (colour, layout, typography, spacing, images, page template)
- Frontend docs: https://frontend.design-system.service.gov.uk/

## Approach

Build every page and form as a custom Hapi route with a Nunjucks view that uses the GOV.UK Design System components and patterns. Business logic belongs in a backend/API; controllers stay thin.

## Project conventions (verify against the code before editing)

- Routes live in `src/server/routes/<name>/` with `index.js` (Hapi plugin registering routes), `controller.js` (handler calling `h.view('<name>/index', {...})`), `index.njk`, and `controller.test.js`. Use `src/server/routes/about/` as the template. Register new plugins in `src/server/plugins/router.js`.
- Views extend `layouts/page.njk` (which extends `govuk/template.njk`) and fill `{% block content %}`. Pass `pageTitle`, `heading` and `breadcrumbs` from the controller. The page title renders as `pageTitle | serviceName`.
- Import GOV.UK macros in the template (`{% from "govuk/components/<name>/macro.njk" import govuk<Name> %}`) unless already imported globally in the layout.
- Shared custom components go in `src/server/common/components/<name>/` (e.g. `appHeading`).
- Styles: SCSS in `src/client/stylesheets/` (`components/`, `core/`, `helpers/`, `partials/`, `variables/`); GOV.UK Frontend is imported in `_govuk-frontend.scss`. Use an `app-` prefix for custom classes. JS entry: `src/client/javascripts/application.js`.
- Existing plugins handle CSRF (`csrf.js`) and CSP (`content-security-policy.js`). Every POST form needs the CSRF token, and inline scripts and `style=""` attributes are blocked by CSP, so never add them.

## GOV.UK Design System is the source of truth

For custom routes/views, the Design System decides what to build. Before writing any markup:

1. **Find the pattern** for the task (https://design-system.service.gov.uk/patterns/) and follow its guidance, page structure and content, e.g.:
   - Asking users for information: question pages, addresses, dates, names, email addresses, phone numbers, National Insurance numbers, bank details, equality information, passwords, text messages, confirm a phone number/email.
   - Service flow: start using a service, check answers, confirmation pages, complete multiple tasks (task list pages), step by step navigation, check a service is suitable, create accounts, sign in.
   - Handling problems: validation, problem with the service, page not found, service unavailable, there is a problem with the service, session timeout.
   - Content/other: cookies page, accessibility statement, contact a department, feedback, plain-English guidance pages, pagination, filter and sort lists, progress indicators, page headers/footers.
   Use the pattern's wording, component choice and error handling. Don't make up a new interaction if a pattern covers it.
2. **Use the component** (https://design-system.service.gov.uk/components/). Each has guidance (when to use / not use, accessibility notes) and a Nunjucks macro with options. Prefer the macro (`{% from "govuk/components/<name>/macro.njk" import govuk<Name> %}`) over hand-written HTML. Components include: Accordion, Back link, Breadcrumbs, Button, Character count, Checkboxes, Cookie banner, Date input, Details, Error message, Error summary, Exit this page, Fieldset, File upload, Footer, Header, Inset text, Notification banner, Pagination, Panel, Password input, Phase banner, Radios, Select, Service navigation, Skip link, Summary list, Table, Tabs, Tag, Task list, Text input, Textarea, Warning text. Read the component page for exact options, behaviour without JavaScript and accessibility requirements; check the names against the installed `govuk-frontend` version (`node_modules/govuk-frontend/dist/govuk/components/`) because components are added/renamed between releases.
3. **Apply the styles** (https://design-system.service.gov.uk/styles/): Colour, Layout, Typography, Spacing, Images, Page template, Links, Lists (and Paragraphs/Headings via typography classes). Use `govuk-` classes and Sass functions/tokens (`govuk-colour()`, `govuk-spacing()`, `@include govuk-font()`, `@include govuk-media-query()`, `govuk-responsive-margin`) instead of raw values. Don't assign new meanings to colours, restyle buttons, or change input border thickness.
4. **Custom CSS/components are the last resort**: only when no component/pattern fits. Check the Design System's community backlog/community components first, prefix with `app-`, build on `govuk-` variables, keep contrast, focus and zoom behaviour equal to GOV.UK components, and put reusable ones in `src/server/common/components/`.
5. **Extend, don't fork**: use component `classes`, `attributes`, `params` and `caller` blocks instead of copying component templates. Don't edit `node_modules/govuk-frontend`.

When unsure of the exact options or markup, fetch the specific component/pattern page (e.g. `https://design-system.service.gov.uk/components/text-input/`) and follow it rather than relying on memory.

## GOV.UK standards checklist

Layout
- Use `govuk-width-container`, `govuk-main-wrapper`, and the grid (`govuk-grid-row` / `govuk-grid-column-two-thirds` for content and forms).
- One `<h1>` per page, matching the page `<title>`; logical heading order (no skipped levels).
- Use GOV.UK typography/spacing classes (`govuk-heading-*`, `govuk-body`, `govuk-list`, `govuk-!-margin-*`) and `govuk-link` on links. Don't hard-code colours/fonts; use the design tokens/variables.
- Use breadcrumbs for page hierarchy and `govukBackLink` in question journeys.

Forms (question pages)
- One question per page by default. The question is the `<legend>` (as the page heading: `isPageHeading: true`, `classes: "govuk-fieldset__legend--l"`) or the `<label>` for single inputs.
- Use the right component: `govukInput`, `govukTextarea`, `govukRadios`, `govukCheckboxes`, `govukSelect`, `govukDateInput`, `govukFileUpload`, `govukCharacterCount`, `govukButton`. Set `type`, `autocomplete`, `inputmode`, `spellcheck` appropriately. Use width classes for fixed-length inputs.
- Radios/checkboxes: use fieldset + legend; mark optional questions "(optional)" rather than marking required ones; use conditional reveals sparingly.
- Hints via `hint`, never placeholders. Every field has a visible label in plain English.
- One primary `govukButton` per page ("Continue", "Submit"); use `preventDoubleClick: true` on submit buttons.
- Forms use `method="post"`, `novalidate`, and include the CSRF token.
- Use post/redirect/get; never render a success state from a POST response.

Validation and errors
- On error show BOTH a `govukErrorSummary` at the top of `<main>` (title "There is a problem", links to each failing field id, receives focus) and an inline `errorMessage` on each field. Prefix the page `<title>` with "Error: ".
- Messages say what went wrong and how to fix it ("Enter your full name", "Date of birth must be in the past"). No "invalid", exclamation marks or blame.
- Validate on the server; client-side validation is only an enhancement. Preserve entered values on re-render.
- Validate the payload with Joi in the route's `options.validate` and a `failAction` that maps `err.details` to an `errors` object (field → message) and an `errorList` (`{ text, href: '#field-id' }`). Re-render the view with status 400 and `.takeover()`. Keep messages in one place so wording follows this guidance.

Accessibility
- Must work without JavaScript (progressive enhancement).
- Sufficient colour contrast, visible focus states (never remove outlines), no information by colour alone, usable at 320px width and 200% zoom.
- Meaningful link text (no "click here"); new-tab links say "(opens in new tab)" with `rel="noreferrer noopener"`.
- Images need `alt` (empty if decorative). Tables use `govukTable` with `<th scope>` and captions.
- ARIA only when native HTML can't do it; never override GOV.UK component ARIA.
- Content: plain English, sentence case, short sentences, dates like "1 January 2025"; use the existing `formatDate` and `formatCurrency` filters.

Patterns to follow when relevant
- Check answers page before submission with "Change" links (with visually hidden context).
- Confirmation page (`govukPanel`) with "What happens next".
- Phase banner, cookies, accessibility statement and privacy links (cookies and footer already in the layout).
- Error pages live in `src/server/routes/error/`.

## Reference implementation

[DEFRA/rpa-ai-guidance-hub-ui](https://github.com/DEFRA/rpa-ai-guidance-hub-ui) is a good example of this approach (e.g. `src/pages/create-guidance/upload-guide/`: per-page `routes.js`, `controller.js`, `view-model.js` and `page.njk`; Joi validation with a `failAction` returning 400; `govukErrorSummary` plus inline errors; a check-answers page; CSRF field include; `govukRadios` with conditional reveals; forms working without JavaScript). Use it as a guide for structure only. Where it departs from the Design System, this skill, or has defects, follow the Design System and do not copy it. Always check its code against the checklist above first.

## Workflow

1. If the content or data needs are ambiguous, ask the user (ask_user).
2. Look up the component/pattern docs and use macro options instead of raw HTML.
3. Implement following the project conventions; keep controllers thin.
4. Add Vitest tests beside the code (`controller.test.js`): status code, `<h1>`, page title, error summary plus inline errors, field labels. See existing tests and `test-helpers/component-helpers.js`.
5. Verify: `npm run lint`, `npm run format:check`, `npm test`. Then run `npm run dev` and check the page at 320px and desktop widths, keyboard-only navigation, with JavaScript disabled, and with validation errors triggered.
6. Report which GOV.UK components/patterns were used and any justified deviations from the Design System.
