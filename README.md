# PolyMe

PolyMe is a playful character builder and battle setup app. Guests can build
characters and keep them in the browser. Signing in adds a cloud roster and
unlocks Character Forge, the AI character creator. Character Forge is limited to
three admitted create or refine requests per signed-in account every rolling 24
hours; manual character creation remains available to guests.

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Manual character creation
and local saves work without account or database configuration.

## Neon Auth and character storage

The app uses the existing Neon project for both managed Neon Auth and Neon
Postgres. Enable Google as the social provider in Neon Auth, then add these
values to `.env.local`:

```bash
DATABASE_URL=            # Neon Postgres connection string
NEON_AUTH_BASE_URL=      # Neon Auth endpoint for this project
NEON_AUTH_COOKIE_SECRET= # openssl rand -base64 32
```

Configure the deployed app URL in Neon Auth/Google OAuth as the callback origin
for the `/api/auth` route. The managed `neon_auth` schema remains owned by Neon
Auth; app migrations create the `public.characters` and Character Forge usage
tables.

Apply the app schema to the selected Neon database:

```bash
npm run db:migrate
```

After changing `lib/db/schema.ts`, generate and apply a new migration:

```bash
npm run db:generate
npm run db:migrate
```

When a guest signs in, the local roster is imported once into that account.
Later saves, renames, edits, and deletes are explicit actions and are scoped to
the signed-in user. The roster keeps the existing 128-character limit.

## Checks

```bash
npm run lint
npm test
npm run build
```
