# Architecture baseline

## Clients
- Android: Kotlin, Jetpack Compose and native platform integrations.
- Web: React, TypeScript and Vite; responsive browser application.
- Backend: PostgreSQL-centered service with authentication, object storage and server-side authorization. Supabase is a candidate; production project and policies must be confirmed before secrets or migrations are added.

## Boundaries
- No privileged secrets in client bundles.
- Exam answer keys, unreleased questions, role grants and admin operations remain server-controlled.
- Shared domain concepts and API contracts are documented independently of UI.
- Local persistence supports offline-aware student workflows; sync must be idempotent and conflict-aware.
- Admin and teacher portals use least-privilege server authorization.
- No AI SDKs, LLM endpoints, generative recommendations or AI moderation.

## Modules
Identity/access; student profile/preferences; planner/reminders; study sessions/analytics; question bank/exam delivery; library/files; competitions/opportunities; social/community/moderation; teacher workspace; admin/support; notifications/synchronization.

## Security
Use server-side authorization and row-level security, validate privileged operations, protect file access, audit administrative changes, rate-limit abuse, and define age-appropriate privacy/consent before enabling social features or collecting sensitive data.

## Delivery
Ship tested vertical slices with acceptance criteria. Keep Android and web native to their platforms while sharing backend contracts and domain rules.
