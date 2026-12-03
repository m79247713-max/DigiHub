# Implementation backlog

## Foundation
- [x] Rebuild the repository from scratch; preserve the prior snapshot in `archive/pre-rebuild-2026-11-29`.
- [x] Establish Android-native, Web React/TypeScript, Supabase/PostgreSQL and GitHub Actions foundations.
- [ ] Add a committed Gradle wrapper for reproducible local Android builds.
- [ ] Integrate the user's official logo asset without redesign.
- [ ] Connect a real Supabase project and configure environments/secrets safely.
- [x] Add Web Supabase email/password auth UI and environment-based client.
- [x] Add first-user profile and student-role provisioning.
- [x] Add owner-only first-admin bootstrap SQL script.

## Implemented local student features
- [x] Android and Web planner task CRUD with local persistence.
- [x] Jalali and Gregorian calendar month views with local event add/delete on Android and Web.
- [x] Study timer, pause/resume, session history and daily totals on Android and Web.
- [x] Weekly study analytics on Android and Web.
- [x] Notes and revision notebook with create/delete and review scheduling on Android and Web.
- [x] Personal multiple-choice question bank on Android and Web.
- [x] Timed personal practice exam with answer autosave, timer and local result history on Android and Web.
- [x] JSON backup/restore on Android and Web, including practice exam state.
- [x] Add Web educational template studio with matching light/dark page layouts, multi-page print-to-PDF and editable PowerPoint export, and direct import from local notes, personal question bank and mistake notebook.
- [ ] Add Android parity for educational template preview/export.
- [ ] Replace local prototype persistence with structured repositories and complete offline sync. Timestamp-based conflict resolution now exists for planner tasks/calendar events, but runtime tests and cross-device deletion tombstones remain.

## Backend and role-based workflows
- [x] PostgreSQL schema for profiles, roles, planner, study sessions, questions and separate answer keys, exams, attempts and answers, support, notes, revision, library, competitions, portfolio, notifications and audit.
- [x] RLS enabled across application tables and private library storage.
- [x] Secure exam attempt lifecycle: server-owned attempt state, active-window answer persistence and submission RPC.
- [x] Student support ticket conversations with manual staff replies.
- [x] Teacher text submissions and private PDF/image upload flow with admin approval.
- [x] Admin content review queue for teacher submissions, questions and library resources.
- [x] Admin user/role management through audited server-side RPC; prevents revoking the final admin.
- [x] Admin audit log viewer.
- [x] Student library viewer for approved resources with short-lived signed URLs.
- [x] Competition listing, student registration and withdrawal.
- [x] Authenticated notifications inbox and profile/preferences editor.
- [x] Deploy migrations to the live Supabase project and connect Web/Android authentication clients.
- [ ] Add trusted server-side exam scoring and complete official exam delivery UI.
- [ ] Add behavioral RLS/authorization tests, beyond current schema/trigger smoke tests.
- [ ] Complete teacher file management, exam builder, question taxonomy and content versioning.
- [ ] Implement social/community safety, moderation and messaging workflows.
- [ ] Implement educational games, skills development, advanced opportunities and remaining roadmap domains.

## Quality gates
- [x] Web TypeScript check and production build passed in CI.
- [x] Android debug build passed in CI.
- [x] Local Supabase migrations applied and pgTAP schema tests passed: 34 assertions.
- [x] CI uploads a debug APK artifact for 14 days.
- [ ] Android/Web runtime and UI automation tests.
- [ ] Security review of exam delivery, uploads, social features and admin workflows.
- [ ] Release signing, release checklist, rollback and migration rehearsal.

