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
