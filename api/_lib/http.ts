import type { VercelRequest, VercelResponse } from '@vercel/node'

/** An error whose message is safe to show to the person using the app. */
export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type Handler = (req: VercelRequest, res: VercelResponse) => Promise<unknown>

/** Routes by HTTP method and turns thrown errors into JSON responses. */
export function route(methods: Partial<Record<'GET' | 'POST' | 'PATCH' | 'DELETE', Handler>>) {
  return async (req: VercelRequest, res: VercelResponse) => {
    const fn = methods[req.method as keyof typeof methods]
    if (!fn) {
      res.setHeader('Allow', Object.keys(methods).join(', '))
      return res.status(405).json({ error: 'Method not allowed' })
    }
    res.setHeader('Cache-Control', 'no-store')
    try {
      await fn(req, res)
    } catch (err) {
      if (err instanceof HttpError) return res.status(err.status).json({ error: err.message })
      console.error(err)
      return res.status(500).json({ error: 'Something went wrong. Please try again.' })
    }
  }
}

export function body(req: VercelRequest): Record<string, unknown> {
  return req.body && typeof req.body === 'object' ? req.body : {}
}

export function text(value: unknown, field: string, { max, required }: { max: number; required?: boolean }) {
  const s = typeof value === 'string' ? value.trim() : ''
  if (required && !s) throw new HttpError(400, `${field} is required.`)
  if (s.length > max) throw new HttpError(400, `${field} is too long.`)
  return s || null
}

export function count(value: unknown, field: string, max: number) {
  const n = Number(value ?? 0)
  if (!Number.isInteger(n) || n < 0 || n > max) throw new HttpError(400, `${field} must be between 0 and ${max}.`)
  return n
}
