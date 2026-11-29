# DigiHub / دیجی‌هاب — 1.0.0

A student-centered learning super-app. This is a clean rebuild; the previous repository snapshot is preserved in `archive/pre-rebuild-2026-11-29`.

## Principles
- Native Android and responsive web, sharing backend contracts and data.
- Persian-first, English-capable, RTL/LTR, Jalali/Gregorian.
- Offline-aware student workflows and explicit synchronization.
- No AI/LLM features or AI API dependencies in the product.
- Secure exams, role-based access, teacher-content approval, auditability and human moderation.
- All 36 product domains remain in scope; phased delivery does not remove features.

## Layout
- `apps/android`: Kotlin + Jetpack Compose.
- `apps/web`: React + TypeScript + Vite.
- `supabase`: backend migration and security notes.
- `docs`: product, architecture, decisions, backlog and handoff.

This initial snapshot is a foundation, not a claim that the full product is implemented or tested.

## Web environment

Copy `.env.example` to `.env.local` and set:
- `VITE_SUPABASE_URL`: project URL.
- `VITE_SUPABASE_ANON_KEY`: public anon/publishable key.

Do not put a Supabase service-role key, database password, signing secret or other privileged credential in a client app. Authentication stays unavailable until a real Supabase project is configured. Local notes, revision items, calendar events and planner tasks currently remain device-local.
