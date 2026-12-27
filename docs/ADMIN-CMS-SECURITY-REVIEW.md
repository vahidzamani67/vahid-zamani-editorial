# Admin CMS Security Review — 27 December 2026

Scope: read-only review of the deployed `vahid-editorial-admin` Worker source snapshot, the Astro `AdminArticle.astro` renderer, and the live admin response headers. No secrets, private content, or D1 records were read. No code, D1 schema, or production setting was changed.

## Verified positive controls
- Admin passwords are salted and hashed with PBKDF2-SHA256; the current code uses 100,000 iterations.
- Session tokens are generated from `crypto.getRandomValues`, stored as SHA-256 hashes in D1, and expire after seven days.
- The admin cookie is `HttpOnly; Secure; SameSite=Lax; Path=/`.
- SQL operations use prepared statements with bound parameters; no string-built SQL injection path was found in the reviewed handlers.
- Initial admin setup requires the `ADMIN_SETUP_KEY` secret and is blocked once an admin account exists.
- Login errors do not distinguish unknown usernames from incorrect passwords.
- The public content endpoint returns only published articles/reports, is read-only, and uses a short public cache. Its wildcard CORS header is limited to this public GET endpoint.
- The live admin HTML response includes `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, and `X-Frame-Options: DENY`.
- The admin list UI escapes dynamic text before its one `innerHTML` rendering path.
- The public `AdminArticle.astro` renderer converts the stored text into structured blocks and renders text nodes/validated links. It does not use `set:html` for article body content. No confirmed stored-XSS path was found in this renderer.

## Findings and recommended actions

### F1 — No login rate limit found in Worker code
Severity: Medium, pending verification of Cloudflare edge protections.

The `/api/login` handler performs a PBKDF2 check but the Worker source contains no login-attempt counter, backoff, or rate-limit logic. The `admin_recovery_attempts` table is used by password recovery, not login; no `admin_login_attempts` table or login limiter was found. Verify whether an account-level/edge rule protects the `workers.dev` admin endpoint. If not, add per-IP and per-username throttling, bounded exponential delay, and alerting without revealing account existence.

### F2 — No Content Security Policy on admin HTML
Severity: Medium.

The live admin response has anti-framing and MIME-sniffing headers but no `Content-Security-Policy` or `Referrer-Policy`. The page currently contains inline CSS and JavaScript. Add a nonce/hash-based CSP (preferably externalize the script/style rather than allowing unrestricted inline code), plus `base-uri 'none'`, `form-action 'self'`, and `frame-ancestors 'none'`. Add a strict referrer policy.

### F3 — D1 audit-log table is not written by the current Worker
Severity: Medium for future CRM/multi-user operations.

The live schema includes `admin_audit_log`, but the reviewed Worker source has no reference to that table. Add append-only audit events for login success/failure, recovery, create/update/publish/unpublish/delete, and role/permission changes. Do not log passwords, recovery tokens, session tokens, or full private content.

### F4 — Password KDF work factor should be reviewed
Severity: Low/Medium.

The current PBKDF2-SHA256 iteration count is 100,000. Benchmark a higher current work factor or a supported memory-hard alternative against Workers CPU limits. Store algorithm/version/iteration metadata and rehash on successful login so existing accounts can migrate safely. Do not change the live hash format without a tested migration.

### F5 — Current content rendering is safe, but Rich Text must remain structured
Severity: Preventive control; no current raw-HTML injection confirmed.

The Worker `clean()` helper trims and length-limits strings; it is not an HTML sanitizer. This is currently mitigated because `AdminArticle.astro` parses text and renders text nodes, not raw HTML. Preserve this boundary. For the requested Rich Text editor, store a validated JSON block schema (paragraph, heading, marks, lists, quote, link, table) and render allowed nodes only. Reject arbitrary HTML, script URLs, event attributes, embedded objects, and unsupported block types. Add XSS regression tests for Persian/English content and translated blocks.

### F6 — Session lifecycle and recovery UX
Severity: Low/Medium.

The session cookie is appropriately HttpOnly/Secure/SameSite=Lax and sessions expire after seven days. Consider an idle timeout, session rotation/revocation after password recovery, and a visible session-revocation action. Current admin recovery uses a one-time recovery token, not email; the planned email-verification/password-reset flow for site learners must be designed separately from this single-admin mechanism.

## CMS implementation gates
1. Confirm or add login rate limiting before introducing more admin users or CRM access.
2. Add CSP and audit-log writes before the CMS gains more privileged operations.
3. Implement rich text as structured blocks with strict schema validation and escaped rendering; never store or render arbitrary HTML.
4. Add automated tests for login throttling, session expiry/revocation, CSRF assumptions, URL validation, and XSS payloads.
5. Test all schema and Worker changes against a non-production D1 database before applying migrations or uploading a new production Worker.
6. Keep the existing public GET endpoint limited to published content; drafts, recovery data, sessions, and audit details must never be exposed.

## Decision
The existing CMS has several good baseline controls and no confirmed XSS issue in its current article renderer. Before multi-user accounts/CRM and the Rich Text editor are implemented, close or explicitly accept F1–F4 and preserve the structured-rendering boundary in F5. This review is documentation only; the live Worker and database remain unchanged.