Latest fully successful CI run: [46426441476](https://github.com/m79247713-max/DigiHub/actions/runs/46426441476), commit `3dc9c08ef64035f61636523cd04b55d590d810c8`. Web build, Android debug APK build/upload, and Supabase migration/pgTAP jobs all succeeded.

All 36 product domains remain in `PRODUCT_REQUIREMENTS.md`. Phase 2/3 and unimplemented Phase 1 domains remain on the roadmap; nothing has been silently removed.

## Live Supabase connection update (2026-11-29)
- [x] Connect project `cxhoyoeqmgnbsbpnkqsc` and apply the DigiHub schema migrations.
- [x] Preserve the existing Auth account and admin role; archive the legacy profiles/support tables in the private schema.
- [x] Verify 21 public application tables, RLS enabled on all, zero anonymous table grants, and admin role resolution.
- [x] Configure the Web client with the project's public publishable key; keep secret/service-role keys out of client code.
- [x] Enable Web cloud sync for planner tasks, calendar events and study sessions for authenticated users.
- [x] Add native Android email/password sign-in, sign-up, persisted refreshable session and sign-out.
- [x] Add first-pass Android cloud upsert/read/merge for planner tasks and study sessions (not yet runtime-verified).
- [x] Sync Android calendar events with the shared planner table.
- [x] Queue Android task/calendar deletions as tombstones and apply them during authenticated sync.
- [x] Add WorkManager periodic/retry scheduling and timestamp-based conflict resolution for planner tasks/calendar events; cross-device runtime tests remain pending.
- [ ] Finish live Auth settings hardening, including leaked-password protection.
- [ ] Reassess remaining SECURITY DEFINER advisor warnings and add behavioral authorization tests.
- [x] CI passed for timestamp-aware Android/Web planner sync; debug APK artifact uploaded. Device tests and release signing remain.


## Android cloud sync update (2026-11-29)
- [x] Add stable UUIDs to Android planner tasks and study sessions, including migration-on-read for legacy local records.
- [x] Add owner-authenticated PostgREST upsert/read/merge for planner tasks and study sessions.
- [x] Add cloud calendar-event sync and task deletion tombstones with retry on authenticated sync.
- [x] Encrypt Android access/refresh tokens with an Android Keystore AES-GCM key and migrate old local tokens.
- [x] Add WorkManager periodic/retry scheduling and timestamp-based conflict resolution for Android planner tasks and calendar events; runtime/device verification remains pending.
- [ ] Run emulator/device authentication and cross-device sync tests; latest CI passed compilation but does not prove runtime behavior.

- [x] Filter calendar-event rows from Android tasks and align session kind with the database constraint.
- [x] Mask password entry in Android authentication UI.
- [x] Verify latest CI: Web build, Android debug APK build, local migrations and pgTAP all pass (run 46293464093).
- [ ] Test login/sync on an Android device and verify cross-device behavior.

- [x] Make legacy archive migration conditional for clean CI databases.


## Approved product expansion and identity roadmap (not yet implemented)
- [ ] Preserve the approved final vision: complete student ecosystem with a powerful educational core; retain all 36 original domains.
- [ ] Specify and build the eight cross-domain subsystems: Exam Center, Learning Engine, Scientific Community, Skills & Projects, Opportunities, Marketplace, Academic Intelligence and Control Center.
- [ ] Add global permission-aware search, content provenance/versioning, notification preferences, data portability, accessibility, operations/observability, integration contracts and trust/safety workflows.
- [ ] Add optional, privacy-preserving student wellbeing tools; no diagnosis and no AI features.
- [ ] Design unified identity with multiple scoped roles, qualifications distinct from authorization, least privilege and audited role changes.
- [ ] Design passwordless email/phone OTP onboarding, verified contact linking, optional password/passkey, account recovery, device/session management and account deletion.
- [ ] Configure production custom SMTP or Send Email Hook, verified sending domain and SPF/DKIM/DMARC before general email OTP launch.
- [ ] Select and contract a regional SMS provider; implement Supabase Send SMS Auth Hook, secret management, delivery fallback and country-specific delivery tests before enabling phone OTP for production.
- [ ] Add OTP expiry, resend cooldown, attempt limits, per-account/IP/device throttling, CAPTCHA/risk controls, generic anti-enumeration responses and security event auditing.
- [ ] Keep provider secrets and OTP values out of clients, logs, analytics and crash reports; isolate and expire development test OTPs.
- [ ] Preserve existing email/password users and test account linking/migration to OTP without duplicate accounts or lockout.
- [ ] Implement guardian-consent workflows where required by age and jurisdiction; minimize collection of student personal data.
