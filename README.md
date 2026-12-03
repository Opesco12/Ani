# Ani's Ventures · Gift links

Customers who buy from Ani's Ventures get a link, spin a wheel, and reveal their gifts.

- **`/`**: the owner logs in, chooses how many big and small items a customer bought, and gets a link to copy or share on WhatsApp. Gifts are picked at random and reserved straight away, so no gift can go to two people. The owner also sees who claimed what, and can add or remove gifts.
- **`/c/<code>`**: the customer enters their name (phone optional), spins once, and sees all their gifts. Opening the link again shows what they won.

Stack: React + Vite (frontend), Vercel Functions in `api/` (backend), Neon Postgres (database).

## Deploying to Vercel (one time)

1. Push this folder to GitHub and import it at vercel.com/new. The defaults are fine.
2. In the Vercel project, go to **Storage → Create → Neon** and connect it. This adds `DATABASE_URL`.
3. In **Settings → Environment Variables**, add:
   - `ADMIN_PASSWORD`: the password the owner types on the dashboard.
   - `SESSION_SECRET`: a long random string (`openssl rand -base64 32`).
4. Create the tables and load the 200 gifts:
   ```sh
   npm install
   npx vercel link
   npx vercel env pull .env.local
   npm run db:setup
   ```
   It is safe to run again: it never overwrites existing gifts.
5. Redeploy, then open `https://<your-site>/`.

## Local development

```sh
npx vercel dev     # runs the site and the api/ functions together
```

`npm run dev` alone runs only the frontend, without the API.

## Files

- `db/schema.sql`, `db/seed.sql`: tables and the original gift list (1–100 small, 101–200 big)
- `api/session.ts`: owner login/logout
- `api/admin/links.ts`, `api/admin/gifts.ts`: dashboard API (owner only)
- `api/claim/[token].ts`: customer claim API
- `src/pages/`: Claim (wheel + reveal), Admin (dashboard, served at `/`)
