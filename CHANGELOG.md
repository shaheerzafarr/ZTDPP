# Changelog

Notable changes to the ZTDPP dashboard. The backend, AI-Service and decision log are in the `ZTDPP-Backend` repository; see [docs/JOURNEY.md](docs/JOURNEY.md) for the history behind these entries.

## [Unreleased] — interface redesign, 5 December 2026

### Changed

- New visual system replacing the field-service template look: neutral surfaces with hairline borders, ink primary buttons, a single cobalt accent for links, focus and active states, and colour reserved for evidence semantics (verified, caution, failed). Tokens live in `src/styles/color.css`.
- Typography switched to IBM Plex Sans with IBM Plex Mono for hashes, IDs and URNs; the viewport-scaled spacing and type scale is now fixed (`src/styles/typography.css`).
- App shell: light sidebar with grouped navigation (Workspace / Developers; admin: Access / Evidence / System) and a sticky top bar with route-derived breadcrumbs and Docs / Verify image shortcuts.
- Sign-in screens: dark context panel with a labelled specimen verification record; all authentication pages share one stylesheet.
- Trust report: verdict-coloured header with badges and JSON / signed PDF exports, side-by-side score components, signals as a ruled list with acronym-aware titles (AI, EXIF, C2PA…), restyled integrity checks and provenance timeline.
- Overview: single verdict-distribution bar with a legend table, KPI grid, chart legend, and a setup checklist that hides once complete.
- Verify page: numbered pipeline steps and selectable option rows; verification history date filters restyled.
- Shared components restyled: tables, pagination, buttons, inputs, modals, dropzone, badges (squared, sentence case; `mono` option for identifiers such as API scopes), tabs, stat tiles, empty states, code blocks.
- Confirmation dialogs use a red action only for destructive operations (`destructive` prop); sealing the ledger and re-activating a user use the primary action.
- Removed decorative gradients, grid textures and static "operational" status lines that were not backed by data.

### Added

- `BrandMark` atom (sealed-block mark) used in the sidebar and sign-in screens.

### Fixed

- Overview activity chart drew only the verifications series: `AreaChart` ignores `<Line>` children, now `ComposedChart`.
- Table text cells forced capitalisation, altering file names (`press-kit-hero.jpg` showed as "Press-Kit-Hero.Jpg").
- Colour tokens used without `hsl()` in the dashboard, verify page and trust report never rendered.
- Pagination summary estimated the total from the page count instead of using the record total.

## [1.0.0] — final integration, 4 December 2026

### Added

- Verdict-aware evidence preview in the trust report: untrusted images blurred (12 px) behind a red overlay with a lock and a "Show anyway" control; amber warning for suspicious results (SRS UC-07).
- `HeatmapOverlay` molecule: Grad-CAM grid drawn with the jet colormap over the local preview or a retained thumbnail, with opacity and visibility controls (UC-11).
- Trust report: signed PDF download, external C2PA credential card, platform attestation panel, model architecture and threshold, "AI explanation" tab.
- Verify page: *Explain the AI decision* and *Keep a thumbnail* options; local preview passed to the report.
- Dashboard: "Verification outcomes" panel (verdict breakdown with counts and percentages, averages, provenance matches) and a 30-day trust average from `verifications/stats`.
- API keys: "View usage" dialog with a 30-day request chart and the key's verdict breakdown.
- Integration docs: explanations, thumbnails, C2PA, signed PDFs with a Node attestation check, analytics, verdict caps.
- `useAxios` passes `responseType` and returns response headers (needed for the PDF blob).

### Changed

- History page: the empty state accounts for the date range and offers "Clear filters".
- Package renamed from `demo-boilerplate-next` 0.0.0 to `ztdpp-frontend` 1.0.0.

### Security

- Cleared the production advisories that failed the CI audit step: Next.js 15.5.29, sharp, follow-redirects, source-map-js; `ws` pinned to ^8.23.1 through `overrides` (used by socket.io-client); zod upgraded to 4.6.7 (`zodValidate` reads `error.issues`; the terms checkbox uses zod 4's `error` option).

### Removed

- Unused template code: `src/data/*` mock data, `AddEditAppJobModal`, `JobDetailModal`, `PaymentMethodsCard`, `StripeConnectCard`, `InvoiceCard`, `JobsCalendarModal`, `StripeAlertBar`, `TechnicianCard`, `useJobSocketUpdates`, `subscriptionGuard`, `businessAddress`.

## 2026-09-24 — Mid evaluation (`7aa2fb9`)

- Progress reports, presentation and defence guide.

## 2026-09-18 — UI and documentation (`b55cf9f`, `19ecd84`, `dde8172`, `6f3b816`)

- New OTP input; redesigned dashboard, verify page and login screens; system architecture document; "No AI pixel signal" wording for low model scores.

## 2026-09-17 — Hardening (`0ac9792`, `8baa8ae`, `89aa223`, `d727f9a`)

- Cookie sessions with coordinated refresh, origin-checked writes, production Docker image, CI lint, readiness documentation.

## 2026-09-12 — Next.js dashboard (`a914652`)

- Replaced the FYP-I prototype with the Next.js 15 dashboard and admin console.

## 2026-05-11 — FYP-I prototype (`e6bc6d9`)

- Python signer, FastAPI orchestrator, EfficientNet-B4 model and Vite React UI.
