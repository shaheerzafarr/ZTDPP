# The dashboard's journey

How this repository went from the FYP-I prototype to the ZTDPP dashboard, reconstructed from its Git history. The platform-wide story (backend, AI-Service, model) and the decision log are in the backend repository: `ZTDPP-Backend/docs/JOURNEY.md` and `ZTDPP-Backend/docs/DECISIONS.md` (decisions referenced below as P-xx).

| Date | Commit | What happened |
| --- | --- | --- |
| 11 May 2026 | `e6bc6d9` | **FYP-I prototype.** The whole system lived here: Python signer (ECDSA P-256), FastAPI orchestrator with a SQLite device registry, EfficientNet-B4 model, and a Vite React page with a score breakdown, tested with Postman. |
| 12 Sep 2026 | `a914652` | **Replaced by the Next.js 15 dashboard.** The prototype (37 k lines changed) gave way to a product UI: authentication, verification, history, assets with lineage, API keys, integration docs, settings and a separate admin console. The backend moved to `ZTDPP-Backend` (P-01). The dashboard started from a field-service template, which left unused job, invoice and Stripe code behind. |
| 17 Sep 2026 | `0ac9792`, `8baa8ae` | **Hardening.** Cookie sessions with coordinated refresh, origin-checked writes, production Docker image, lint in CI, readiness documentation. |
| 18 Sep 2026 | `89aa223`, `d727f9a` | Documented session/tracing and account-bootstrap safeguards. |
| 18 Sep 2026 | `b55cf9f` | Replaced the OTP input component, which failed in practice. |
| 18 Sep 2026 | `19ecd84` | **UI redesign** of the dashboard, verify page, login screens and layout. |
| 18 Sep 2026 | `dde8172` | System architecture and end-to-end flow documentation. |
| 18 Sep 2026 | `6f3b816` | **Honest model language.** After the v2 model missed an edited Gemini image, a low score is shown as "No AI pixel signal" instead of "real" (P-05). |
| 24 Sep 2026 | `7aa2fb9` | Mid-evaluation reports, presentation and defence guide. |
| 4 Dec 2026 | (this change) | **Final integration**, below. |

## Final integration (4 December 2026)

The SRS and the progress report committed the dashboard to several things that were not yet built. They are now delivered against the backend's new endpoints:

| Commitment | Delivered |
| --- | --- |
| UC-07: render by verdict (BLOCKED blurred 12 px, red overlay, lock; UNVERIFIED amber) | `EvidencePreview` in `TrustReport`: *untrusted* images are blurred behind a red overlay with a lock until the viewer chooses "Show anyway"; *suspicious* shows an amber warning |
| UC-11: Grad-CAM heatmap | `HeatmapOverlay`: jet colormap over the user's **local** preview (or an opted-in thumbnail), opacity slider, toggle; the server stores only the numbers (P-07) |
| SRS 8.4: PDF forensic report | "Signed PDF report" button on the verify, history and admin detail pages |
| UC-10 / SRS 6.5: analytics | Dashboard "Verification outcomes" (verdict breakdown, averages, provenance matches) from `verifications/stats`; per-key 30-day chart and verdict breakdown on the API-keys page |
| History date filter | Empty state now names the active date range and offers "Clear filters" |
| Verify options | *Explain the AI decision* (on) and *Keep a thumbnail* (off) |
| Report details | External C2PA credential card, platform attestation, model architecture and threshold |
| Integration docs | Explanations, C2PA, signed PDFs, attestation check (Node), analytics, the new verdict caps |

**Cleanup.** The template leftovers were removed after checking that nothing imports them: mock data (`src/data`), job, invoice, technician and Stripe components, `useJobSocketUpdates`, `subscriptionGuard` and `businessAddress` utilities. The package is now `ztdpp-frontend` 1.0.0 (P-13).

**Verified.** `npm run lint` and `npm run build` pass. The backend's integration suite exercises the same endpoints the dashboard calls. A scripted browser pass (headless Edge, full stack with the real v3 model) checked login, verification of a C2PA-signed AI image (*untrusted*, blocked preview), the AI-explanation tab with the heatmap blocked and revealed, the provenance tab, the signed PDF download and the dashboard, with no console errors. It was run by hand, not in CI.
