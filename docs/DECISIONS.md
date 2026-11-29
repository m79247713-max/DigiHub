# Decision Log

## D-001 — Product identity
- Status: accepted
- DigiHub / دیجی‌هاب, version baseline 1.0.0.
- Start from a clean codebase; no Yadavar Man code reuse.

## D-002 — Client platforms
- Status: accepted
- Native Android and responsive Web are both required.
- A WebView-only Android shell is not an acceptable substitute.

## D-003 — AI inside the product
- Status: accepted
- No AI APIs, generative features, AI moderation or AI recommendations in DigiHub.
- Deterministic conventional logic remains permitted.

## D-004 — Full product scope
- Status: accepted
- Preserve all 36 product domains in the long-term roadmap.
- Phase sequencing is not scope deletion. Scientific competitions remain in Phase 1.

## D-005 — Brand assets
- Status: accepted
- Reuse the user's official DigiHub logo as supplied. Do not redesign it.
- Reference screenshots of DigiMAZ are for capability/UX analysis, not visual copying.

## D-006 — Backend candidate
- Status: proposed, validation required
- PostgreSQL/Supabase is the initial candidate due to relational data, auth, storage and row-level access policies.
- Validate age/privacy requirements, hosting region, costs, availability and operational constraints before committing production data.

## D-007 — Support workflow
- Status: accepted
- Ticket-based support with manual staff replies; no AI support and no ad-hoc admin direct messages.
