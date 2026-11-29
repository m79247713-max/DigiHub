# Architecture — DigiHub

## Initial direction
- Web: React + TypeScript + Vite.
- Android: native Kotlin + Jetpack Compose (separate application, not WebView).
- Backend direction: PostgreSQL with Supabase as a candidate for managed database, authentication and object storage. No project credentials or secrets are committed. Hosting, legal/privacy fit, pricing and data-region constraints must be validated before production selection.
- Shared API/data contracts should be documented and versioned; clients must not duplicate business rules.
- Admin web panel belongs in the same product architecture with separately authorized routes and server-enforced permissions.

## High-level boundaries
1. Presentation: web, Android and admin experiences.
2. Application services: exam delivery, planner, library, study sessions, competitions, support and content workflows.
3. Domain: users/roles, exam attempts, questions, study events, calendar items, files, competitions and moderation state.
4. Infrastructure: database, authentication, file storage, notifications, audit events and sync.

## Security principles
- Enforce authorization on the server/database, not only by hiding UI controls.
- Use least-privilege role policies and audit sensitive admin actions.
- Never put service-role keys, private signing keys or admin credentials in client apps.
- Keep unpublished exams and answer keys inaccessible to students until release rules allow them.
- Define consent, privacy, retention, deletion, reporting and moderation flows before enabling social features for minors.
- Do not log passwords, tokens, private messages or exam answers unnecessarily.

## Offline and synchronization
- Identify which features must work offline and which require server validation.
- Use stable IDs, idempotent writes, explicit conflict policies and observable sync state.
- Exam delivery must define whether offline attempts are allowed; do not assume offline exam security.
- Local alarms and timers should not depend on continuous network access.

## Quality gates
- Unit tests for domain rules and scoring.
- Integration tests for database policies and service boundaries.
- UI tests for core flows, RTL and accessibility.
- Build verification for each platform in CI.
- No feature is marked complete until its acceptance criteria and tests pass.

## Current limitation
The repository has been initialized through GitHub. A successful commit does not mean the project has been compiled or run. Build/test status must be recorded only after an actual build environment executes the commands.
