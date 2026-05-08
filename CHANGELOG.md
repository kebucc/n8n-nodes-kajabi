# Changelog

All notable changes to `@keibux/n8n-nodes-kajabi`.

## [2.0.1] — 2026-05-08

### Changed
- **Rebrand**: package renamed from `@bubotek/n8n-nodes-kajabi` to `@keibux/n8n-nodes-kajabi` (npm) and GitHub repo migrated from `bubotek/n8n-nodes-kajabi` to `kebucc/n8n-nodes-kajabi`. The `@bubotek` package on npm and the `bubotek` GitHub repo have been removed.
- **Migration for existing users**: uninstall `@bubotek/n8n-nodes-kajabi` and install `@keibux/n8n-nodes-kajabi`. Workflows that contain Kajabi nodes will need each node's `type` field updated from `@bubotek/n8n-nodes-kajabi.<name>` to `@keibux/n8n-nodes-kajabi.<name>` (export workflow JSON, find-replace, re-import). Credentials must be recreated.

## [2.0.0] — 2026-05-05

**Major release.** This release was originally numbered `1.4.0` but contains user-visible behavior changes that warrant a major version bump under SemVer. See the **Migration Guide from 1.1.3** at the bottom of this entry.

Audit-driven release: fixes critical body-construction bugs, triples webhook event coverage, adds 9 new resources (commerce + meta), and hardens security after a 6-agent deep review.

### Fixed (P0 critical bugs)
- **Body JSON:API construction** in 7 relationship operations (Contact `addTags`/`removeTags`/`grantOffers`/`revokeOffers` + Customer `grantOffers`/`replaceOffers`/`revokeOffers`). Previously the operations sent empty bodies → 400/422. Now `preSend` hooks build proper `{data:[{id,type:"..."}]}` payloads.
- **Meta key `send_customer_welcome_email`** — was incorrectly named `suppress_welcome_email` with inverted semantics. Now matches Kajabi spec; default is `true` (send the email).
- **Payout `filter[site_id]`** is now a required top-level field (Kajabi rejects the request without it).
- **Form `Name` is now required** at the top level (previously optional inside additionalFields, but Kajabi requires it).
- **Filter operator suffixes** corrected from `_contains` to `_cont` (Ransack convention used by Kajabi). Adds `phone_number_cont` filter.
- **Form Submit endpoint** corrected from `POST /v1/forms/{id}/submissions` to `POST /v1/forms/{id}/submit` (verified against the official Kajabi OpenAPI spec). The previous path returned 404.
- **Credentials** — fixed malformed `documentationUrl`, switched icon ref from missing `kajabi.svg` to `kajabi.png`, removed redundant `authenticate` block on the OAuth2 credential.
- **Logos** updated to the new high-resolution `kajabi.png` (92 KB, 16-bit RGBA) on all three nodes.

### Added (new resources — Sprint 3)
- **Site** (list/get) — for resolving `site_id`.
- **Product** (list/get) — completes the Offer/Course/Product triangle.
- **Purchase** (list/get + `cancelSubscription` / `deactivate` / `reactivate`) — full subscription lifecycle.
- **Order** (list/get) — commerce orders.
- **Order Item** (list/get) — order line items.
- **Transaction** (list/get) — payment reconciliation, refunds.
- **Webhook** (full CRUD on `/v1/hooks`) — programmatic webhook management.
- **Custom Field** (list/get) — schema discovery for dynamic field mapping.
- **User → Get API Version** — `/v1/version` for healthchecks.

### Added (new operations on existing resources)
- **Contact** — `replaceTags`, `replaceOffers`, `listTags`.
- **Contact Note** — full CRUD (`create`, `get`, `update`, `delete`); previously only `getAll`.

### Added (Kajabi Trigger — webhook events)
Tripled coverage from 2 → 6 auto-registered events:
- `tagAdded` *(existing)*
- `tagRemoved` *(existing)*
- `formSubmission` — was manual-setup only
- `purchase` — new
- `paymentSucceeded` — new
- `orderCreated` — new

Each event accepts an optional resource-ID filter (Tag ID / Form ID / Offer ID) for noise reduction.

### Added (Kajabi Trigger — security)
- **Shared Secret** option — validates `X-Kajabi-Token` header or `?token=` query against a configured value (timing-safe compare). Defense-in-depth since Kajabi does not officially sign webhooks.
- **Allowed IPs** option — comma-separated IP/CIDR prefix allowlist.
- `checkExists` now paginates through up to 50 pages of hooks (was: only first page → false negatives at >100 hooks per event).
- `delete` now distinguishes 404 (already gone, OK) from other errors (rethrows) — no more orphaned hooks.

