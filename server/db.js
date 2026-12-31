// Storage: one SQLite file, built into Node. Everything the portal shows is worked out from these tables.
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { sortRoles } from './roles.js'

const SCHEMA = `
CREATE TABLE IF NOT EXISTS visitors(id TEXT PRIMARY KEY, first INTEGER NOT NULL, last INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(
  id TEXT PRIMARY KEY, visitor TEXT NOT NULL, started INTEGER NOT NULL, last INTEGER NOT NULL, seq INTEGER NOT NULL DEFAULT 0,
  again INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 0,
  country TEXT, region TEXT, city TEXT, lang TEXT, device TEXT, os TEXT, browser TEXT, screen TEXT,
  ref TEXT, source TEXT, medium TEXT, campaign TEXT,
  ready INTEGER NOT NULL DEFAULT 0, load_ms INTEGER, fps REAL, rides INTEGER NOT NULL DEFAULT 0,
  ride_s INTEGER NOT NULL DEFAULT 0, dist REAL NOT NULL DEFAULT 0, area TEXT, bike TEXT);
CREATE INDEX IF NOT EXISTS sessions_started ON sessions(started);
CREATE INDEX IF NOT EXISTS sessions_last ON sessions(last);
CREATE INDEX IF NOT EXISTS sessions_visitor ON sessions(visitor, started);
CREATE TABLE IF NOT EXISTS rides(session TEXT NOT NULL, n INTEGER NOT NULL, started INTEGER NOT NULL, place TEXT NOT NULL, bike TEXT NOT NULL, PRIMARY KEY(session, n));
CREATE TABLE IF NOT EXISTS areas(session TEXT NOT NULL, name TEXT NOT NULL, secs REAL NOT NULL, dist REAL NOT NULL, PRIMARY KEY(session, name));
CREATE TABLE IF NOT EXISTS streets(session TEXT NOT NULL, name TEXT NOT NULL, secs REAL NOT NULL, dist REAL NOT NULL, PRIMARY KEY(session, name));
CREATE TABLE IF NOT EXISTS bikes(session TEXT NOT NULL, name TEXT NOT NULL, secs REAL NOT NULL, dist REAL NOT NULL, top REAL NOT NULL DEFAULT 0, PRIMARY KEY(session, name));
CREATE TABLE IF NOT EXISTS riders(session TEXT NOT NULL, name TEXT NOT NULL, secs REAL NOT NULL, dist REAL NOT NULL, PRIMARY KEY(session, name));
CREATE TABLE IF NOT EXISTS cells(session TEXT NOT NULL, x INTEGER NOT NULL, z INTEGER NOT NULL, secs REAL NOT NULL, PRIMARY KEY(session, x, z));
CREATE TABLE IF NOT EXISTS events(session TEXT NOT NULL, name TEXT NOT NULL, value TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(session, name, value));
CREATE TABLE IF NOT EXISTS errors(session TEXT NOT NULL, message TEXT NOT NULL, place TEXT NOT NULL, n INTEGER NOT NULL, last INTEGER NOT NULL, PRIMARY KEY(session, message, place));

CREATE TABLE IF NOT EXISTS roles(id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, perms TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS admins(
  id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN('owner','admin','viewer')),
  pass TEXT NOT NULL, pass_at INTEGER NOT NULL, totp TEXT, totp_new TEXT, totp_step INTEGER NOT NULL DEFAULT 0, recovery TEXT NOT NULL DEFAULT '[]',
  active INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL, seen INTEGER);
CREATE TABLE IF NOT EXISTS logins(id INTEGER PRIMARY KEY, token TEXT NOT NULL UNIQUE, admin INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE, created INTEGER NOT NULL, last INTEGER NOT NULL, ip TEXT, agent TEXT);
CREATE TABLE IF NOT EXISTS links(
  id INTEGER PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN('invite','reset')), token TEXT NOT NULL UNIQUE, email TEXT NOT NULL COLLATE NOCASE, role TEXT,
  admin INTEGER REFERENCES admins(id) ON DELETE CASCADE, by_id INTEGER, by_name TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, at INTEGER NOT NULL, who TEXT NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '', ip TEXT);
CREATE TABLE IF NOT EXISTS photos(admin INTEGER PRIMARY KEY REFERENCES admins(id) ON DELETE CASCADE, id TEXT NOT NULL, data BLOB NOT NULL);
CREATE TABLE IF NOT EXISTS alerts(id INTEGER PRIMARY KEY, key TEXT NOT NULL UNIQUE, at INTEGER NOT NULL, kind TEXT NOT NULL, area TEXT NOT NULL, level TEXT NOT NULL, title TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '', page TEXT, who TEXT);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
`
export const USAGE = ['visitors', 'sessions', 'rides', 'areas', 'streets', 'bikes', 'riders', 'cells', 'events', 'errors']
const DEFAULTS = { collect: '1', keep_days: '395', seo_open: '1' }

export function openDb(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const raw = new DatabaseSync(file)
  raw.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=4000; PRAGMA secure_delete=ON;')
  raw.exec(SCHEMA)
  if (!raw.prepare('PRAGMA table_info(admins)').all().some(c => c.name === 'role_id')) raw.exec('ALTER TABLE admins ADD COLUMN role_id INTEGER REFERENCES roles(id)')
  const has = raw.prepare('PRAGMA table_info(admins)').all().map(c => c.name)
  if (!has.includes('alerts_seen')) raw.exec('ALTER TABLE admins ADD COLUMN alerts_seen INTEGER NOT NULL DEFAULT 0')
  if (!has.includes('alerts_off')) raw.exec("ALTER TABLE admins ADD COLUMN alerts_off TEXT NOT NULL DEFAULT ''")
  const cache = new Map()
  const q = sql => { let s = cache.get(sql); if (!s) cache.set(sql, s = raw.prepare(sql)); return s }
  const db = {
    raw,
    all: (sql, ...a) => q(sql).all(...a),
    get: (sql, ...a) => q(sql).get(...a),
    run: (sql, ...a) => q(sql).run(...a),
    tx(fn) { raw.exec('BEGIN IMMEDIATE'); try { const r = fn(); raw.exec('COMMIT'); return r } catch (e) { raw.exec('ROLLBACK'); throw e } },
    setting: k => db.get('SELECT value FROM settings WHERE key=?', k)?.value ?? DEFAULTS[k],
    set: (k, v) => db.run('INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', k, String(v)),
    log: (who, action, detail = '', ip = null) => db.run('INSERT INTO audit(at,who,action,detail,ip) VALUES(?,?,?,?,?)', Date.now(), who, action, detail, ip),
    // old visits are removed for good; people who have not been back since go too
    purge() {
      const cut = Date.now() - Number(db.setting('keep_days')) * 864e5
      return db.tx(() => {
        for (const t of USAGE) if (t !== 'visitors' && t !== 'sessions') db.run(`DELETE FROM ${t} WHERE session IN(SELECT id FROM sessions WHERE started<?)`, cut)
        const n = db.run('DELETE FROM sessions WHERE started<?', cut).changes
        db.run('DELETE FROM visitors WHERE id NOT IN(SELECT visitor FROM sessions)')
        db.run('DELETE FROM links WHERE expires<?', Date.now() - 7 * 864e5)
        return Number(n)
      })
    },
    erase() { db.tx(() => { for (const t of USAGE) db.run(`DELETE FROM ${t}`); db.run("DELETE FROM alerts WHERE kind NOT IN('team','security')"); db.run("DELETE FROM settings WHERE key='alerts_peak'") }) },
    close: () => raw.close()
  }
  sortRoles(db); return db
}
