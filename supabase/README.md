# Backend foundation

The planned backend uses PostgreSQL, authentication, object storage and server-side authorization. No project URL, API key, service-role secret or credential belongs in source control.

Before production use: create the owner's backend project; define roles and RLS policies; add versioned SQL migrations and tests; keep exam keys and unreleased questions server-side; define retention, deletion, backups and recovery.

No AI services or AI APIs are part of DigiHub.

## First administrator bootstrap

1. Create the first account through Supabase Auth using the intended administrator email.
2. In the Supabase SQL Editor (project-owner access only), open `bootstrap_admin.sql`.
3. Replace the example email with that account's email and run the script.
4. The script grants the first admin role and writes an audit event. After that, use the role-management panel; never grant admin roles from client-side code.

The application never contains a service-role key. The first-admin bootstrap is intentionally a manual owner-only database operation.