### Added (Kajabi Contact Trigger fixes)
- New **Trigger On Existing Items** option (default `false`). First poll now seeds the cursor without emitting; previously it dropped the first batch silently.
- Cursor filter changed from `_gt` to `_gte` with **ID dedup** (last 200 IDs cached) — no more lost contacts that share the cursor timestamp.
- New **Site ID Filter** option (defaults to credential `siteId`) for multi-site safety.

### Added (JSON:API query power)
A new shared `descriptions/SharedFields.ts` module exposes factory builders for all `Get Many` operations:
- **Return All** toggle with declarative pagination via `links.next`.
- **Sort** field — multi-column with `-` prefix for descending.
- **Sparse Fields** field — `fields[<type>]=field1,field2`.
- **Include** field — eager-load relationships into the response.

### Added (Customer filters)
`last_request_at_gt/lt`, `bounced_email_broadcast_id`, `clicked_email_broadcast_id`, `opened_email_broadcast_id`, `sign_in_count_gt/lt`, `created_in_last`, `joined_in_last`, `name_cont`, `email_cont`.

### Changed
- All `Site ID` filter fields now default to `={{$credentials.siteId}}` for multi-site safety.
- `package.json` `peerDependencies.n8n-workflow` raised from `*` to `>=1.83.0` (mitigates dev-chain CVEs).
- `gulp` bumped from `^4.0.2` to `^5.0.0` (closes 8 high-severity dev-chain CVEs in `chokidar`/`braces`/`micromatch`/`picomatch`/`minimatch`).
- KajabiTrigger flatten separator changed from `_` to `.` to avoid collisions on nested attribute keys.

### Internal
- Added `descriptions/SharedFields.ts` with `buildPaginationFields`, `buildSortField`, `buildSparseFieldsField`, `buildIncludeField`, `jsonApiPagination`.
- All 19 description files refactored to use the shared builders.
- Per-operation `validate*Id` `preSend` hooks prevent malformed URLs (e.g. `/v1/contacts/`) from being sent when an ID is empty.
- Per-operation `returnSuccessOnNoContent` `postReceive` hook returns a `{success: true}` object for 204 responses (DELETE relationship endpoints).

### Removed
- `nodes/Kajabi/GenericFunctions.ts` — was dead code (0 imports). The new declarative `preSend`/`postReceive` hooks supersede the old programmatic helpers (`kajabiApiRequest`, `kajabiApiRequestAllItems`, `formatTagsForJsonApi`, `formatOffersForJsonApi`, `flattenJsonApiResponse`, `buildJsonApiBody`, `handleKajabiError`).
- Unused `createHmac` import in KajabiTrigger (placeholder for future signature support; reintroduce when actually used).

### Hardened (post-review)
Following 6 parallel deep-review agents (declarative API conformance, security, JSON:API protocol, UX, Kajabi OpenAPI verification, code review):

**Security**
- **CIDR matching rewritten** with proper bitmask arithmetic. Previous implementation silently miscomputed every prefix other than `/24`. IPv6 explicitly unsupported.
- **`::ffff:` IPv6-mapped IPv4 normalization** in `resolveClientIp` — Node sockets bound to IPv6 deliver IPv4 clients as `::ffff:1.2.3.4`; without normalization the allowlist would silently reject every legitimate request.
- **`X-Forwarded-For` is now opt-in** via the new `Trust X-Forwarded-For` option (default `false`). Honoring XFF unconditionally is spoofable when n8n is exposed directly. Enable only behind a trusted reverse proxy.
- **Prototype pollution guard** in `flattenObject` (both KajabiTrigger and KajabiContactTrigger): `__proto__` / `constructor` / `prototype` keys are skipped, results are built on `Object.create(null)`.
- **Recursion depth cap (64)** in `flattenObject` defeats stack-overflow DoS via crafted deeply-nested payloads.
- **JSON shape assertion** before flattening webhook bodies — primitive/array bodies skip the recursion path.
- **Numeric ID validation** in every `validate*Id` `preSend` (`/^[0-9]+$/`). Prevents path traversal like `contactId="123/relationships/..."` and produces a clean `NodeOperationError` instead of a confusing 4xx.
- **`peerDependencies.n8n-workflow`** capped to `>=1.83.0 <2.0.0` (was `*`). Prevents future n8n majors from silently breaking the package.

**JSON:API protocol**
- **Pagination `maxRequests: 1000`** safety cap added to `jsonApiPagination` — defends against runaway loops if upstream returns a self-referential `links.next`.
- **`links.next === ""` edge case** handled — the `continue` predicate now requires a non-empty string URL, not just `!= null`.
- **Payout date filters** (`filter[start_date]`, `filter[end_date]`) now strip the time portion to match Kajabi's `YYYY-MM-DD` requirement (was sending ISO-with-ms which Kajabi rejects).

