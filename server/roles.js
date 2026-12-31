// What a role may open in the hub. 0 is no access, 1 is see, 2 is see and change. A super admin (stored as 'owner') may do everything.
// `max` is the highest level that makes sense for an area; `set` says what "change" means there.
export const AREAS = [
  { key: 'overview', name: 'Overview', group: 'Figures', max: 1 }, { key: 'live', name: 'Live now', group: 'Figures', max: 1 }, { key: 'audience', name: 'People', group: 'Figures', max: 1 }, { key: 'places', name: 'Map and regions', group: 'Figures', max: 1 },
  { key: 'bikes', name: 'Riders and bikes', group: 'Figures', max: 1 }, { key: 'behaviour', name: 'Journey and moments', group: 'Figures', max: 1 }, { key: 'sources', name: 'Sources', group: 'Figures', max: 1 }, { key: 'health', name: 'Performance', group: 'Figures', max: 1 },
  { key: 'export', name: 'Download visits', group: 'Figures', max: 1 },
  { key: 'search', name: 'Google search', group: 'Hub', max: 2, set: 'Change the title, words, pictures and whether Google lists the game' },
  { key: 'team', name: 'Team', group: 'Hub', max: 2, set: 'Invite and manage people who have no more access than they do' },
  { key: 'activity', name: 'Activity log', group: 'Hub', max: 1 },
  { key: 'settings', name: 'Settings', group: 'Hub', max: 2, set: 'Turn counting on or off and choose how long visits are kept' }
]
export const FIGURES = ['overview', 'live', 'audience', 'places', 'bikes', 'behaviour', 'sources', 'health']
const every = level => Object.fromEntries(AREAS.map(a => [a.key, Math.min(a.max, level)]))
export const ALL = every(2)
// the two roles the hub had before roles could be made; both can be changed or deleted
export const FIRST = { admin: ['Admin', { ...every(1), team: 2 }], viewer: ['Viewer', { ...every(0), ...Object.fromEntries(FIGURES.map(k => [k, 1])), team: 1 }] }

export const read = text => { let p = {}; try { p = JSON.parse(text) || {} } catch { } return Object.fromEntries(AREAS.map(a => [a.key, Math.min(a.max, Math.max(0, Math.trunc(Number(p[a.key])) || 0))])) }
// nobody may hand out, or act on, more access than they have
export const covers = (mine, theirs) => AREAS.every(a => mine[a.key] >= theirs[a.key])

// People and invitations from before roles had their own table. The old column stays at 'viewer' for everyone but super admins:
// if an older version of the server is ever put back, it gives them the least access, not the most.
export function sortRoles(db) {
  db.tx(() => {
    if (!db.get("SELECT 1 FROM settings WHERE key='roles_made'")) { for (const [n, p] of Object.values(FIRST)) db.run('INSERT INTO roles(name,perms,created) VALUES(?,?,?)', n, JSON.stringify(p), Date.now()); db.set('roles_made', 1) }
    const id = k => db.get('SELECT id FROM roles WHERE name=?', FIRST[k][0])?.id ?? null
    for (const k of ['admin', 'viewer']) {
      db.run("UPDATE admins SET role_id=?, role='viewer' WHERE role=? AND role_id IS NULL", id(k), k)
      if (id(k)) db.run("UPDATE links SET role=? WHERE kind='invite' AND role=?", String(id(k)), k); else db.run("DELETE FROM links WHERE kind='invite' AND role=?", k)
    }
  })
}
