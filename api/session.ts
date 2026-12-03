// Owner login.  GET: am I logged in?  POST: log in.  DELETE: log out.
import { clearedCookie, isAdmin, passwordMatches, sessionCookie } from './_lib/auth.js'
import { body, HttpError, route } from './_lib/http.js'

export default route({
  async GET(req, res) {
    res.json({ authed: isAdmin(req) })
  },

  async POST(req, res) {
    const password = body(req).password
    if (typeof password !== 'string' || !passwordMatches(password)) {
      await new Promise((r) => setTimeout(r, 800)) // slow down guessing
      throw new HttpError(401, 'That password is not right.')
    }
    res.setHeader('Set-Cookie', sessionCookie())
    res.json({ authed: true })
  },

  async DELETE(_req, res) {
    res.setHeader('Set-Cookie', clearedCookie())
    res.json({ authed: false })
  },
})
