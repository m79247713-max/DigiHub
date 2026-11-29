# Session handoff

## Current state
- Clean rebuild committed to `main`; prior snapshot is preserved in `archive/pre-rebuild-2026-11-29`.
- Android now has a basic local planner: add, complete and delete tasks, persisted with SharedPreferences.
- Web now has a responsive local planner: add, complete and delete tasks, persisted in browser localStorage.
- A GitHub Actions workflow was added for Android debug build and web production build. Workflow result has not yet been confirmed.
- Backend is documented but not deployed or connected.
- No APK or web artifact has been built and no automated test has been confirmed.

## Product constraints
- DigiHub 1.0.0; all 36 domains retained.
- Native Android + responsive web + shared backend.
- No AI/LLM features in the product.
- Central admin architecture, protected exams, teacher approval, manual support, offline-aware workflows, Persian/English and Jalali/Gregorian.

## Next exact tasks
1. Confirm CI run and fix any build failures.
2. Add Gradle wrapper for reproducible local Android builds.
3. Replace prototype local persistence with structured repositories and tests.
4. Design shared planner API/schema and connect Android/Web to backend.
5. Implement Jalali/Gregorian scheduling, time, recurring events and reminders.
6. Add the official logo asset when available; do not redesign it.

Record actual commit SHAs, changed files, tests and results after each meaningful implementation. Never claim an unrun test passed.
