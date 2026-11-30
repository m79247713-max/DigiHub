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
