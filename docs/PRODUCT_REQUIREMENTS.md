# DigiHub product requirements — 1.0.0

DigiHub is a student-centered super-app, not a school administration system or a reminder-only app.

## Non-negotiable
- Preserve all 36 domains below in the roadmap.
- Native Android and responsive web with a shared backend.
- No AI/LLM features or AI API dependencies in the product.
- Persian-first, English-capable, RTL/LTR and Jalali/Gregorian.
- Secure exams: unreleased questions and answer keys remain server-side.
- Teacher-submitted content requires approval before publication.
- Central admin panel is part of the initial architecture.
- Manual support tickets and replies; no AI support or unstructured admin DMs.
- Offline-aware local workflows, sync, conflict handling, backup and migration.
- Student safety, privacy, accessibility, audit logs and role-based authorization are foundational.

## All 36 product domains
1. Dashboard.
2. Exams: school, teacher, institutional, practice, comprehensive, gifted/entrance, diagnostic and timed; autosave, submission, scoring, negative marking, randomization, attempt limits, bookmarks, review and analytics.
3. Question bank: taxonomy, difficulty, types, sources, images, explanations, tags, personal sets, history and exam builder.
4. Educational library: authorized PDFs/books, viewer, bookmarks, highlights, annotations, search and access controls.
5. Planner/calendar: Jalali/Gregorian day/week/month, classes, tasks, recurring events, priorities and reports.
6. Reminders and Android alarms: repeat, snooze, reboot recovery, permissions and web notifications.
7. Study desk, focus timer, Pomodoro, breaks, logging and goals.
8. Notes.
9. Error/revision notebook and deterministic spaced repetition.
10. Analytics: scores, topic performance, study time and trends.
11. Educational/career guidance and human counselors/appointments (Phase 2).
12. Skills development: basic profiles/achievements (Phase 1), specialized courses (Phase 2).
13. Scientific competitions, challenges, leagues, leaderboards, badges, registration, archive and certificates.
14. Student portfolio.
15. Marketplace (Phase 3).
16. Opportunities: olympiads, festivals, scholarships, events and deadlines.
17. Educational games.
18. Social ecosystem: chat, community, collaboration, safety and human moderation; advanced calls/whiteboards later.
19. Identity/profile.
20. Global search.
21. Notifications.
22. Favorites/collections.
23. History/archive.
24. Localization, themes, font sizing, timezone and calendar preferences.
25. Accessibility.
26. Accounts/roles: student, teacher, counselor, parent, admin and multi-role.
27. Central admin: users, permissions, content, exams, questions, support, announcements, taxonomy, services, subscriptions, analytics, audit, settings and system status.
28. Teacher panel: profile, classes, uploads, approval workflow and statistics.
29. Counselor panel (Phase 2).
30. Parent panel (Phase 2).
31. Manual support ticket lifecycle, attachments, replies and history.
32. Billing/subscriptions (mostly Phase 3).
33. Security: authentication, encryption, recovery, sessions, rate limits, RBAC, audit, retention and deletion.
34. Performance/scalability.
35. Offline storage, sync, conflict resolution, idempotency, backup, migration and quotas.
36. Release, maintenance, testing, rollback, migrations, documentation and recovery.

## Delivery phases
- Phase 1: core student super-app, exams, question bank, library, planner, reminders, study desk, notes, revision, analytics, scientific competitions, basic games and safe essential social features, profiles, basic guidance/skills, portfolio, search, notifications, localization/accessibility, accounts, admin, teacher panel, support, Android, web and shared backend.
- Phase 2: human counseling, appointments, specialized skills courses, parent panel and advanced social features.
- Phase 3: marketplace, vendors, payments, advanced subscriptions and institutional partnerships.

Phasing changes delivery order, not the product vision.


## League, progression and academic reputation system (approved roadmap requirement)

This system extends domains 12, 13, 14 and 18. It is a planned product requirement, not a claim that the feature is already implemented.

