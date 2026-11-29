# Implementation backlog

## Foundation
- [x] Preserve previous repository state in archive branch.
- [x] Replace default-branch snapshot with clean Android/web/backend foundation.
- [ ] Add Gradle wrapper and run Android debug build.
- [x] Run web production build in CI (GitHub Actions run 46279883238).
- [x] Add Android and web CI workflow.
- [ ] Add design tokens and official DigiHub logo without redesign.
- [ ] Confirm backend project, environments and secret management.
- [x] Add Web Supabase Auth UI and environment-based client; live project credentials are still required.
- [x] Add environment-configured Supabase JS client and email/password auth UI (requires a real project URL and public anon key to activate).

## First vertical slices
- [x] Implement a first local planner task flow in Android (add, complete, delete; SharedPreferences persistence).
- [x] Implement a first local planner task flow in Web (add, complete, delete; browser localStorage persistence).
- [ ] Replace prototype local persistence with tested data layers and shared backend synchronization.
- [x] Add local notes, revision notebook and personal multiple-choice question bank in Web and Android.
- [x] Add local JSON backup/restore in Web and Android.
- [x] Add Web workspace navigation, role-gated teacher submissions, admin review queue, admin user/role management and manual support ticket threads.
- [x] Add shared PostgreSQL schema for profiles, roles, planner, study sessions, teacher review, question bank, secure exam attempts/answers, support, notes, revision, library catalogue, competitions, portfolio, notifications and audit.
- [x] Implement Jalali and Gregorian month views with local event add/delete in Web and Android (recurrence, reminders and cloud sync remain pending).
- [x] Implement local study timer and session history in Web and Android (background-safe timing and cloud sync remain pending).
- [x] Add secure exam answer persistence and submission lifecycle to the database schema; server-side scoring and full exam UI remain pending.
- [x] Add student notes, revision items, library catalogue, competitions, registrations, portfolio and notification schema with RLS.
- [x] Implement local notes and revision notebook CRUD in Android and Web.
- [ ] Implement question taxonomy and teacher content approval workflow.
- [ ] Implement complete exam-taking UI, trusted server-side scoring and authorization tests.
- [x] Add initial RLS policies, role-check helper and audit table (backend deployment and behavioral authorization tests remain pending).
- [x] Add local Supabase configuration and pgTAP schema smoke tests (execution status is tracked by CI).

## Quality gates
- [ ] Unit tests for domain rules.
- [ ] Android build and UI smoke tests (latest question-bank build passed in run 46282319795; later backup/calendar updates await current CI).
- [x] Configure CI to upload the Android debug APK as a 14-day build artifact (first artifact awaits the next successful run).
- [x] Web typecheck and production build (multiple recent runs passed).
- [ ] Behavioral authorization/RLS tests (pgTAP currently verifies schema objects and selected triggers).
- [x] Add CI job to apply local Supabase migrations and execute pgTAP schema tests (latest migrations include support conversations, audited role management and review-transition audit; current run pending).
- [ ] Security review for exams, uploads, social and admin.
- [ ] Release checklist, rollback and migration rehearsal.

All 36 roadmap domains remain in `PRODUCT_REQUIREMENTS.md`; no domain is silently dropped.
