# DigiHub — Product Requirements

## Product identity
- Product: DigiHub / دیجی‌هاب
- Version baseline: 1.0.0
- Audience: students, with teacher and administrator workflows.
- Platforms: native Android and responsive Web, sharing backend contracts and data.
- Brand: use the supplied official DigiHub logo; do not redesign it.
- Build from scratch. Do not reuse the Yadavar Man codebase.

## Non-negotiable product rules
1. DigiHub is a student super-app, not a school-management system and not a MyMedio clone.
2. No AI functionality or AI service dependency inside the product. Conventional deterministic logic is allowed.
3. Preserve the full product vision below. Delivery phases are sequencing, not deletion.
4. Exams must protect unpublished questions and answer keys.
5. Central administration is part of the initial architecture, not a later bolt-on.
6. Support uses tickets and manual replies; no AI support and no informal admin-DM workflow.
7. Persian-first interface, RTL, Jalali and Gregorian calendar support, English localization, accessibility and readable themes.
8. User data, role permissions, age-appropriate privacy, retention and deletion require explicit design.

## Complete product map (36 domains)
1. Student dashboard.
2. Exams: school, teacher, institutional, practice, comprehensive, gifted/entrance and diagnostic; sections, timer, autosave, autosubmit, bookmarks, scoring, negative marking, randomization, attempt limits, analysis, history and retry.
3. Question bank: grade, subject, chapter, topic, difficulty, type, author/source, images, explanations, tags, personal sets, history, exam builder and versioning.
4. Educational library: authorized books/handouts/PDF viewer, bookmarks, highlights, annotations, search, history and access controls.
5. Planner/calendar: Jalali/Gregorian, day/week/month, classes, exams, tasks, recurring events, priorities, reminders, reports and sync.
6. Reminders and real Android alarms: AlarmManager, repeat, sound/vibration, snooze/dismiss, reboot recovery, permissions and web notifications.
7. Study desk: timer, Pomodoro, breaks, logging, history, goals and focus.
8. Notes.
9. Error/revision notebook and deterministic spaced repetition.
10. Analytics: scores, trends, topic-level performance, study hours and reports.
11. Educational/career guidance; human counselors and appointments in Phase 2.
12. Skills development; basic skill profiles/achievements in Phase 1, specialized courses in Phase 2.
13. Scientific competitions, weekly challenges, leagues, leaderboards, badges, achievements, archive, registration and certificates.
14. Student portfolio.
15. Marketplace (Phase 3).
16. Opportunities/services: olympiads, festivals, scholarships, events and deadlines.
17. Educational games.
18. Social ecosystem: Chat, Community, Security and Collaboration; basic safe social functions in Phase 1, advanced calls/whiteboards later.
19. Identity/profile.
20. Global search.
21. Notifications.
22. Favorites/collections.
23. History/archive.
24. Localization and preferences: Persian/English, RTL/LTR, themes, font sizing, timezone and Jalali/Gregorian.
25. Accessibility.
26. Accounts and roles: student, teacher, counselor, parent, admin and multirole.
27. Central admin panel: users, roles, permissions, content, exams, questions, support, announcements, banners, taxonomy, services, vendors, subscriptions, analytics, audit, settings, feature flags, system status.
28. Teacher panel: profile, subjects/grades, uploads for handouts/questions/exams, own content, approval/moderation and stats.
29. Counselor panel (Phase 2).
30. Parent panel (Phase 2).
31. Support tickets: categories, priority, status, history, attachments, manual replies and reopen.
32. Billing/subscriptions (mostly Phase 3).
33. Security: authentication, encryption, recovery, sessions, rate limits, RBAC, audit, file permissions, retention and deletion.
34. Performance/scalability.
35. Offline storage/sync/conflict resolution/idempotency/backup/migration/quotas.
36. Release/maintenance/testing/rollback/migrations/docs/changelog/recovery.

## Delivery phases

### Phase 1 — Core Student Super-App
Dashboard, exams, question bank, library, planner/calendar, reminders/alarms, study desk, notes, error notebook, analytics, scientific competitions and leagues, basic educational games, essential social functions and safety foundations, student profiles, basic guidance, basic skills profiles, portfolio, search, notifications, favorites, history/archive, localization/accessibility, accounts/roles, central admin panel, basic teacher panel, manual support, Android + Web + shared backend.

### Phase 2 — Specialized services
Verified human counselors, appointments, counselor panel, personalized plans, specialized skills courses, parent panel, advanced social features, specialized opportunities and certificates.

### Phase 3 — Commercial ecosystem
Marketplace, vendors/publishers, payment/settlement, advanced subscriptions, institutional partnerships, broad audio/video and advanced collaboration.

## First implementation slice
Start with a navigable Persian RTL web shell and a student dashboard prototype. It is a UI foundation, not a claim that the listed services are already operational. Implement vertical slices with persistence, permissions and tests before marking features complete.
