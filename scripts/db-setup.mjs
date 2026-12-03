// Creates the tables and, if the gifts table is empty, loads the original 200 gifts.
// Run with: npm run db:setup   (reads DATABASE_URL from .env.local)
import { readFile } from 'node:fs/promises'
import pg from 'pg'

const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL is not set. Run `vercel env pull .env.local` first.')
  process.exit(1)
}

const client = new pg.Client({ connectionString: url })
await client.connect()
try {
  await client.query(await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8'))
  console.log('Tables ready.')

  const { rows } = await client.query('SELECT COUNT(*)::int AS n FROM gifts')
  if (rows[0].n === 0) {
    await client.query(await readFile(new URL('../db/seed.sql', import.meta.url), 'utf8'))
    console.log('Loaded the 200 gifts.')
  } else {
    console.log(`Gifts already present (${rows[0].n}); seed skipped.`)
  }
} finally {
  await client.end()
}
