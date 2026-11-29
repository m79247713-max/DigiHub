# Session handoff

## Repository and verified build
- Repository: `m79247713-max/DigiHub`.
- Project version: DigiHub 1.0.0; rebuilt from scratch. Previous snapshot is preserved in `archive/pre-rebuild-2026-11-29`.
- Latest fully successful GitHub Actions run: [46284082488](https://github.com/m79247713-max/DigiHub/actions/runs/46284082488).
- Verified commit: `04e392bd2a36999a4748f21d86b1d8ceb16ce64a`.
- CI results: Web typecheck/production build SUCCESS; Android debug build SUCCESS; local Supabase migrations SUCCESS; pgTAP tests PASS (28 assertions).
- CI artifact: `DigiHub-debug-apk`, 9,155,944 bytes, retained for 14 days. Download from the Actions run page above.
- These are compile/build/schema tests, not device runtime or UI automation tests.

## Implemented Android and Web
- Local planner tasks (create/complete/delete).
- Jalali/Gregorian calendar with month navigation and local events.
- Study timer, pause/resume, session history and daily totals.
- Weekly study analytics.
- Notes and revision notebook with review scheduling.
- Personal multiple-choice question bank.
- Timed personal practice exams with saved answers, timer and local result history.
- Local JSON backup/restore, including practice exam state.
- Web-only: Supabase email/password auth UI (inactive until configured), profile/preferences, notifications inbox, approved library viewer, student competition registration, teacher submissions and PDF/image upload, admin review queue, audited role management, audit log viewer and manual support ticket threads.

## Backend foundation
- Nine migrations under `supabase/migrations`.
- Tables/RLS for profiles, role assignments, planner, study sessions, teacher submissions, questions and separate answer keys, exams, attempts and answers, support tickets/replies, student notes, revision items, library resources, competitions/registrations, portfolio, notifications and audit.
- Private `digihub-library` storage bucket with teacher upload and approved-resource read policies.
- New accounts receive a profile and student role.
- Admin role changes use an audited RPC; final administrator cannot be revoked.
- Content approval transitions create audit events.
- Exam attempt status and submission timestamps are server-owned; answers are writable only during active attempts.
- `supabase/bootstrap_admin.sql` explains how the project owner creates the first admin after signup.

## Critical limitations
- No live Supabase project is connected or deployed. Web Auth, admin, teacher, library, support, notifications and competition panels remain inactive until Supabase is connected/configured.
- Android currently uses local persistence; native auth and cloud sync are not yet implemented.
- Exam schema supports secure answer storage/submission, but official exam UI, server-side scoring and full authorization tests are not complete.
- Personal question bank and practice exams are local-only; they are not the secure official exam system.
- Teacher uploads currently support PDF/PNG/JPEG up to 50 MB; content requires admin approval.
- No runtime/UI automation tests have been run.
- Official logo asset is not present in the repository yet; do not redesign or invent a replacement.
- Social/community, educational games, skills courses, advanced counselor/parent functions, full English localization, reminders/recurrence, and marketplace/Phase 3 features remain on the full 36-domain roadmap.

## Next required external input
- Connect the Supabase app/plugin to the user's project so the real database, Auth and Storage can be deployed and tested. Do not request or store service-role keys, database passwords or other privileged secrets in client code.
- The official DigiHub logo source file is needed to integrate the existing logo exactly.

## Engineering rules
- Do not claim deployment, cloud sync, runtime behavior or security testing until actually completed and verified.
- Keep the full 36-domain roadmap; define deadline deliverables separately rather than deleting scope.
- Continue in vertical slices, run CI after each stable batch, and update this handoff with real SHAs and results.
