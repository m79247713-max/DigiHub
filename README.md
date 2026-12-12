# DigiHub / دیجی‌هاب — 1.0.0

DigiHub is a student-centered learning super-app. This repository is a clean rebuild; the previous snapshot is preserved in `archive/pre-rebuild-2026-11-29`.

## Product principles

- Native Android and responsive web clients with a shared Supabase backend.
- Persian-first, English-capable, RTL/LTR, Jalali/Gregorian.
- Offline-aware student workflows and explicit cloud synchronization.
- No AI/LLM features or AI API dependencies in the product.
- Secure exams, role-based access, teacher-content approval, auditability and human moderation.
- All 36 product domains remain in the roadmap; see [product requirements](docs/PRODUCT_REQUIREMENTS.md).

## Repository layout

- `apps/android`: Kotlin + Jetpack Compose Android application.
- `apps/web`: React + TypeScript + Vite web application.
- `supabase`: database migrations, policies and database tests.
- `docs`: product requirements, architecture, decisions and delivery notes.

## Current implementation snapshot

The current clients include planner tasks, a Jalali/Gregorian calendar, study timer and session history, analytics, notes/revision tools, a personal question bank, practice exams and backup/restore. The web client also includes a reusable educational template studio with matching light/dark layouts, print-to-PDF output and editable two-slide PowerPoint export. The web client additionally includes account/profile, notifications, library, competitions, teacher submission, admin review/users/audit, and manual support workflows.

Cloud synchronization currently covers planner tasks, calendar events and study sessions. Planner tasks and calendar events use `updated_at` timestamp arbitration on Android and Web; study sessions are deduplicated by ID. This is a limited last-write-wins merge, not full conflict resolution. Deletions are queued locally and retried, but server-side deletion tombstones are not implemented yet, so stale offline devices can still resurrect deleted entries. Other local-first modules must not be assumed to sync across devices. CI covers Android compilation, Web production build and Supabase migrations/pgTAP; physical-device and cross-device acceptance tests remain required.

## Supabase configuration

The repository currently has a Supabase project configured for development. The web and Android clients use only the project's public publishable key. You may override web configuration with:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Never place a Supabase service-role/secret key, database password, signing secret, or other privileged credential in a client app or repository. Apply schema changes through the versioned migrations in `supabase/migrations`.

## Build and verification

The GitHub Actions workflow in `.github/workflows/ci.yml` checks the web typecheck/production build, Android debug APK build, and local Supabase migrations/pgTAP tests. A successful CI run verifies compilation and database tests; it does not replace hands-on acceptance testing on Android devices and browsers.

## Public Web deployment (GitHub Pages)

The Vite production build is configured for the repository site path `/DigiHub/`. The GitHub Actions workflow also builds and uploads the Pages artifact, then makes the Pages artifact available. Public deployment is a deliberate manual action from GitHub Actions after the production backend is ready.

Before the first public deployment:

1. In GitHub repository **Settings → Pages**, select **GitHub Actions** as the build and deployment source.
2. The current web client already has the existing Supabase project URL and its public publishable key as browser-safe fallbacks. If you want to override them for deployment, add these repository Actions secrets:
   - `VITE_SUPABASE_URL`: the Supabase project URL.
   - `VITE_SUPABASE_ANON_KEY`: the public anon/publishable key. Never use a service-role key.
3. Merge the reviewed changes to `main`. After the production database migrations have been applied and verified separately, manually run **DigiHub CI** from GitHub Actions using **Run workflow** on `main`. The deploy job also waits for the web build and local database tests. Pull requests and ordinary pushes do not publish.
4. The expected project-site URL is `https://m79247713-max.github.io/DigiHub/`, subject to GitHub Pages being enabled for this repository.
5. The Google sign-in code currently sets `redirectTo: window.location.origin`, so add `https://m79247713-max.github.io` (the site origin, without `/DigiHub/`) to Supabase **Authentication → URL Configuration → Redirect URLs**. Keep the Supabase project's own OAuth callback endpoint registered in the Google Cloud OAuth client; do not replace that callback with the Pages URL.
6. Verify email and Google sign-in from a second device and a private browser session.

GitHub Pages hosts only the static web client. Supabase continues to provide authentication, database and storage. The deployment workflow does not apply production migrations or change Supabase project settings. A green build alone does not mean OAuth redirects or public hosting have been configured.
