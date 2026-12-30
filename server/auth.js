// Passwords, sign-in sessions, two-step codes and one-time links.
import { scrypt, randomBytes, timingSafeEqual, createHash, createHmac } from 'node:crypto'
import { promisify } from 'node:util'
const kdf = promisify(scrypt), COST = { N: 2 ** 16, r: 8, p: 1, maxmem: 160 * 1024 * 1024 }

export const sha = s => createHash('sha256').update(s).digest('hex')
export const token = (n = 32) => randomBytes(n).toString('base64url')

export async function hashPassword(pw) {
  const salt = randomBytes(16), key = await kdf(pw.normalize('NFKC'), salt, 32, COST)
  return `s1$${salt.toString('base64')}$${key.toString('base64')}`
}
let dummy
// takes as long for an unknown account as for a real one, so nobody can find out which emails exist
export async function checkPassword(pw, stored) {
  stored ||= dummy ||= await hashPassword(token())
  const [, salt, key] = stored.split('$'), want = Buffer.from(key, 'base64')
  const got = await kdf(String(pw).slice(0, 256).normalize('NFKC'), Buffer.from(salt, 'base64'), 32, COST)
  return timingSafeEqual(got, want)
}
const COMMON = /^(.)\1+$|password|qwerty|letmein|welcome|admin|123456|abcdef|iloveyou|abujaride/i
export function passwordProblem(pw, email = '', name = '') {
  if (typeof pw !== 'string' || pw.length < 12) return 'Use at least 12 characters.'
  if (pw.length > 256) return 'Use 256 characters or fewer.'
  const low = pw.toLowerCase(), own = [email.split('@')[0], ...name.split(/\s+/)].filter(w => w.length > 3)
  if (own.some(w => low.includes(w.toLowerCase()))) return 'Leave your name and email out of the password.'
  if (COMMON.test(pw) && pw.length < 20 || new Set(pw).size < 6) return 'That password is easy to guess. Try three or four unrelated words.'
  return null
}

// two-step sign-in: the standard six-digit codes every authenticator app makes (RFC 6238)
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
export function newSecret() { let s = ''; for (const b of randomBytes(32)) s += B32[b & 31]; return s }
const unbase = s => { let v = 0, n = 0; const o = []; for (const c of s) { v = v << 5 | B32.indexOf(c); n += 5; if (n >= 8) { o.push(v >>> n - 8 & 255); n -= 8; v &= (1 << n) - 1 } } return Buffer.from(o) }
export function totp(secret, step) {
  const m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(step))
  const h = createHmac('sha1', unbase(secret)).update(m).digest(), o = h[19] & 15
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0')
}
// returns the time step that matched, or 0. A code works once: steps up to `used` are refused.
export function checkTotp(secret, code, used = 0) {
  const now = Math.floor(Date.now() / 30000); code = String(code || '').replace(/\s/g, '')
  if (!/^\d{6}$/.test(code)) return 0
  for (const s of [now, now - 1, now + 1]) if (s > used && timingSafeEqual(Buffer.from(totp(secret, s)), Buffer.from(code))) return s
  return 0
}
export function recoveryCodes() { return Array.from({ length: 8 }, () => { const h = randomBytes(5).toString('hex'); return h.slice(0, 5) + '-' + h.slice(5) }) }

// how often something may be tried from one place; kept in memory only
export function limiter(max, ms) {
  const m = new Map()
  setInterval(() => { const t = Date.now(); for (const [k, v] of m) if (v.until < t) m.delete(k) }, 60000).unref()
  const cur = k => { const v = m.get(k); return v && v.until > Date.now() ? v : null }
  return {
    blocked: k => { const v = cur(k); return v && v.n >= max ? Math.ceil((v.until - Date.now()) / 1000) : 0 },
    hit(k, n = 1) { const v = cur(k); if (v) v.n += n; else m.set(k, { n, until: Date.now() + ms }); return this.blocked(k) },
    clear: k => m.delete(k)
  }
}
