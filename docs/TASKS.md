# Implementation backlog

## Foundation
- [x] Preserve previous repository state in archive branch.
- [x] Replace default-branch snapshot with clean Android/web/backend foundation.
- [ ] Add Gradle wrapper and run Android debug build.
- [x] Run web production build in CI (GitHub Actions run 46279883238).
- [x] Add Android and web CI workflow.
- [ ] Add design tokens and official DigiHub logo without redesign.
- [ ] Confirm backend project, environments and secret management.

## First vertical slices
- [x] Implement a first local planner task flow in Android (add, complete, delete; SharedPreferences persistence).
- [x] Implement a first local planner task flow in Web (add, complete, delete; browser localStorage persistence).
- [ ] Replace prototype local persistence with tested data layers and shared backend synchronization.
- [x] Add initial shared PostgreSQL schema for profiles, roles, planner, study sessions, teacher review, questions, exams, support and audit.
- [x] Implement first Jalali-calendar month views and local event add/delete in Web and Android (recurrence, reminders and cloud sync remain pending).
- [x] Implement a first Web study timer with local session history and daily total (local-only; backend sync and Android parity remain pending).
- [ ] Implement question taxonomy and teacher content approval workflow.
- [ ] Implement secure exam delivery and server-side scoring.
- [x] Add initial RLS policies, role-check helper and audit table (backend deployment and behavioral authorization tests remain pending).
- [x] Add local Supabase configuration and pgTAP core-schema smoke-test scaffold (not yet executed against a local Supabase stack).

## Quality gates
- [ ] Unit tests for domain rules.
- [ ] Android build and UI smoke tests.
- [x] Configure CI to upload the Android debug APK as a 14-day build artifact (first artifact awaits the next successful run).
- [ ] Web typecheck and production build.
- [ ] Backend authorization/RLS tests.
- [x] Add CI job to apply local Supabase migrations and execute pgTAP schema smoke tests (first run pending).
- [ ] Security review for exams, uploads, social and admin.
- [ ] Release checklist, rollback and migration rehearsal.

All 36 roadmap domains remain in `PRODUCT_REQUIREMENTS.md`; no domain is silently dropped.
