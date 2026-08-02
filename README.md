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

## Friends, Rivalries, and Squad Runs

Signed-in players can open `/friends` to create a handle and friend code, add
friends, send private Rivalry cards, or author Squad Runs with a custom enemy
roster. Rivalry cards lock the sender's character and clone count while the
recipient chooses a response character. Squad Runs put both players' clone
squads on the same side of a deterministic battle. Challenge results are
replayable and saved as immutable snapshots, so editing a roster entry later
does not rewrite an old challenge.

The social tables are included in the next Drizzle migration. Apply it with:

```bash
npm run db:migrate
```

## Checks

```bash
npm run lint
npm test
npm run build
```