### Separate progression tracks
- **Permanent community level:** lifetime XP and contribution history; it does not reset at the end of a season.
- **Seasonal league:** a time-bounded competitive placement based on season points. The initial proposed season length is 30 days and must be configurable by administrators.
- **Subject-specific academic standing:** separate standing per subject/topic, so general activity or expertise in one subject never implies expertise in every subject.
- **Verified role/title:** roles such as Scientific Helper and Senior Scientific Helper are earned through explicit subject-specific qualification and review, not granted automatically by XP or league placement.

### Proposed league tiers
1. Bronze — entry tier.
2. Silver — developing contributors.
3. Gold — advanced contributors and candidates for subject-specific qualification.
4. Diamond — verified Scientific Helpers.
5. Masters — distinguished senior helpers and contributors.

League thresholds, promotion/relegation rules, participant grouping and season configuration must be data-driven and administrator-configurable. A league rank is a competitive status, not an authorization role.

### XP, season points and quality
- Maintain lifetime XP separately from seasonal points; season reset must never erase lifetime history, verified contributions, badges or academic credentials.
- Award points for useful, accepted contributions and high-quality reviews, not raw submission volume.
- Proposed quality weighting: scientific correctness 35%, review accuracy 25%, consistency 15%, usefulness to other learners 15%, and community-rules compliance 10%. Treat these as initial configurable weights and validate them before launch.
- Prevent self-review and self-approval. Use sampling, second-review workflows, abuse detection based on deterministic rules, audit trails and human escalation for disputed or high-impact decisions.
- Do not penalize ordinary good-faith mistakes as misconduct. Apply penalties only under a transparent policy with evidence, notice and an appeal path.
- Anti-farming controls: duplicate/low-quality submissions, collusion, reciprocal approvals and spam must not generate meaningful progression.
- League rewards should be educational recognition (season badges, profile highlights and optional access to non-essential contribution tools); no pay-to-win advantages and no withholding of essential learning features.

### Scientific Helper qualification and permissions
- Qualification is subject- and topic-specific. A member may be a verified helper in Mathematics while remaining an ordinary contributor in Persian.
- Qualification requires published criteria, evidence of subject competence and a review or assessment. XP is only an eligibility signal, never sufficient proof by itself.
- Helpers may review eligible community-submitted questions, flashcards and explanations within their approved subject scope.
- Helpers cannot approve their own content, alter official exams or answer keys, change user roles, moderate beyond explicitly delegated scope, or exercise administrator powers.
- Senior Helpers may mentor new helpers and flag content for re-review; they do not receive unrestricted moderation or administrative authority.
- Every review decision records reviewer, content version, decision, reason and timestamp. Provide author notification, appeal and staff/admin escalation.

### Leaderboards and fairness
- Provide overall and subject-specific leaderboards, plus seasonal rankings.
- Offer privacy controls: public display name, pseudonymous participation or exclusion from public leaderboards where appropriate.
- Use age-appropriate, non-humiliating presentation. Avoid public shaming, permanent negative labels and mechanics that pressure students into excessive activity.
- Define fair tie-breakers, anti-abuse review and season close/reconciliation procedures.
- League placement must account for fair competition cohorts where needed; do not compare students across unrelated subjects as if they shared one skill scale.

### Acceptance criteria
- A user can inspect lifetime XP, current season, league, subject-specific standing, earned badges and a transparent contribution history.
- Seasonal reset changes only seasonal standings and points; permanent records remain intact.
- The same user can hold different academic standings in different subjects.
- XP or league placement alone never grants privileged review, moderation or administrative permissions.
- Contribution scoring is reproducible from audited events and configurable weights.
- Self-approval is technically blocked; review, appeal and escalation events are auditable.
- Users can control public leaderboard visibility without losing access to learning features.
- Season scoring and promotion/relegation are covered by automated tests for duplicates, collusion patterns, ties, reversals and disputed reviews.


## Final product vision and cross-domain subsystem requirements

