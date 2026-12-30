// For someone with access to the server itself.
//   npm run rescue -- name@example.com   makes a new-password link and turns their two-step sign-in off
//   npm run backup -- file.db            writes a safe copy while the server is running
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { openDb } from './db.js'
import { sha, token } from './auth.js'

export function rescue(db, email) {
  const a = db.get('SELECT * FROM admins WHERE email=?', String(email || '').trim().toLowerCase()); if (!a) return null
  const t = token(), now = Date.now()
  db.tx(() => {
    db.run("UPDATE admins SET active=1, totp=NULL, recovery='[]' WHERE id=?", a.id); db.run('DELETE FROM logins WHERE admin=?', a.id); db.run("DELETE FROM links WHERE kind='reset' AND admin=?", a.id)
    db.run('INSERT INTO links(kind,token,email,role,admin,by_id,by_name,created,expires) VALUES(?,?,?,?,?,?,?,?,?)', 'reset', sha(t), a.email, null, a.id, a.id, 'Server', now, now + 36e5)
  }); db.log('Server', 'Made a rescue link', a.name, ''); return '/admin/#/reset/' + t
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.env.DATA_FILE || fileURLToPath(new URL('../server-data/ride.db', import.meta.url)), [what, x] = process.argv.slice(2)
  if (!existsSync(file)) { console.error('No data file at ' + file); process.exit(1) }
  const db = openDb(file)
  if (what === 'backup') { if (!x || existsSync(x)) { console.error(x ? 'That file is already there. Choose a new name.' : 'Say where to save it: npm run backup -- file.db'); process.exit(1) } db.run('VACUUM INTO ?', x); console.log('Saved ' + x) }
  else { const l = rescue(db, x); if (!l) { console.error('No account uses that email.'); process.exit(1) } console.log(`Open this within one hour, after your site address:\n${(process.env.PUBLIC_URL || '').replace(/\/$/, '')}${l}`) }
  db.close()
}
