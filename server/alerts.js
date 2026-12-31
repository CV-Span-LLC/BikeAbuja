// What the bell in the hub rings for. The rules look at the same tables as the figures, about once a minute.
// Each alert has a key, so the same thing is never announced twice, and an area, so people only hear about pages they may open.
import { HIDDEN } from './catalog.js'
import { dayOf, dayStart } from './stats.js'

export const KINDS = [
  { key: 'crowd', name: 'Busy moments', note: 'A new record, or far more visits than usual' },
  { key: 'milestone', name: 'Milestones', note: 'Round numbers of people and rides, and your best days' },
  { key: 'reach', name: 'New countries and sites', note: 'The first visit from a country, or a new site sending people' },
  { key: 'game', name: 'Game moments', note: 'Someone finds every hidden place' },
  { key: 'health', name: 'Problems in the game', note: 'New errors, trouble loading, or no visits at all' },
  { key: 'team', name: 'Team and settings', note: 'Someone joins, a role changes, counting is turned off' },
  { key: 'security', name: 'Sign-in warnings', note: 'Repeated wrong passwords, recovery codes used' }
]
const MIN = 6e4, HOUR = 36e5, DAY = 864e5, n = v => v.toLocaleString('en-GB'), some = (v, one, many = one + 's') => `${n(v)} ${v === 1 ? one : many}`
const PEOPLE = [10, 50, 100, 250, 500, 1e3, 2500, 5e3, 1e4, 25e3, 5e4, 1e5, 25e4, 5e5, 1e6], RIDES = [100, 500, 1e3, 5e3, 1e4, 5e4, 1e5, 5e5, 1e6]
const place = new Intl.DisplayNames(['en'], { type: 'region' })
// what somebody on the team did: [kind, page it belongs to, level, words]
const DONE = {
  'Accepted an invitation': ['team', 'team', 'good', w => `${w} joined the team`], 'Changed a role': ['team', 'team', 'info', w => `${w} changed someone’s role`], 'Changed what a role can do': ['team', 'team', 'info', w => `${w} changed a role`],
  'Removed someone': ['team', 'team', 'info', w => `${w} removed someone from the team`], 'Paused access': ['team', 'team', 'info', w => `${w} paused someone’s access`],
  'Stopped counting visits': ['team', 'settings', 'warn', w => `${w} stopped counting visits`], 'Deleted all visit data': ['team', 'settings', 'warn', w => `${w} deleted all visit data`],
  'Took the game off Google': ['team', 'search', 'warn', w => `${w} took the game off Google`], 'Changed the Google search details': ['team', 'search', 'info', w => `${w} changed the Google search details`],
  'Used a recovery code': ['security', 'activity', 'warn', w => `${w} signed in with a recovery code`], 'Turned off two-step sign-in': ['security', 'activity', 'warn', w => `${w} turned off two-step sign-in`]
}