The approved strategic identity is **a complete student ecosystem with a powerful educational core**, combining the education platform, student ecosystem and super-app models. The product connects learning, practice, assessment, collaboration, skills, opportunities and student services into coherent journeys. This expands and clarifies the existing 36 domains; it does not replace or reduce them.

### Eight cross-domain product subsystems
These are product/architecture groupings across the existing domains, not separate apps:
1. **Exam Center:** unified catalog and archive for school, teacher, institutional, practice, diagnostic, gifted/entrance and comprehensive exams; verified source/provenance; exam builder; controlled publication windows; secure answer keys; reliable server-side scoring; review/explanations; attempt history; comparison and topic analytics.
2. **Learning Engine:** curriculum/topic graph, prerequisites, learning paths, mastery evidence, flashcards, Leitner/SM-2 spaced repetition, revision scheduling, adaptive weekly plans using transparent deterministic rules, manual overrides and explanations for every suggested schedule change.
3. **Scientific Community:** subject-scoped Q&A, study circles, collaborative focus rooms, peer-created questions/flashcards/notes, citations and author attribution, quality review, helper qualification, reporting, appeals, human moderation and anti-abuse controls. No AI moderation or AI-generated content.
4. **Skills & Projects:** structured skill pathways, project briefs, teams, roles, milestones, task boards, evidence/artifacts, peer/teacher feedback, portfolio entries and verifiable completion records.
5. **Opportunities:** curated and dated olympiads, festivals, scholarships, competitions, events, courses and application deadlines; filters by grade, track, location and eligibility; source, last-verified date and expiry status.
6. **Marketplace:** approved educational resources, courses and services; provider onboarding and verification; transparent pricing and terms; order lifecycle; support/disputes/refunds; moderation; billing integration only when legally and operationally ready.
7. **Academic Intelligence:** deterministic score/grade simulator, topic mastery and weakness analysis, error taxonomy (knowledge gap, misconception, calculation, carelessness, time management), trend analysis, explainable reports and exportable academic portfolio. No opaque or AI-based decisions.
8. **Control Center:** centralized governance for users, roles, permissions, content, exams, taxonomy, providers, announcements, support, subscriptions, reports, audit, feature flags, service health, privacy requests and incident handling.

### Additional cross-cutting capabilities
- **Unified identity and authorization:** one account may hold multiple scoped roles (e.g. student and subject-specific Scientific Helper); distinguish identity, profile, qualification, membership and authorization. Role grants are server-controlled, least-privilege and audited.
- **Global discovery:** unified search across exams, questions, library resources, notes, people, groups, courses, projects, opportunities and services, with permission-aware results, filters, typo tolerance and safe indexing.
- **Content provenance and lifecycle:** source/licence, author, version, review status, publication date, revision history, withdrawal, correction, expiry and attribution for every shared resource.
- **Notification center:** in-app inbox plus opt-in email/push/SMS channels, per-category preferences, quiet hours, deduplication, delivery status and rate controls. Authentication codes are transactional security messages, not marketing notifications.
- **Data portability and continuity:** export, restore, account recovery, device migration, retention controls and deletion workflows with clear consequences and legally required exceptions.
- **Accessibility and inclusion:** screen-reader semantics, keyboard navigation, scalable typography, contrast, reduced motion, low-bandwidth mode, localization, RTL/LTR and accessible exam interactions.
- **Reliability and operations:** monitoring, structured logs without secrets/OTP values, crash reporting, backups, disaster recovery, incident response, status communication, staged rollout, feature flags and rollback.
- **Integration layer:** documented versioned APIs and event contracts, scoped service credentials, idempotency, webhooks with signature verification, quotas and partner revocation. No privileged keys in client apps.
- **Trust and safety:** student-appropriate privacy defaults, scoped communication, blocking/reporting, anti-harassment, human escalation, transparent enforcement, appeals and data minimization.
- **Wellbeing tools:** optional focus/break prompts, eye-rest reminders, stretch prompts and calm-before-exam routines; informational only, not diagnosis or medical advice. Minimize collection and keep personal wellbeing data private and user-controlled.

