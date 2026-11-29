# Session handoff

## Current state
- Clean rebuild committed to `main`; prior snapshot is preserved in `archive/pre-rebuild-2026-11-29`.
- Android now has a basic local planner: add, complete and delete tasks, persisted with SharedPreferences.
- Web now has a responsive local planner: add, complete and delete tasks, persisted in browser localStorage.
- Web now has a local study desk timer, session history and daily study total; CI passed.
- Web now has local notes and a revision notebook with search, create and delete; Web typecheck/production build passed.
- Web now has a Jalali calendar with Persian month navigation and local event add/delete; the Web CI jobs passed for the calendar changes.
- Android now includes a local study timer, pause/resume, saved session history and daily total; the Android CI build passed.
- Android and Web now both have a local Jalali month calendar with month navigation and event add/delete.
- Android and Web now both have local notes and a revision notebook with create, delete and review scheduling; Android build validation is pending.
- GitHub Actions run 46279883238 completed successfully: web production build and Android debug build both passed.
- Added Supabase/PostgreSQL migrations for profiles, roles, planner, study sessions, teacher submissions, separated question answer keys, exams, attempts, answer persistence/submission, manual support, audit, student notes, revision items, library catalogue, competitions/registrations, portfolio and notifications.
- RLS is enabled on all created tables; teacher publishing is approval-gated, exam answers are restricted to active attempts, and attempt status/score fields are server-owned.
- Corrected the PL/pgSQL trigger function dollar-quoting and added `supabase/config.toml` plus a pgTAP schema smoke-test scaffold.
- CI starts a local Supabase stack, applies migrations and runs pgTAP schema smoke tests; an initial port collision was fixed by isolating local ports, and the next run is being validated.
- The migrations have NOT been applied to a live Supabase project; no backend is deployed. Web Supabase Auth UI/client is present but inactive until environment variables are configured.
- CI built Android successfully for earlier calendar and study-desk commits. New Android notes/revision changes are awaiting CI validation. CI uploads debug APK artifacts for successful builds. No runtime/UI tests have been run.

## Product constraints
- DigiHub 1.0.0; all 36 domains retained.
- Native Android + responsive web + shared backend.
- No AI/LLM features in the product.
- Central admin architecture, protected exams, teacher approval, manual support, offline-aware workflows, Persian/English and Jalali/Gregorian.

## Next exact tasks
1. Confirm CI run and fix any build failures.
2. Verify the Android study desk CI run, then add Gradle wrapper for reproducible local Android builds.
3. Replace prototype local persistence with structured repositories and tests.
4. Design shared planner API/schema and connect Android/Web to backend.
5. Verify Android calendar and database CI; then implement recurrence and reminders on both platforms.
6. Add the official logo asset when available; do not redesign it.

Record actual commit SHAs, changed files, tests and results after each meaningful implementation. Never claim an unrun test passed.
