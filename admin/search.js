import { h, card, toast, dropdown } from './ui.js'
import { api, can, form, ask, route } from './app.js'

// how the game looks on Google and in shared links, and the switches that go with it
export async function search(body) {
  const d = await api('search'), own = can('search:2'), save = b => api('search', { method: 'PATCH', body: b }), host = new URL(d.site).host
  const pic = k => k === 'own' ? fresh || `/share-${d.own}.jpg` : k === 'logo' ? '/ui/places/bike-abuja-800.webp' : k === 'game' ? '/ui/places/bike-abuja-game-800.webp' : `/ui/p-${k}.webp`
  let share = d.share, fresh = null // a picture chosen but not saved yet
  const title = h('input', { type: 'text', name: 'title', value: d.title, maxlength: 70, disabled: !own, oninput: draw }), desc = h('textarea', { name: 'desc', rows: 3, maxlength: 200, disabled: !own, oninput: draw }, d.desc)
  const nt = h('small'), nd = h('small'), gt = h('b'), gd = h('p'), st = h('b'), sd = h('p'), im = h('img', { alt: '', width: 1200, height: 630 })
  function draw() {
    const t = title.value.trim() || d.defaults.title, x = desc.value.trim() || d.defaults.desc
    gt.textContent = st.textContent = t; gd.textContent = sd.textContent = x; im.src = pic(share)
    nt.textContent = `${title.value.trim().length} characters. Up to about 60 shows in full.`; nd.textContent = `${desc.value.trim().length} characters. Up to about 155 shows in full.`
  }
  const choice = h('div'), bad = h('p.err', { role: 'alert', hidden: true })
  const list = () => choice.replaceChildren(dropdown({ label: 'Picture for shared links', value: share, disabled: !own, pick: v => { share = v; draw() } }, d.own || fresh ? [['own', 'Your own picture'], ...d.shares] : d.shares))
  const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true, 'aria-label': 'Your own picture', onchange: async () => {
    const f = file.files[0]; file.value = ''; if (!f) return; bad.hidden = true
    try { fresh = await fit(f); share = 'own'; list(); draw(); toast('Press Save to use this picture') } catch (e) { bad.textContent = e.message; bad.hidden = false }
  } }), pickB = h('button.b.min', { type: 'button', onclick: () => file.click() }, d.own ? 'Replace your picture' : 'Upload your own picture')
  list(); draw()
  const words = form([h('label', null, 'Title', title, nt), h('label', null, 'Description', desc, nd), h('div.lab', null, h('span', null, 'Picture for shared links'), choice, own && h('div.pickup', null, pickB, file, h('small', null, 'JPG, PNG or WebP. Best at 1200 by 630. Other shapes are cut to fit from the middle.')), bad)], 'Save', async v => { if (fresh && share === 'own') await api('search/picture', { method: 'POST', body: { picture: fresh } }); await save({ ...v, share }); toast('Saved'); route() },
    h('button.b', { type: 'button', onclick: () => { title.value = d.defaults.title; desc.value = d.defaults.desc; draw() } }, 'Use the original words'))
  const code = form([h('label', null, 'Google code', h('input', { type: 'text', name: 'google', value: d.google, autocomplete: 'off', spellcheck: 'false', placeholder: '<meta name="google-site-verification" …', disabled: !own }))], 'Save', async v => { await save(v); toast('Saved'); route() })
  const boss = can('owner'), tag = form([h('label', null, 'Google tag', h('textarea', { name: 'tag', rows: 3, spellcheck: 'false', placeholder: 'Paste the whole tag, or just its ID, such as GTM-ABC1234', disabled: !boss }, d.tag))], 'Save', async v => { await save(v); toast(v.tag.trim() ? 'Google tag saved' : 'Google tag removed'); route() })
  const header = form([h('label', null, 'Header code', h('textarea.code', { name: 'header', rows: 7, maxlength: 10000, spellcheck: 'false', autocapitalize: 'off', placeholder: '<meta name="…" content="…">\n<script src="…"></script>', disabled: !boss }, d.header))], 'Save', async v => { await save(v); toast(v.header.trim() ? 'Header code saved' : 'Header code removed'); route() })
  if (!boss) for (const f of [tag, header]) f.querySelector('.actions').remove()
  if (!own) for (const f of [words, code]) f.querySelector('.actions').remove()
  const out = h('div', { 'aria-live': 'polite' }), check = h('button.b', { type: 'button', disabled: !d.live, onclick: async () => {
    check.disabled = true; out.replaceChildren(h('p.mute', null, 'Checking…'))
    try { const r = await api('search/check', { method: 'POST' }); out.replaceChildren(h('ul.checks', null, r.rows.map(q => h('li', { class: q.ok ? 'ok' : 'no' }, h('span.pill' + (q.ok ? '' : '.off'), null, q.ok ? 'Good' : 'Fix'), h('span', null, q.name, q.why && h('small', null, q.why)))))) } catch (e) { out.replaceChildren(h('p.err', null, e.message)) }
    check.disabled = false
  } }, 'Check the site now')
  body.append(h('div.grid', null, !own && h('p.card', null, 'You can see these but not change them.'),
    card('c7', 'Words and picture', 'What people read before they open the game.', words),
    h('section.card.c5.previews', null, h('h2', null, 'On Google'), h('div.gres', null, h('div.site', null, h('i', null, h('img', { src: '/icon-192.png?v=2', alt: '', width: 18, height: 18 })), h('span', null, 'Bike Abuja', h('small', null, d.site))), gt, gd), h('h2', null, 'In WhatsApp, X and Facebook'), h('div.sres', null, im, h('div', null, h('small', null, host), st, sd)), h('p.small.mute', null, 'Google sometimes writes its own words to fit a search.')),
    card('c6', 'Check the site', `${d.pages} pages are ready for Google. This looks at the real site from outside.`, check, !d.live && h('p.small.mute', { style: 'margin-top:12px' }, 'Works once the game is online.'), out),
    card('c6', 'Tell Google about the game', 'Do this once. Google then shows which searches bring people in.', h('ol.steps', null,
      h('li', null, 'Open ', h('a', { href: 'https://search.google.com/search-console', target: '_blank', rel: 'noopener' }, 'Google Search Console'), ' and add ', h('b', null, d.site + '/'), ' as a “URL prefix”.'),
      h('li', null, 'Choose “HTML tag”, copy the line it gives you, paste it here and save.'), h('li', null, 'Go back to Google and press Verify.'), h('li', null, 'Open Sitemaps there and add ', h('b', null, 'sitemap.xml'), '.')), code),
    h('section.card.set', null, h('div', null, h('h2', null, 'Google tag'), h('p', null, 'For Google Tag Manager, Analytics or Ads. It goes on every page of the site, but not in this hub.')), h('div', null, h('p', null, d.tag ? [h('span.pill', null, 'On'), ' ', h('b', null, d.tag)] : h('span.pill.off', null, 'Not set')), tag,
      h('p.small.mute', { style: 'margin-top:12px' }, boss ? 'It loads only on ' + host + '. It stays off for players who turned off sharing, and in any browser where you left out your own visits in Settings. To remove it, empty the box and save.' : 'Only a super admin can change this.'))),
    h('section.card.set', null, h('div', null, h('h2', null, 'Header code'), h('p', null, 'For any other code a service asks you to put in the header, such as a Facebook pixel or a Bing or Pinterest code. It goes on every page of the site, but not in this hub.')), h('div', null, header,
      h('p.small.mute', { style: 'margin-top:12px' }, boss ? 'Paste only code from services you trust: it can change what the site does. Unlike the Google tag, it also runs for players who turned off sharing. Put several codes one under the other. To remove it, empty the box and save.' : 'Only a super admin can change this.'))),
    h('section.card.set', null, h('div', null, h('h2', null, 'Show the game on Google'), h('p', null, 'Turning this off takes the game out of search results. People with the link can still play.')), h('div', null, h('label.check', null, h('input', { type: 'checkbox', checked: d.open, disabled: !own, onchange: async e => {
      const el = e.target, go = async v => { try { await save({ open: v }); toast('Saved') } catch (x) { el.checked = !v; toast(x.message) } }
      if (el.checked) return go(true)
      el.checked = true; ask('Take the game off Google?', 'It can take days or weeks to come back after you turn this on again.', 'Take it off', async () => { await save({ open: false }); el.checked = false; toast('Saved') })
    } }), h('span', null, 'Let Google and other search engines list the game'))))))
}

// cut to the shape links use and make it small enough to load at once
async function fit(f) {
  const W = 1200, H = 630; let i; try { i = await createImageBitmap(f) } catch { throw new Error('This file could not be opened as a picture. Use a JPG, PNG or WebP.') }
  if (i.width < 600 || i.height < 315) throw new Error(`This picture is too small (${i.width} by ${i.height}). Use one at least 600 by 315.`)
  const c = document.createElement('canvas'), g = c.getContext('2d'), k = Math.max(W / i.width, H / i.height); c.width = W; c.height = H
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(i, (W - i.width * k) / 2, (H - i.height * k) / 2, i.width * k, i.height * k)
  for (const q of [.86, .76, .64, .5]) { const t = c.toDataURL('image/jpeg', q); if (t.length < 420e3 || q === .5) return t } // WhatsApp skips pictures that are much heavier
}
