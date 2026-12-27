# On Point News

Next.js 16 + React 19 + TypeScript + Tailwind CSS 4 news publishing site.

## Current project contents

- Responsive editorial homepage with lead story, top stories, latest feed, section feeds, and breaking-news highlights.
- World, U.S., Politics, Business, Technology, Sports, Entertainment, and additional category routes.
- Article pages with metadata, sharing, related stories, source/correction display, and media support.
- Staff login and newsroom editor routes.
- Supabase schema migrations for publishing, media, and editorial workflow.

## Run locally

1. Install Node.js 20.9 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add your Supabase project URL and publishable key to `.env.local`.
5. Apply the SQL migrations in `supabase/migrations/` to your Supabase project in order.
6. Run `npm run dev` and open http://localhost:3000.

Without Supabase credentials the site runs in preview mode with clearly marked placeholder content. Do not launch publicly with placeholder stories. Connect Supabase and publish verified reporting first.

## Quality checks

- `npm run typecheck`
- `npm run build`

## Deployment

Import this project into Vercel, configure the two environment variables from `.env.example`, and deploy. Configure Supabase Auth redirect URLs for the deployed domain before enabling newsroom accounts.