**UX**
- **Filter dropdowns** with stringified booleans (`subscribed`, `published`, `archived`, `paymentType`, `state`, `action`, `publishStatusEq`, payout `status`) now include an `Any` option as default. Previously, opening the filter collection silently restricted results to one half of the dataset.
- **Trigger notice for `formSubmission`** warning users to remove any manual webhook URL from Kajabi form settings before activation, to avoid double-fire.

**Internal hygiene**
- **`page[size]=100` forced** when `Return All` is enabled. Previously the first request omitted `page[size]`, so Kajabi's default (≈25) was used → 4× more HTTP round-trips than necessary.
- **Polling dedup ring resized** from a fixed 200 entries to `max(200, pageSize × 3)` — prevents rare duplicate emissions on high-volume sites.
- **`NodeOperationError` everywhere** in `preSend` validators and body builders. Previously `throw new Error(...)` produced opaque red errors without node context.
- Type cast `as unknown as IDataObject` in KajabiContactTrigger replaced with structural spread.

---

## Migration Guide from 1.1.3 → 2.0.0

### ⚠️ Required action BEFORE upgrade

1. **Snapshot your workflows** (Settings → Backup) — n8n cannot auto-migrate schema-renamed parameters.
2. **List existing manual webhooks in Kajabi** that point at this n8n instance:
   ```
   GET https://api.kajabi.com/v1/hooks?filter[event_eq]=form_submission&filter[target_url_cont]=<your-n8n-domain>
   ```
   Delete any that point at form-submission triggers — `2.0.0` auto-registers replacements and you'll otherwise receive every event twice.

### ⚠️ Required action AFTER upgrade

| What changed | Where | Migration step |
|---|---|---|
| Filter parameters renamed: `email_contains` → `email_cont`, `name_contains` → `name_cont` | Contact / Customer "Get Many" nodes | Open Filters collection, re-enter the value (saved value was dropped during schema migration). |
| `Suppress Welcome Email` flag removed; replaced by `Send Customer Welcome Email` (default `true`) — **inverted semantics** | Contact / Customer "Grant Offers" nodes | If you previously suppressed welcome emails, open Options and explicitly set `Send Customer Welcome Email = false`. **Failure to update will start emailing your contacts.** |
| Trigger flatten separator `_` → `.` | Downstream expressions referencing `Kajabi Trigger` output | Replace `$json.data_attributes_email` with `$json["data.attributes.email"]`, or disable Flatten Response. |
| `formSubmission` event auto-registers (was manual setup) | Kajabi Trigger | Remove any manually-pasted webhook URL from Kajabi form settings (see step 2 above). |
| Contact Trigger no longer emits historical items on first poll | Kajabi Contact Trigger | Toggle `Trigger On Existing Items = true` if you depend on backfill, then disable after the first run. |
| `subscribed` / `published` / `state` / `paymentType` / `archived` / `publishStatusEq` filter defaults changed to "Any" | All Get Many nodes with these filters | If you depended on a specific value, re-open each filter and set it explicitly. |
| Page size default = 50, "Return All" toggle available | All Get Many | If your workflow depended on Kajabi's old default (~25), set Limit explicitly. For full datasets, enable Return All. |
| Form Submit endpoint corrected `/v1/forms/{id}/submissions` → `/v1/forms/{id}/submit` | Form Submit operation | Native operation works; if you had an HTTP Request fallback, replace it with the native operation. |
| Form Submit `Name` hoisted to top-level required | Form Submit | Re-enter Name at the top level (was inside Additional Fields, where it was silently ignored). |
| Payout requires Site ID | Payout Get Many | Site ID auto-fills from credential; verify credential has it set. |
| Trigger requires `Site ID` in credential to auto-register | All triggers (`tagAdded`/`tagRemoved`/`formSubmission`/`purchase`/`paymentSucceeded`/`orderCreated`) | Edit Kajabi credential, fill Site ID. Activation throws otherwise. |
| IDs (contactId, customerId, noteId, purchaseId, webhookId) must be **numeric** | All operations with an ID parameter | Strings like `123/foo` or `abc` now produce a clean validation error before the request leaves n8n. |

### Verifying the migration

- Run a `Contact › Get Many` with `Subscribed = Any` and confirm both subscribed and unsubscribed contacts appear.
- Manually submit a Kajabi form and confirm the Trigger fires **exactly once**, not twice.
- Grant a test offer with `Send Customer Welcome Email = false` and verify no welcome email is sent.
- If you use the IP allowlist behind a reverse proxy: enable `Trust X-Forwarded-For` in the Trigger options.

## [1.1.3] — earlier release
Initial public release. See git history.
