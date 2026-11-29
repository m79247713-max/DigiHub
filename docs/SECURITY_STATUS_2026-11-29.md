# Supabase security and performance review — 2026-11-29

## Environment

- Project status at review time: `ACTIVE_HEALTHY`.
- PostgreSQL: 17.11.
- Review was performed after migrations 013 and 014 were applied.

## Changes applied

1. Added indexes for 16 uncovered foreign-key columns in the exposed `public` schema. A verification query confirmed all 16 indexes exist.
2. Rewrote public RLS policy expressions that called `auth.uid()` directly so the identity lookup is wrapped in a scalar subquery, following Supabase's RLS performance guidance. A verification query confirmed zero remaining direct, unwrapped `auth.uid()` references in public policies.
3. Re-ran Supabase Performance Advisors. The `auth_rls_initplan` warning no longer appears. The `unindexed_foreign_keys` advisor now reports only three references in archived `private` legacy tables.

## Remaining findings

### Security

- **Leaked Password Protection is disabled (WARN).** Enable it in Supabase Auth security settings before public release. This setting was not changed during this review.
- **Two archived private tables have RLS enabled without policies (INFO).** They are in the non-exposed `private` schema and are not intended for client access. Keep their privileges revoked; do not add broad policies just to silence the informational lint.

### Performance

- **Eight multiple-permissive-policy warnings remain.** These policies represent separate authorization cases. Consolidate only after reviewing each pair's exact logic and running role-based tests; do not blindly merge them.
- **Unused-index notices remain.** Most tables are currently empty, so the advisor has little workload evidence. Do not remove the new foreign-key indexes solely because they have not yet been used.
- **Three unindexed foreign keys remain only on archived private legacy tables.** These are not part of the active application schema.

## Verification limits

- The live database accepted migrations 013 and 014.
- The 16-index existence check returned 16.
- The RLS policy expression check returned zero direct/unwrapped `auth.uid()` references.
- Supabase Performance Advisors no longer reports `auth_rls_initplan`.
- A successful live database migration is not a substitute for the repository's local pgTAP CI run or authenticated end-to-end authorization tests. Those must still be checked after the latest commits.
