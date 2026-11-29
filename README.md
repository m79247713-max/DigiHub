# DigiHub

**DigiHub | سوپر‌اپ دانش‌آموزی**  
Version: `1.0.0`

DigiHub is a student-focused platform planned for native Android and responsive Web, backed by a shared data model and a centralized administration system.

## Product principles

- Build from scratch; do not reuse the Yadavar Man codebase.
- Keep the complete 36-domain product vision in the roadmap.
- No AI features or AI service dependencies inside the product.
- Persian-first UX with RTL support, Jalali/Gregorian date support, and English localization.
- Native Android and Web clients; not a WebView-only application.
- Security, role-based access, auditability, and age-appropriate privacy are architectural requirements.

## Repository layout

- `apps/web` — responsive web client.
- `apps/android` — native Android client (planned scaffold).
- `docs/` — product, architecture, and decision records.
- `supabase/` — database migrations and backend policies (planned).

## Current implementation status

The repository is being initialized. The first implementation slice will establish the web client shell and a student dashboard prototype. This is not yet a production-ready application and does not imply that authentication, persistence, exams, or Android builds are complete.

## Development

The web client will use Node.js, React, TypeScript, and Vite. Once the initial files are present:

```bash
cd apps/web
npm install
npm run dev
```

See [TASKS.md](TASKS.md), [PRODUCT_REQUIREMENTS.md](docs/PRODUCT_REQUIREMENTS.md), and [SESSION_HANDOFF.md](SESSION_HANDOFF.md) for current scope and status.