### Learning and community acceptance principles
- Every official exam has a publisher, source, version, publication window, attempt policy and server-side scoring policy.
- Answer keys and unreleased questions are never included in student API responses, app bundles, logs or public storage.
- Student-created material is distinguished from verified/official material; author attribution and revision history are retained.
- Review permissions are scoped by subject and content type; no self-review or self-approval.
- Community ranking and leagues never grant administrative privileges and never gate essential learning tools.
- Adaptive plans explain their inputs and can be edited or dismissed by the student.
- Opportunity listings show source and last verification date; expired or uncertain listings are clearly marked.
- Marketplace providers and listings require review; complaints and refunds have auditable workflows.
- Search and discovery never reveal private profiles, private groups, private files, exam keys or other unauthorized records.

## Registration, verification and account recovery policy

### Student-friendly registration journey
1. Welcome screen offers **Create account** or **Sign in**.
2. User chooses a verified contact method: phone number or email. The preferred method can be localized by market, but the user can choose the alternative.
3. Normalize and validate the contact value; show a masked destination and request a one-time verification code.
4. Send a short-lived code through the configured provider. The user enters it in the app; verification is performed by Supabase Auth, never by client-side comparison.
5. Only after successful verification, create/complete the profile: display name, unique username, grade/education stage and optional school/region fields. Collect only data needed. Do not require an exact birth date or public phone number for ordinary use.
6. Present age-appropriate terms and privacy information. Where applicable law or age requires guardian involvement, use a clear guardian consent/verification flow before enabling affected features.
7. Offer an optional second contact method and optional passkey/password for convenience and recovery. Do not force a password if passwordless sign-in is available.
8. Complete onboarding with privacy defaults, notification preferences and a short feature tour; allow nonessential profile fields to be skipped and completed later.

### OTP delivery and verification
- Support **email OTP and phone/SMS OTP** through Supabase Auth. Use a regional SMS provider through the Supabase Send SMS Auth Hook when the operating market requires it; provider credentials and hook secrets remain server-side.
- For a Persian-first launch, prefer phone OTP only after a suitable local/regional SMS provider has been contracted, configured and delivery-tested. Keep email OTP as a real alternative and recovery method. Do not assume a default SMS provider can deliver reliably to every country.
- For production email OTP, configure dedicated custom SMTP or a Send Email Auth Hook, a verified sending domain, SPF/DKIM/DMARC and branded transactional templates. Supabase built-in SMTP is for testing, not production delivery.
- Use a six-digit code, a short configurable validity window (initial target five minutes), resend cooldown, bounded verification attempts, per-account/per-IP/device throttles, abuse monitoring and CAPTCHA/risk checks where appropriate. Configure provider and Supabase limits consistently.
- Never log, persist in app databases, expose in analytics, send in URLs, or include OTP values in crash reports. Never hardcode a shared production code. Development test OTPs must be isolated from production and removed/expired before launch.
- Avoid account enumeration: responses should not reveal whether a phone/email is already registered. Provide safe resend and recovery messaging.
- Change contact only after verifying the new contact and, for sensitive changes, re-authenticating the existing account. Notify the old verified channel about security-sensitive changes.
- Provide session/device management, sign-out from one/all devices, refresh-token rotation, recovery through a verified alternate channel and secure account deletion.
- Provide delivery-provider fallback and queue/retry observability without exposing codes. Do not silently mark a contact verified when delivery fails.
- OTP is for authentication/verification only; never use it for advertising or bulk announcements.

### Authentication decision for initial release
Use **passwordless OTP as the preferred onboarding path**, with email and phone options. Do not remove existing email/password capability until migration and recovery are tested; existing users must continue to sign in. Support gradual transition and linking verified contact methods to the same account without duplicate identities. Final default channel and SMS vendor are deployment decisions based on verified provider coverage, cost, privacy and delivery tests, not assumptions in client code.
