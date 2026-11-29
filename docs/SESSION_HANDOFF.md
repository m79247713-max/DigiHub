# Session handoff

## Current state
- Default branch is being rebuilt from a clean tree.
- Previous source snapshot is preserved in `archive/pre-rebuild-2026-11-29`.
- Android and web starter sources exist; backend is documented but not deployed or connected.
- No build or automated test has been run as part of this rebuild commit.

## Product constraints
- DigiHub 1.0.0; all 36 domains retained.
- Native Android + responsive web + shared backend.
- No AI/LLM features in the product.
- Central admin architecture, protected exams, teacher approval, manual support, offline-aware workflows, Persian/English and Jalali/Gregorian.

## Next exact tasks
1. Add Gradle wrapper and verify Android build.
2. Verify web build and add CI.
3. Add official logo asset when supplied/available; do not redesign it.
4. Select/configure backend environment without committing secrets.
5. Start the first tested vertical slice: planner + local persistence + shared API contract.

Update after each meaningful commit with actual SHA, changed files, tests run, results and blockers. Never claim unrun tests passed.