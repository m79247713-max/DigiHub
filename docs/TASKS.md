# Implementation backlog

## Foundation
- [x] Preserve previous repository state in archive branch.
- [x] Replace default-branch snapshot with clean Android/web/backend foundation.
- [ ] Add Gradle wrapper and run Android debug build.
- [ ] Run web typecheck and production build in CI; workflow added, result pending.
- [x] Add Android and web CI workflow.
- [ ] Add design tokens and official DigiHub logo without redesign.
- [ ] Confirm backend project, environments and secret management.

## First vertical slices
- [x] Implement a first local planner task flow in Android (add, complete, delete; SharedPreferences persistence).
- [x] Implement a first local planner task flow in Web (add, complete, delete; browser localStorage persistence).
- [ ] Replace prototype local persistence with tested data layers and shared backend synchronization.
- [ ] Define shared identity, profile and preferences contracts.
- [ ] Implement Jalali/Gregorian calendar, date/time, recurrence and reminder model.
- [ ] Implement study-session logging and dashboard aggregation.
- [ ] Implement question taxonomy and teacher content approval workflow.
- [ ] Implement secure exam delivery and server-side scoring.
- [ ] Implement admin RBAC and audit trail from the start.

## Quality gates
- [ ] Unit tests for domain rules.
- [ ] Android build and UI smoke tests.
- [ ] Web typecheck and production build.
- [ ] Backend authorization/RLS tests.
- [ ] Security review for exams, uploads, social and admin.
- [ ] Release checklist, rollback and migration rehearsal.

All 36 roadmap domains remain in `PRODUCT_REQUIREMENTS.md`; no domain is silently dropped.
