# Backend foundation

The planned backend uses PostgreSQL, authentication, object storage and server-side authorization. No project URL, API key, service-role secret or credential belongs in source control.

Before production use: create the owner's backend project; define roles and RLS policies; add versioned SQL migrations and tests; keep exam keys and unreleased questions server-side; define retention, deletion, backups and recovery.

No AI services or AI APIs are part of DigiHub.
