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
- Live Supabase project is connected. Web Auth and selected cloud workflows are enabled; not every server-backed module has complete Android/Web runtime coverage.
- Android native email/password auth, encrypted token storage, and cloud sync for tasks, calendar events and study sessions are implemented. Device runtime and cross-device behavior still need testing.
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

## Live Supabase and client integration update (2026-11-29)
- Live Supabase project: `cxhoyoeqmgnbsbpnkqsc`, URL `https://cxhoyoeqmgnbsbpnkqsc.supabase.co`.
- Applied DigiHub migrations to the live project. Existing Auth account preserved; its existing admin role transferred to `public.user_roles`.
- Legacy profiles/support tables were retained under the private schema, not dropped.
- Live database verification: 21 public application tables, RLS enabled on all 21, zero anonymous table grants, one Auth user, one profile, one admin role. The existing account resolves as admin; a random user does not.
- Public client uses the project's publishable key only. No secret/service-role key is embedded in the clients or repository.
- Web client now has a project URL/key fallback and authenticated cloud sync for planner tasks, calendar events and study sessions. Upserts and planner deletions are sent to the owner-scoped RLS tables.
- Android now has native email/password sign-in/sign-up, session restore/refresh and sign-out through Supabase Auth REST endpoints.
- Android now uploads/merges planner tasks and study sessions with owner-scoped RLS. Calendar events remain local-only; task deletion tombstones and continuous background/offline retry are not yet implemented. This first sync pass is not yet runtime-verified.
- Latest Android sync code commits: `d1ee15203111cf1258a7f782be283592716a8100` (MainActivity integration) and `21fd3e2046a5dac49dab9b2959f00f0b3e63e887` (JSON array import). GitHub combined commit status currently returns no statuses; no passing build has been confirmed for these commits.
- Remaining live security advisor findings include three authenticated SECURITY DEFINER RPC warnings and disabled leaked-password protection. These require review/configuration; do not describe the project as fully security-audited.
- Official logo asset remains absent from the repository.


## Android cloud sync implementation update (2026-11-29)
- Added UUID identities to locally stored planner tasks and study sessions while retaining compatibility with old local JSON records (IDs are generated when older records are loaded).
- Added authenticated PostgREST upsert/read/merge for `planner_entries` and `study_sessions`; owner ID is taken from the authenticated session and server-side RLS remains the authorization boundary.
- Sync merges remote rows into local rows and persists the merged result, preserving local records if the network call fails.
- Scope is intentionally limited: calendar events are not yet synced; local task deletion is not yet propagated as a cloud tombstone; there is no periodic/background retry or conflict-resolution UI.
- No real Android login/sync session or emulator test was run. Latest GitHub commit status endpoint returned an empty statuses array, so CI is unverified.
- Android access/refresh tokens now use an AES-GCM key held by Android Keystore, with one-time migration from the previous plaintext preference file. This has not yet been device-tested.

- Latest security-storage commits: `324cae7a023235eec72ddda2f49c5786a8dc407a` (Keystore store), `1c4934f3e69da9897aa0a790b87317bc1a691c15` (Supabase integration), `732ccb94154a3437feed06ba932d5812fc33032b` (sign-out fix), `565912c848401955c425ca44be22bc6102391347` (legacy token migration).

## Android cloud sync follow-up (2026-11-29)
- Android calendar events now sync through owner-scoped planner_entries using details.kind=calendar_event and ISO Gregorian date metadata compatible with Web.
- Android planner and calendar deletions are queued locally as tombstones and applied on the next successful authenticated sync; direct online deletion is also attempted.
- Android sync filters calendar-event records out of the task list.
- Android study sessions now use the database-supported focus session kind.
- Android sign-in password field masks its text.
- Latest code commits: 2e3c5781b0064555dec6e43ed56e3f55617edc8a (calendar API), 750f43354b650976960624fd066657c46b51fe71 (calendar UI), db6c54482e0bef716a65a6d8d87da6bd2c7ac873 (wire UI), 9043d3d359253f11d7dc32944be4ce3106c94e2e (deletion processing), 399ab778fdac31644271441283d55758ed42e72a (calendar tombstones), 8d7961bd56dccee8a07d4520c70309e9bdc77667 (filter event rows), dc7f3488fb061368b7a2e39642149e275eb3e2cc (valid session kind), c3c72e801625b99a69f525b34c47b965244e6e26 (password masking).
- CI has repeatedly been cancelled by rapid successive pushes. A fresh run for the final commit must finish before treating the APK as verified.
- Remaining limitations: retry currently occurs at authenticated app startup/session change rather than a persistent WorkManager schedule; sync is merge-by-ID, not a timestamp-based conflict resolver; runtime cross-device tests remain outstanding.

