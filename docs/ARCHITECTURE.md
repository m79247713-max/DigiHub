# DigiHub architecture — implementation baseline

## Clients and backend

- Android: Kotlin, Jetpack Compose, native Android APIs and WorkManager.
- Web: React, TypeScript and Vite.
- Backend: configured Supabase project using PostgreSQL, Auth, Storage, Row Level Security and versioned SQL migrations.
- Product scope: see `PRODUCT_REQUIREMENTS.md`; all 36 domains remain in the roadmap.

## Implemented integration boundaries

- Client applications use only the public publishable key. Privileged database operations remain behind narrowly scoped database functions and authorization checks.
- Exam answer keys and unreleased content must remain server-side and inaccessible to student roles.
- Teacher-submitted resources and questions require review before publication.
- Administrative role changes are performed through an audited server-side operation; the final administrator cannot be revoked.
- Private library objects are accessed through authorized, short-lived links.
- Support is ticket-based and manually answered; no AI support or direct untracked admin messaging.
- No AI SDKs, LLM endpoints, generative recommendations or AI moderation are included in the product.

## Current synchronization boundary

The current Android and web clients synchronize planner tasks, calendar events and study sessions. Android uses encrypted local token storage and WorkManager retries; web stores local-first data in browser storage. Other modules must be treated as local-only or module-specific until their own sync contract is implemented and tested.

The current merge behavior uses `updated_at` timestamp arbitration for planner tasks and calendar events on both clients; study sessions are deduplicated by ID. This is a limited last-write-wins policy, not a complete conflict-resolution protocol: there is no universal revision counter, user-visible conflict workflow, or sync contract for the other modules. Web and Android queue local hard deletions and retry them on authenticated sync. These queues do not yet provide server-side deletion tombstones, so a different device holding an old offline copy could re-upload a deleted item. That edge case remains open.

## Security and privacy

- Enforce Row Level Security on user-owned data and least-privilege role policies.
- Keep privileged functions in the non-exposed `private` schema and expose only constrained wrappers where required.
- Validate caller identity inside privileged functions; never trust client-supplied user IDs alone.
- Keep answer keys, role grants and admin operations server-controlled.
- Audit administrative changes and protect private file access.
- Define age-appropriate privacy, consent, reporting and human moderation before enabling social features or collecting sensitive data.
- Never commit service-role keys, database passwords, signing keys or other privileged credentials.

## Verification and release

GitHub Actions currently runs:
1. Web TypeScript typecheck and production build.
2. Android debug APK compilation and artifact upload.
3. Local Supabase migrations and pgTAP schema tests.

These gates do not prove physical-device behavior. Release acceptance still requires Android device tests (including offline/online transitions, session refresh, background sync, calendar correctness and alarm/notification behavior), browser tests, cross-device sync tests, authorization tests using real authenticated sessions, and a signed release build. Keep the debug APK clearly distinguished from a production release.

Ship tested vertical slices with explicit acceptance criteria. Keep Android and web native to their platforms while sharing backend contracts and domain rules.


## Approved target architecture additions (design requirements; not all implemented)

### Product composition
The target product is a complete student ecosystem with a powerful educational core. The eight cross-domain subsystems are Exam Center, Learning Engine, Scientific Community, Skills & Projects, Opportunities, Marketplace, Academic Intelligence and Control Center. They are logical bounded contexts over shared identity, content, notification, search, audit and data services—not eight independent applications. Preserve the 36-domain scope in `PRODUCT_REQUIREMENTS.md`.

### Identity and authentication
- Supabase Auth remains the identity provider. Support passwordless email OTP and phone/SMS OTP, while maintaining compatibility for existing email/password accounts until verified migration is complete.
- The client requests and verifies OTP using Supabase Auth APIs; it never generates or validates codes locally.
- Production email delivery requires custom SMTP or a Send Email Auth Hook and verified sending-domain configuration. Built-in Supabase SMTP is development/testing only.
- Phone delivery uses a configured SMS provider or the Supabase Send SMS Auth Hook for a regional provider. Provider API keys and webhook secrets are server-side secrets only.
- Keep delivery provider abstracted behind Auth configuration/hooks so the app does not depend on a single SMS vendor. Add delivery fallback, throttling and observable failure states.
- Target six-digit OTPs with a configurable short expiry (initial target five minutes), resend cooldown, attempt caps, per-account/IP/device rate limits, CAPTCHA/risk controls and generic responses that prevent account enumeration.
- OTPs must not appear in app tables, logs, telemetry, URLs or crash reports. Development test numbers/codes must never ship to production.
- Profile completion follows successful verification. Collect minimal data; keep phone/email private; make optional profile fields optional. Apply age-appropriate consent and guardian workflows where required by jurisdiction.
- Support linking a second verified contact, secure contact changes, session/device management, recovery and account deletion. Never silently create duplicate accounts when linking identities.
- Authentication messages are transactional security messages and must be separated from marketing/announcement channels.

### Shared platform services
- Define versioned API contracts, domain events, idempotency keys and scoped service credentials for cross-module workflows and future integrations.
- Build permission-aware global search; content provenance/versioning; notification preferences and delivery status; user data export/restore/deletion; accessibility; observability; backup/disaster recovery; incident handling; staged rollout and rollback.
- Keep role, qualification, membership and identity as separate concepts. A user can hold multiple scoped roles; authorization remains server-side and audited.
- Community, marketplace and opportunity discovery must enforce privacy and age-appropriate trust/safety controls before public launch.
- All wellbeing features are optional, private by default, data-minimizing and informational rather than diagnostic.

### Current implementation boundary
These are target-state requirements, not claims of completed implementation. Current OTP provider configuration, production email delivery, regional SMS delivery, account linking, guardian consent, full global search, complete offline sync, and cross-platform parity require separate implementation and verification.


## Google sign-in implementation status

The web account panel supports Google OAuth through Supabase Auth and returns users to the current web origin. The native Android app launches the Supabase Google OAuth flow in the external browser, receives `app.digihub://login-callback`, and exchanges the one-time code using PKCE; the verifier is stored in the Android-Keystore-backed encrypted token store. Google provider credentials and web/Android redirect allow-list entries must still be configured in the Supabase and Google Cloud dashboards before either flow can succeed. The OAuth client secret belongs only in Supabase provider settings. See `AUTH_GOOGLE_SETUP.md` for setup and testing.
