# Tales by Threads — Aari Work Studio

Single-page marketing site for a handcrafted aari & maggam work studio, built with
Next.js 16, React 19, Tailwind CSS 4 and PostgreSQL (Drizzle ORM).

## Requirements

- Node.js 20+
- PostgreSQL 14+

## Setup

```bash
npm ci
cp .env.example .env      # Windows: copy .env.example .env
```

Fill in `.env`:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string |
| `ADMIN_TOKEN` | Admin password for `/admin`, and Bearer token for scripts calling admin APIs |
| `NEXT_PUBLIC_SITE_URL` | Public origin used for canonical/OG/JSON-LD (auto-detected on Vercel) |
| `NEXT_PUBLIC_GA_ID` | Optional GA4 measurement ID (`G-XXXXXXXXXX`) |
| `GALLERY_IMAGE_HOSTS` | Optional comma-separated hosts for gallery images |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name used for gallery uploads |
| `CLOUDINARY_API_KEY` | Cloudinary API key used to sign upload requests |
| `CLOUDINARY_API_SECRET` | Private Cloudinary API secret used by server-side APIs |

Create a Cloudinary account and copy the cloud name, API key, and API secret from
Cloudinary Console > Settings > API Keys. Add them to `.env.local` for local
development and to the Vercel project's Environment Variables for production.
Keep `CLOUDINARY_API_SECRET` server-side; never expose it with a `NEXT_PUBLIC_`
prefix. Redeploy after adding or changing production environment variables.

Create the database tables:

```bash
npm run db:push          # quick sync for development
# or, for versioned migrations:
npm run db:generate
npm run db:migrate
```

Production gallery publishing requires a reachable PostgreSQL database with the
`gallery_images` table. File-based gallery storage is only used during local
development, so a database error will now be shown instead of reporting a
photo as published when it was not saved.

Run the app:

```bash
npm run dev
```

Check the database connection at `GET /api/health`.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Start the production server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm run db:generate` | Generate SQL migrations from `src/db/schema.ts` |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:push` | Push the schema directly (development) |
| `npm run db:studio` | Open Drizzle Studio |

## Admin login

`/admin` asks for `ADMIN_TOKEN` once and exchanges it for a signed, httpOnly
session cookie valid for 7 days (`/api/admin/session`). The token is never stored
in the browser. Changing `ADMIN_TOKEN` logs every browser out. Login attempts are
rate limited (10 per 15 minutes per IP).

"Admin only" routes below accept either that session cookie or an
`Authorization: Bearer <ADMIN_TOKEN>` header (for scripts).

## Production notes

- Run `npm run db:migrate` on every deploy that adds a migration.
- In production a database outage returns a 503 error. The `.data/` JSON fallback
  is used only in development, because serverless filesystems are read-only or
  wiped between requests.
- Rate limits are stored in the `rate_limits` table so all serverless instances
  share them; without a database they fall back to per-process memory.

## API

### `POST /api/enquiry`

Public. Creates an enquiry after validating name, mobile and work type. Limited to
5 per IP per 10 minutes. Order fields (amounts, delivery date, source,
measurements) are accepted only from an admin; admin requests are not rate limited.

### `GET /api/enquiry` · `PATCH /api/enquiry`

Admin only. Lists orders / updates status, notes, amounts and delivery details.

### `GET /api/gallery`

Public. Returns database gallery items followed by the static items in
`src/lib/site.ts`, with pinned (featured) items first. Falls back to static items
when the database is empty or offline.

### `POST` · `PATCH` · `DELETE /api/gallery`

Admin only. `PATCH` with `{"id": "...", "pinned": true}` features an item at the
top of the public gallery; pins are stored in the `gallery_pins` table.

```bash
curl -X POST http://localhost:3000/api/gallery \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Bridal Peacock Blouse","category":"Aari Work","imageUrl":"/images/download.jpg"}'
```

`imageUrl` must be a path inside `/images/` or an `https` URL on a host listed in
`GALLERY_IMAGE_HOSTS` (or `images.unsplash.com`). Add new hosts before the build so
`next/image` can optimize them.

## Project structure

```
src/
  app/            App Router pages, metadata and API routes
  components/     Page sections and interactive UI
  db/             Drizzle client and schema
  lib/            Site content and admin auth helper
public/           Images, videos and brand assets
drizzle/          Generated SQL migrations
```

## Notes

- Admin image uploads are signed by the server and sent directly from the browser
  to Cloudinary. Deleting a managed gallery image also removes its Cloudinary file.
- On Vercel, `NEXT_PUBLIC_SITE_URL` is derived from `VERCEL_PROJECT_PRODUCTION_URL`
  automatically. Set it explicitly only for a custom domain.
- Analytics is disabled unless `NEXT_PUBLIC_GA_ID` is set. WhatsApp and phone clicks
  are tracked automatically; form submissions emit an `enquiry_submitted` event.
