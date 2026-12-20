# Secret Santa

Minimal, mobile-first Secret Santa rooms. Admins create a room, share invite links, and each player spins once for a server-assigned match.

## Stack

- Next.js App Router, TypeScript, Tailwind
- Clerk for Google sign-in
- Neon Postgres with Drizzle ORM
- Deploy on Vercel

## Environment variables

```bash
DATABASE_URL=
DATABASE_URL_UNPOOLED=
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
```

`DATABASE_URL` is the pooled Neon URL. `DATABASE_URL_UNPOOLED` is the direct URL used for migrations.

## Local setup

1. Install dependencies:

```bash
bun install
```

2. Create a Neon project and copy the pooled and direct connection strings into `.env.local`.

3. Create a Clerk application, then pull the keys:

```bash
bunx clerk@latest init
```

4. Enable Google sign-in on the Clerk development instance. Shared Google credentials are enough for local development:

```bash
bunx clerk@latest config patch --json '{"connection_oauth_google":{"enabled":true}}'
```

5. Apply the database schema:

```bash
bunx drizzle-kit migrate
```

6. Start the app:

```bash
bun run dev
```

## Google OAuth for production

Clerk handles the OAuth round trip. You still create a Google OAuth client for the production Clerk instance.

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create or select a project.
2. Configure the OAuth consent screen:
   - User type: External
   - App name and support email
   - Scopes: only the basic scopes `openid`, `email`, and `profile`
3. Create an OAuth client ID of type **Web application**.
4. In the Clerk Dashboard, open **SSO connections → Google**, enable **Use custom credentials**, and copy the **Authorized Redirect URI**.
5. Add that Clerk redirect URI to the Google client. For a custom Auth.js-style callback this would be `/api/auth/callback/google`; with Clerk, use the URI shown in the Clerk Dashboard.
6. Add authorized JavaScript origins for your Vercel domain, for example `https://your-app.vercel.app`.
7. Paste the Google client ID and secret into the Clerk Google connection.
8. If the Google app is still in Testing, add each tester Gmail, or publish the consent screen before sharing the app widely.

## Deploy on Vercel

1. Push this repo to GitHub and import it in Vercel.
2. Add the environment variables above to the Vercel project.
3. Run migrations against the production database once:

```bash
bunx drizzle-kit migrate
```

4. In Clerk, add the Vercel domain and finish production Google credentials as above.
5. Deploy.

## Tests

```bash
bun run test
```

## How a room works

1. An admin signs in with Google and creates a room. The admin is also a player.
2. The admin adds 3 to 30 named slots and shares each `/i/<token>` link manually.
3. A player opens the invite, continues with Google, and claims that slot.
4. The admin can set optional blocks, then starts the game.
5. Unclaimed invite links still work after the game starts, so late players can join and see their match.
6. Each player taps **Spin** once. Later visits show the same match with no re-spin.
