# On Point News — Release Plan

## Purpose

Every website/code change must be reviewed on a Vercel Preview Deployment before it can reach production. The owner must explicitly approve the release.

## Standard workflow

1. **Plan and batch** — record the requested work and acceptance criteria here. Group related changes into a release candidate instead of deploying each small change.
2. **Develop off production** — work on a feature/release branch. Never commit unfinished work to the production branch.
3. **Validate before preview** — run TypeScript checks, production build, and relevant tests. Review database migrations and security implications separately.
4. **Create a Vercel Preview** — use the existing Vercel Git integration and the linked production project. Preview deployments are for review only, never production.
5. **Owner review and revisions** — share the preview URL. The owner checks desktop/mobile layouts and workflows. Apply requested revisions to the same branch so the preview updates.
6. **Release approval** — do not merge or promote until the owner explicitly says the preview is approved for production.
7. **Production release** — merge the approved PR and verify the production deployment and live behavior.
8. **Record outcome** — update this file with the release date, PR, deployment result, and any remaining work.

## Preview safety requirements

- Vercel Preview Deployments must remain protected by Vercel SSO/deployment protection.
- The current Vercel Preview environment inherits the production Supabase URL and publishable key. Therefore, preview builds currently connect to the production Supabase project.
- **Do not use preview admin controls that write data until a read-only preview guard or an isolated staging database has been implemented and verified.** This includes creating/editing/deleting articles, approving/publishing, changing categories/media, and uploading files.
- Public-facing pages may be visually reviewed, but never treat a preview URL as a safe test database.
- Do not copy production secrets into a preview environment or expose service-role credentials to browser code.
- No preview review is permission to publish an article or alter existing published content.

## Deployment and cost controls

- Keep Vercel and Supabase on existing plans; no paid upgrades or new paid services without explicit approval.
- Batch code changes into one release candidate and avoid unnecessary duplicate preview deployments.
- Routine article publishing and media updates remain Supabase operations and should not require a code deployment.
- Do not disable or bypass Supabase `guard_article()`.
- Keep PRs draft/unmerged until owner approval.
- Never modify or delete published articles without explicit instruction for that specific change.

## Current release candidate — Story Desk and media workflow

- [ ] Fix PR #19 build failure and pass the full build/typecheck.
- [ ] Implement a read-only preview safety guard or verified isolated staging database before admin workflow testing.
- [ ] Story Desk: show image presence and image count; allow approval without publishing.
- [ ] Article-specific media workspace; do not default to the entire media library.
- [ ] Support multiple inline images, reorder/placement controls, and gallery/carousel presentation.
- [ ] Support article video attachments and previews.
- [ ] Validate the preview on desktop and mobile.
- [ ] Obtain explicit owner approval before merge/deploy.

## Release history

- 2027-01-01 — Established preview-first release policy. PR #19 is still a draft and is not approved for production.