## Verified Android sync milestone (2026-11-29)
- Successful CI run: https://github.com/m79247713-max/DigiHub/actions/runs/46293464093
- Verified commit: `fb864bd2808572c82035613a587f59ca5ae1dcfe`.
- CI results: Web production build SUCCESS; Android `:apps:android:assembleDebug` SUCCESS; clean local Supabase migration startup SUCCESS; pgTAP database tests SUCCESS.
- Debug artifact: `DigiHub-debug-apk`, 9,191,601 bytes, SHA-256 `d1b6c21499e7ffcdb675f8511ff5339c10c457607b1206bb3d64a3c140c6c1b1`, expires 2026-12-13.
- Android now supports account auth, encrypted token storage, initial cloud merge for tasks/calendar/study sessions, and queued deletion tombstones for tasks/calendar. Calendar event metadata is shared with the Web client.
- Fixed two Kotlin compile errors (explicit returns in REST array readers), a database enum mismatch for session_kind, calendar/task record mixing, and made the legacy archive migration safe on clean local databases.
- The CI result verifies compilation and schema tests only. No emulator, physical-device login, live cross-device synchronization, accessibility, or release-signing test has been performed.


## Web educational template milestone (2026-12-03)
- Added `apps/web/src/TemplateStudio.tsx` to the Web client.
- The studio uses the existing DigiHub logo asset embedded in `apps/web/src/digihubLogo.ts`; it does not redesign the logo.
- Light and dark themes share the same page structure. The preview contains a cover and an internal page.
- Content can be loaded from local notes (`digihub.notes.v1`), the personal question bank (`digihub.personal-question-bank.v1`), and the mistake notebook (`digihub.mistakes.v1`), then edited before export.
- PDF is produced through the browser print dialog ("Save as PDF"). PowerPoint export uses PptxGenJS and creates an editable two-slide presentation.
- Android parity for the template studio is not implemented yet. Long-content pagination and multi-page exports are now implemented in the Web preview/PDF and PowerPoint outputs.
- Successful CI run: https://github.com/m79247713-max/DigiHub/actions/runs/47159304461
- Verified commit: `e0331506d0cdaa27d5823078fac99018b14fc3bc`.
- CI: Web TypeScript/production build SUCCESS; Android debug APK build SUCCESS; Supabase migrations and pgTAP tests SUCCESS.
- Debug artifact: `DigiHub-debug-apk`, APK size 10,193,680 bytes, SHA-256 `dd16dbbff4340c52a63e90912e541566a976c9e87ab566d4c1711ef2a3d4f9a7`, expires 2026-12-17.
- Google OAuth and cloud sync still require real-device acceptance testing; a successful APK build does not prove sign-in or runtime behavior.


### Template pagination and final verification (2026-12-03)
- Long educational content is wrapped and split into multiple content pages in both browser print/PDF and editable PowerPoint exports.
- Latest successful CI run: https://github.com/m79247713-max/DigiHub/actions/runs/47160032357
- Verified code commit: `fd43f9c23336f8d1c9056680f35d5eba164f20b9`.
- CI: Web production build SUCCESS; Android debug build SUCCESS; Supabase migrations and pgTAP tests SUCCESS.
- Latest `DigiHub-debug-apk` artifact: APK size 10,193,680 bytes, SHA-256 `2af117611647f128ec6abad858bab45a4464edcf962bda2171ca14b79503169f`, expires 2026-12-17.
- Remaining acceptance work: install the debug APK on a real Android device; test app launch, Google OAuth browser callback/account display, and actual offline/cloud sync behavior. Template studio remains Web-only until Android parity is implemented.