export function makeAlerts(db) {
  // the first time, everything already true is noted without ringing
  let quiet = false, last = 0
  const add = (key, kind, area, level, title, detail = '', { page = area, who = null, at = Date.now() } = {}) => {
    if (db.get('SELECT 1 FROM alerts WHERE key=?', key)) return
    // visit reports come from outside, so nobody may fill the bell with made-up errors or sites
    if (!quiet && who === null && db.get("SELECT count(*) c FROM alerts WHERE kind=? AND at>? AND title<>''", kind, at - DAY).c >= 12) return
    db.run('INSERT INTO alerts(key,at,kind,area,level,title,detail,page,who) VALUES(?,?,?,?,?,?,?,?,?)', key, at, kind, area, level, quiet ? '' : title, quiet ? '' : detail, page, who)
  }
  const reached = (name, total, steps, word, area) => { const got = steps.filter(s => total >= s); got.forEach((s, i) => { if (i < got.length - 1) { const was = quiet; quiet = true; add(`${name}:${s}`, 'milestone', area, 'good', ''); quiet = was } else add(`${name}:${s}`, 'milestone', area, 'good', `${n(s)} ${word} so far`, `Bike Abuja just passed ${n(s)} ${word}.`) }) }

  function visits(now) {
    const on = db.get('SELECT count(*) c FROM sessions WHERE last>?', now - MIN).c, peak = Number(db.setting('alerts_peak')) || 0
    if (on > peak) { db.set('alerts_peak', on); if (on >= 5) add(`peak:${Math.floor(now / HOUR * 2)}`, 'crowd', 'live', 'good', `New record: ${on} people in the game at once`, peak ? `The most before was ${peak}.` : '') }
    const hour = db.get('SELECT count(*) c, coalesce(avg(ready),1) ready FROM sessions WHERE started>? AND started<?', now - HOUR, now - 2 * MIN), usual = db.get('SELECT count(*) c FROM sessions WHERE started>?', now - 14 * DAY).c / 336
    if (hour.c >= 15 && hour.c > usual * 4) add('rush:' + dayOf(now), 'crowd', 'live', 'good', 'Far more visits than usual', `${n(hour.c)} in the last hour. A usual hour brings about ${n(Math.max(1, Math.round(usual)))}.`)
    if (hour.c >= 10 && hour.ready < .7) add('load:' + dayOf(now), 'health', 'health', 'bad', 'The city is not loading for many people', `${Math.round((1 - hour.ready) * 100)}% of visits in the last hour did not finish loading.`)
    const newest = db.get('SELECT max(started) t FROM sessions').t, week = db.get('SELECT count(*) c FROM sessions WHERE started>?', now - 8 * DAY).c
    if (newest && now - newest > DAY && week >= 70 && db.setting('collect') === '1') add('silent:' + dayOf(newest), 'health', 'health', 'bad', 'No visits for a whole day', 'Open the game and check that it works.')
    reached('people', db.get('SELECT count(*) c FROM visitors').c, PEOPLE, 'people', 'overview')
    reached('rides', db.get('SELECT coalesce(sum(rides),0) c FROM sessions').c, RIDES, 'rides', 'overview')
    const y = dayOf(now - DAY); if (db.setting('alerts_day') !== y) {
      db.set('alerts_day', y); const a = dayStart(y), got = db.get('SELECT count(*) c FROM sessions WHERE started>=? AND started<?', a, a + DAY).c
      const best = db.get(`SELECT coalesce(max(c),0) m FROM (SELECT count(*) c FROM sessions WHERE started<? GROUP BY CAST((started+${HOUR})/${DAY} AS INTEGER))`, a).m
      if (got >= 20 && got > best && best) add('best:' + y, 'milestone', 'overview', 'good', 'Yesterday was your best day yet', `${some(got, 'visit')}. The best before was ${n(best)}.`)
    }
    for (const r of db.all('SELECT DISTINCT country c FROM sessions WHERE country IS NOT NULL AND last>?', quiet ? 0 : now - HOUR)) add('country:' + r.c, 'reach', 'audience', 'good', `First visit from ${place.of(r.c)}`)
    for (const r of db.all('SELECT ref, count(DISTINCT visitor) c FROM sessions WHERE ref IS NOT NULL AND ref IN(SELECT ref FROM sessions WHERE last>?) GROUP BY ref HAVING c>=3', quiet ? 0 : now - HOUR)) add('ref:' + r.ref, 'reach', 'sources', 'info', `${r.ref} is sending people`, `${some(r.c, 'person', 'people')} came from there so far.`)
    for (const r of db.all('SELECT message m, place p, count(DISTINCT session) c FROM errors WHERE message IN(SELECT message FROM errors WHERE last>?) GROUP BY message, place HAVING c>=2', quiet ? 0 : now - HOUR)) add(`error:${r.p}:${r.m}`, 'health', 'health', 'bad', 'A new error in the game', `${r.m.slice(0, 120)} (${some(r.c, 'visit')})`)
    for (const r of db.all("SELECT s.visitor v, count(DISTINCT e.value) c FROM events e JOIN sessions s ON s.id=e.session WHERE e.name='found' AND s.visitor IN(SELECT id FROM visitors WHERE last>?) GROUP BY s.visitor HAVING c>=?", quiet ? 0 : now - 10 * MIN, Object.keys(HIDDEN).length)) add('all:' + r.v, 'game', 'behaviour', 'good', `Someone found all ${Object.keys(HIDDEN).length} hidden places`, '', { page: 'moments' })
  }
  function people(now) {
    const from = Number(db.setting('alerts_audit') ?? -1), top = db.get('SELECT coalesce(max(id),0) m FROM audit').m
    if (from >= 0 && top > from) for (const r of db.all('SELECT * FROM audit WHERE id>? AND id<=? ORDER BY id LIMIT 200', from, top)) {
      const d = DONE[r.action]; if (d) add('audit:' + r.id, d[0], d[1], d[2], d[3](r.who), r.detail, { who: r.who, at: r.at })
      if (r.action === 'Failed sign-in' && db.get("SELECT count(*) c FROM audit WHERE action='Failed sign-in' AND who=? AND at>?", r.who, r.at - 15 * MIN).c >= 3) add(`fail:${r.who}:${Math.floor(r.at / HOUR)}`, 'security', 'activity', 'bad', `Repeated failed sign-ins for ${r.who}`, 'Three or more in 15 minutes. If it was not them, they should change their password.', { who: '', at: r.at })
    }
    if (from !== top) db.set('alerts_audit', top)
  }
  const check = (now = Date.now()) => { last = now; db.tx(() => { quiet = !db.get("SELECT 1 FROM settings WHERE key='alerts_on'"); try { visits(now); people(now) } finally { if (quiet) db.set('alerts_on', 1); quiet = false } }) }
  const mine = (me, allows, all) => { const off = me.alerts_off.split(','); return db.all("SELECT * FROM alerts WHERE title<>'' AND at>? ORDER BY id DESC LIMIT 300", Date.now() - 90 * DAY).filter(a => allows(me, a.area) && a.who !== me.name && a.at >= me.created && (all || !off.includes(a.kind))) }
  return {
    check, kinds: (me, allows) => KINDS.filter(k => AREA[k.key].some(a => allows(me, a))).map(k => ({ ...k, on: !me.alerts_off.split(',').includes(k.key) })),
    list(me, allows, limit = 100) {
      if (Date.now() - last > 1e4) check()
      const rows = mine(me, allows); return { items: rows.slice(0, limit).map(a => ({ id: a.id, at: a.at, kind: a.kind, level: a.level, title: a.title, detail: a.detail, page: a.page, fresh: a.id > me.alerts_seen })), unseen: rows.filter(a => a.id > me.alerts_seen).length }
    }
  }
}
const AREA = { crowd: ['live'], milestone: ['overview'], reach: ['audience', 'sources'], game: ['behaviour'], health: ['health'], team: ['team', 'settings', 'search'], security: ['activity'] }
