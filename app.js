/* SoMe Planner. Static app, data in Supabase (tables smp_*). ?c=<token> is the client view, ?demo runs on local sample data. */
(function () {
'use strict';

const CFG = { url: 'https://nkfxqteujqatmzwbnxrn.supabase.co', key: 'sb_publishable_BWeioTLKbRV83mLM8oy9-w_uUhJr5zX', bucket: 'smp-media' };

/* Meta specs, checked against Meta's Ads Guide and Instagram's help pages 2026-12-22. */
const SPEC = {
  tolerance: 0.03,
  minWidth: 600, recWidth: 1080,
  maxBytes: { ad: 30 * 1048576, organic: 8 * 1048576 },
  gridRatio: 3 / 4,
  safe: { top: 14, bottom: 35, side: 6 },
  placements: {
    feed: { label: 'Feed', rec: '1080 × 1350 px (4:5)', ratios: { organic: [['1:1', 1], ['4:5', 0.8], ['3:4', 0.75], ['1.91:1', 1.91]], ad: [['1:1', 1], ['4:5', 0.8], ['1.91:1', 1.91]] } },
    stories: { label: 'Stories', rec: '1080 × 1920 px (9:16)', ratios: { organic: [['9:16', 0.5625]], ad: [['9:16', 0.5625]] } },
    reels: { label: 'Reels', rec: '1080 × 1920 px (9:16)', ratios: { organic: [['9:16', 0.5625]], ad: [['9:16', 0.5625]] } }
  },
  carousel: { ad: 10, organic: 20 },
  /* Video, from Meta's Ads Guide and publishing docs, checked 2026-12-22. Lengths in seconds. */
  video: { maxBytes: 4 * 1073741824, minWidth: 500, recWidth: 1080, minLength: 3, fps: [23, 60], storyCard: { ad: 15, organic: 60 }, reelsMax: { ad: 900, organic: 1200 }, reelsReach: 180, feedMax: { ad: 3600, organic: 14400 }, mentions: 20 },
  text: {
    caption: 2200, fold: 125, hashtags: 5, hashtagsMax: 30, alt: 1000,
    ad: { feed: { primary: 125, headline: 40, description: 30 }, stories: { primary: 125, headline: 40, description: 30 }, reels: { primary: 40, headline: 55, description: 30 } }
  },
  cta: ['No button', 'Learn more', 'Shop now', 'Sign up', 'Book now', 'Contact us', 'Download', 'Get offer', 'Get quote', 'Subscribe', 'Watch more', 'Apply now', 'Order now', 'See details', 'Send message', 'Send WhatsApp message', 'Get directions', 'Call now', 'Buy tickets', 'View event', 'Listen now', 'Donate now', 'Explore more', 'Get updates']
};
const STATUS = {
  draft: ['Draft', ''], in_review: ['In review', ''], changes_requested: ['Changes requested', '!'],
  approved: ['Approved', '✓'], published: ['Published', '✓']
};

/* ---------- helpers ---------- */
function h(tag, attrs) {
  const el = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') Object.assign(el.style, v);
    else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'hidden') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (let i = 2; i < arguments.length; i++) add(el, arguments[i]);
  return el;
}
function add(el, c) {
  if (c == null || c === false) return;
  if (Array.isArray(c)) c.forEach(function (x) { add(el, x); });
  else el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
}
function svg(d) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.appendChild(p);
  return s;
}
const IC = {
  heart: 'M12 20s-7-4.4-7-9.6A4 4 0 0 1 12 8a4 4 0 0 1 7 2.4C19 15.6 12 20 12 20z',
  comment: 'M20 12a8 8 0 0 1-11.8 7L4 20l1-4.2A8 8 0 1 1 20 12z',
  send: 'M21 3 10 14M21 3l-7 18-4-7-7-4z',
  save: 'M6 3h12v18l-6-4.5L6 21z',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .3-1.5-1.5L17 4l-3-1-1 2h-2L10 3 7 4l.5 2.8L6 8.3 4 8l-1 3 2 1v2l-2 1 1 3 2-.3 1.5 1.5L7 20l3 1 1-2h2l1 2 3-1-.5-2.8 1.5-1.5 2 .3 1-3-2-1z'
};
const pad = function (n) { return (n < 10 ? '0' : '') + n; };
const iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const parse = function (s) { const a = String(s).slice(0, 10).split('-'); return new Date(+a[0], a[1] - 1, +a[2]); };
const addDays = function (s, n) { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const monday = function (d) { d = new Date(d.getFullYear(), d.getMonth(), d.getDate()); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
function isoWeek(s) {
  const d = parse(s); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const w1 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d - w1) / 864e5 - 3 + ((w1.getDay() + 6) % 7)) / 7);
}
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function fmtRange(w) { const a = parse(w), b = parse(addDays(w, 6)); return a.getDate() + (a.getMonth() !== b.getMonth() ? ' ' + MON[a.getMonth()] : '') + ' to ' + b.getDate() + ' ' + MON[b.getMonth()] + ' ' + b.getFullYear(); }
function fmtDay(s) { const d = parse(s); return DAY[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; }
function fmtStamp(s) { const d = new Date(s); return d.getDate() + ' ' + MON[d.getMonth()] + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
const uid = function () { return crypto.randomUUID(); };
const clone = function (o) { return JSON.parse(JSON.stringify(o)); };
const mb = function (n) { return (n / 1048576).toFixed(1) + ' MB'; };
function toast(msg) { const t = h('div', { class: 'toast', role: 'status' }, msg); document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2200); }
function copy(text, what) { navigator.clipboard.writeText(text || '').then(function () { toast((what || 'Text') + ' copied'); }, function () { toast('Could not copy'); }); }
function dialog(title, body, buttons) {
  const scrim = h('div', { class: 'scrim' });
  const close = function () { scrim.remove(); };
  const foot = h('footer', null, buttons.map(function (b) {
    return h('button', { class: 'btn ' + (b.cls || ''), onclick: function () { if (!b.run || b.run(close) !== false) { if (!b.keep) close(); } } }, b.label);
  }));
  scrim.appendChild(h('div', { class: 'dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('header', null, title), h('div', { class: 'in' }, body), foot));
  scrim.addEventListener('mousedown', function (e) { if (e.target === scrim) close(); });
  document.body.appendChild(scrim);
  const f = scrim.querySelector('input, textarea'); if (f) f.focus();
  return close;
}
function confirmBox(title, text, yes, run) { dialog(title, h('p', null, text), [{ label: 'Cancel' }, { label: yes, cls: 'primary', run: function () { run(); } }]); }
function logo(run) { return h('button', { class: 'logo', type: 'button', title: 'Back to the overview', 'aria-label': 'Shiny Happy People, back to the overview', onclick: run }, h('img', { src: 'shp-logo-white.svg', alt: 'Shiny Happy People' })); }
const SUG = { caption: 'Caption', alt: 'Alt text', credit: 'Photo credit', primary: 'Primary text', headline: 'Headline', description: 'Description' };
function sugEl(m, acts) {
  const g = m.suggestion, st = g.state || 'open';
  return h('div', { class: 'sug ' + st },
    Object.keys(g.fields || {}).map(function (k) { const f = g.fields[k]; return h('div', { class: 'sug-f' }, h('span', { class: 'label' }, SUG[k] || k), h('div', { class: 'sug-2' }, h('div', { class: 'was' }, h('span', { class: 'cap' }, 'Now'), h('p', null, f.from || '(empty)')), h('div', { class: 'new' }, h('span', { class: 'cap' }, 'Suggested'), h('p', null, f.to || '(empty)')))); }),
    st === 'open' ? (acts || h('p', { class: 'sug-s' }, 'Waiting for the agency.')) : h('p', { class: 'sug-s' }, st === 'used' ? '✓ The suggested text is now used.' : 'Not used.'));
}
function msgEl(m, acts) { return h('div', { class: 'msg ' + m.role }, h('div', { class: 'who' }, h('b', null, m.author), ' · ' + fmtStamp(m.created_at)), m.suggestion ? [h('p', null, 'Suggested new text'), sugEl(m, acts)] : h('p', null, m.body)); }
function statusEl(s) { return h('span', { class: 'status ' + s }, h('span', { class: 'dot' }, STATUS[s][1]), STATUS[s][0]); }

/* ---------- data: demo backend (localStorage) ---------- */
function demoImage(w, hh, seed) {
  const c = document.createElement('canvas'); c.width = w / 2; c.height = hh / 2;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, c.width, c.height);
  g.addColorStop(0, 'hsl(0 0% ' + (20 + seed * 9) + '%)'); g.addColorStop(1, 'hsl(0 0% ' + (62 - seed * 7) + '%)');
  x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.arc(c.width * (0.3 + seed * 0.1), c.height * 0.42, c.width * 0.22, 0, 7); x.fill();
  return { url: c.toDataURL('image/jpeg', 0.7), path: '', w: w, h: hh, bytes: 2400000, type: 'image/jpeg', name: 'sample-' + seed + '.jpg', profile: 'sRGB' };
}
function demoStore() {
  const save = function () { try { localStorage.setItem('smp-demo', JSON.stringify(db)); } catch (e) { toast('Demo storage is full'); } };
  let db; try { db = JSON.parse(localStorage.getItem('smp-demo')); } catch (e) {}
  if (!db) {
    const c = { id: uid(), name: 'Demo Camera Co', handle: 'democamera', token: 'demo' + uid().replace(/-/g, '') + uid().replace(/-/g, ''), slots: ['', '', '', ''], archived: false };
    const w = monday(new Date());
    const post = function (slot, o) { return Object.assign({ id: uid(), client_id: c.id, week: w, slot: slot, publish_date: addDays(w, slot * 2), publish_time: '09:00', platform: 'meta', kind: 'organic', placement: 'feed', title: '', data: {}, media: [], notes: '', status: 'draft', approved_by: null, approved_at: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }, o); };
    const p1 = post(0, { title: 'New lens launch', status: 'in_review', media: [demoImage(1080, 1350, 1), demoImage(1080, 1350, 2)], data: { placements: ['feed', 'stories'], caption: 'Sharp where it matters. The new 35mm is built for the street, the studio and everything in between.\n\n#photography #35mm #streetphotography', alt: 'A camera with a 35mm lens on a concrete surface.' } });
    const p2 = post(1, { title: 'Repost: harbour at dawn', status: 'approved', approved_by: 'Anna', approved_at: new Date().toISOString(), media: [demoImage(1080, 1080, 3)], data: { caption: 'Harbour light at dawn, captured by @photographer.\n\n#repost #landscape', credit: '@photographer' } });
    const p3 = post(2, { title: 'Summer campaign ad', kind: 'ad', placement: 'reels', media: [demoImage(1080, 1920, 4)], data: { primary: 'See what the new sensor can do.', headline: 'Meet the new flagship', description: 'In stores now', cta: 'Learn more', url: 'https://example.com/flagship', video: 'https://example.com/reel' } });
    db = { clients: [c], posts: [p1, p2, p3], comments: [{ id: uid(), post_id: p1.id, created_at: new Date().toISOString(), author: 'Anna', role: 'client', body: 'Can we mention the launch date in the first line?' }] };
    save();
  }
  const ok = function (v) { return Promise.resolve(v == null ? null : clone(v)); };
  const byToken = function (t) { return db.clients.find(function (c) { return c.token === t && !c.archived; }); };
  return {
    demo: true,
    me: function () { return ok({ email: 'demo', name: 'Agency' }); },
    listClients: function () { return ok(db.clients.filter(function (c) { return !c.archived; })); },
    saveClient: function (c) { c = clone(c); if (!c.id) { c.id = uid(); c.token = uid().replace(/-/g, '') + uid().replace(/-/g, ''); db.clients.push(c); } else db.clients[db.clients.findIndex(function (x) { return x.id === c.id; })] = c; save(); return ok(c); },
    listPosts: function (cid, week) { const ps = db.posts.filter(function (p) { return p.client_id === cid && p.week === week; }); const ids = ps.map(function (p) { return p.id; }); return ok({ posts: ps, comments: db.comments.filter(function (m) { return ids.indexOf(m.post_id) >= 0; }) }); },
    listStats: function (cid, from, to) { return ok(db.posts.filter(function (p) { return p.client_id === cid && p.week >= from && p.week <= to; }).map(function (p) { return { week: p.week, slot: p.slot, status: p.status }; })); },
    savePost: function (p) { p = clone(p); p.updated_at = new Date().toISOString(); if (!p.id) { p.id = uid(); p.created_at = p.updated_at; db.posts.push(p); } else { const i = db.posts.findIndex(function (x) { return x.id === p.id; }); if (i < 0) db.posts.push(p); else db.posts[i] = p; } save(); return ok(p); },
    deletePost: function (p) { db.posts = db.posts.filter(function (x) { return x.id !== p.id; }); db.comments = db.comments.filter(function (m) { return m.post_id !== p.id; }); save(); return ok(); },
    addComment: function (pid, author, body) { const m = { id: uid(), post_id: pid, created_at: new Date().toISOString(), author: author, role: 'agency', body: body }; db.comments.push(m); save(); return ok(m); },
    upload: function (r) { return new Promise(function (res) { const fr = new FileReader(); fr.onload = function () { res({ url: fr.result, path: '' }); }; fr.readAsDataURL(r.small); }); },
    removeFiles: function () { return ok(); },
    logout: function () { localStorage.removeItem('smp-demo'); location.reload(); },
    clientGet: function (t) { const c = byToken(t); if (!c) return ok(null); const ps = db.posts.filter(function (p) { return p.client_id === c.id && p.status !== 'draft'; }).map(function (p) { p = clone(p); delete p.notes; return p; }); const ids = ps.map(function (p) { return p.id; }); return ok({ client: { name: c.name, handle: c.handle, slots: c.slots }, posts: ps, comments: db.comments.filter(function (m) { return ids.indexOf(m.post_id) >= 0; }) }); },
    clientApprove: function (t, pid, name) { const p = db.posts.find(function (x) { return x.id === pid; }); p.status = 'approved'; p.approved_by = name; p.approved_at = new Date().toISOString(); save(); return ok(); },
    clientSuggest: function (t, pid, name, fields) { const p = db.posts.find(function (x) { return x.id === pid; }), ch = {}; Object.keys(fields).forEach(function (k) { const from = (p.data || {})[k] || '', to = fields[k] || ''; if (from !== to) ch[k] = { from: from, to: to }; }); if (!Object.keys(ch).length) return Promise.reject(new Error('nothing changed')); db.comments.push({ id: uid(), post_id: pid, created_at: new Date().toISOString(), author: name, role: 'client', body: 'Suggested new text', suggestion: { state: 'open', fields: ch } }); if (p.status === 'in_review' || p.status === 'approved') { p.status = 'changes_requested'; p.approved_by = null; p.approved_at = null; } save(); return ok(); },
    resolveSuggestion: function (c, state) { const m = db.comments.find(function (x) { return x.id === c.id; }); m.suggestion = Object.assign({}, m.suggestion, { state: state }); save(); return ok(clone(m)); },
    clientComment: function (t, pid, name, body, req) { db.comments.push({ id: uid(), post_id: pid, created_at: new Date().toISOString(), author: name, role: 'client', body: body }); const p = db.posts.find(function (x) { return x.id === pid; }); if (req) { p.status = 'changes_requested'; p.approved_by = null; p.approved_at = null; } save(); return ok(); }
  };
}

/* ---------- data: Supabase backend ---------- */
function liveStore() {
  const sb = window.supabase.createClient(CFG.url, CFG.key);
  const un = function (r) { if (r.error) throw new Error(r.error.message || 'Something went wrong'); return r.data; };
  const COLS = ['id', 'client_id', 'week', 'slot', 'publish_date', 'publish_time', 'platform', 'kind', 'placement', 'title', 'data', 'media', 'notes', 'status', 'approved_by', 'approved_at'];
  return {
    sb: sb,
    me: function () {
      return sb.auth.getSession().then(function (r) {
        const s = r.data && r.data.session; if (!s) return null;
        return sb.from('smp_users').select('email,name').eq('email', String(s.user.email).toLowerCase()).maybeSingle().then(function (q) { return q.data ? q.data : { denied: true, email: s.user.email }; });
      });
    },
    loginPassword: function (email, password) { return sb.auth.signInWithPassword({ email: email, password: password }).then(un); },
    login: function (email) { return sb.auth.signInWithOtp({ email: email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true } }).then(un); },
    logout: function () { sb.auth.signOut().then(function () { location.reload(); }); },
    listClients: function () { return sb.from('smp_clients').select('*').eq('archived', false).order('name').then(un); },
    saveClient: function (c) { const row = { name: c.name, handle: c.handle, slots: c.slots, archived: !!c.archived }; return (c.id ? sb.from('smp_clients').update(row).eq('id', c.id) : sb.from('smp_clients').insert(row)).select().single().then(un); },
    listPosts: function (cid, week) {
      return sb.from('smp_posts').select('*').eq('client_id', cid).eq('week', week).order('created_at').then(un).then(function (ps) {
        if (!ps.length) return { posts: ps, comments: [] };
        return sb.from('smp_comments').select('*').in('post_id', ps.map(function (p) { return p.id; })).order('created_at').then(un).then(function (cs) { return { posts: ps, comments: cs }; });
      });
    },
    listStats: function (cid, from, to) { return sb.from('smp_posts').select('week,slot,status').eq('client_id', cid).gte('week', from).lte('week', to).then(un); },
    savePost: function (p) { const row = { updated_at: new Date().toISOString() }; COLS.forEach(function (k) { if (p[k] !== undefined) row[k] = p[k]; }); if (!row.id) delete row.id; return sb.from('smp_posts').upsert(row).select().single().then(un); },
    deletePost: function (p) { const self = this; return sb.from('smp_posts').delete().eq('id', p.id).then(un).then(function () { return self.removeFiles(filesOf(p.media).concat(posterPaths(p))); }); },
    addComment: function (pid, author, body) { return sb.from('smp_comments').insert({ post_id: pid, author: author, role: 'agency', body: body }).select().single().then(un); },
    upload: function (r, cid) { const path = cid + '/' + uid() + '.jpg'; return sb.storage.from(CFG.bucket).upload(path, r.small, { contentType: 'image/jpeg', cacheControl: '31536000' }).then(un).then(function () { return { path: path, url: sb.storage.from(CFG.bucket).getPublicUrl(path).data.publicUrl }; }); },
    removeFiles: function (paths) { paths = (paths || []).filter(Boolean); return paths.length ? sb.storage.from(CFG.bucket).remove(paths).then(function () {}) : Promise.resolve(); },
    clientGet: function (t) { return sb.rpc('smp_client_get', { p_token: t }).then(un); },
    clientApprove: function (t, pid, name) { return sb.rpc('smp_client_approve', { p_token: t, p_post: pid, p_name: name }).then(un); },
    clientSuggest: function (t, pid, name, fields) { return sb.rpc('smp_client_suggest', { p_token: t, p_post: pid, p_name: name, p_fields: fields }).then(un); },
    resolveSuggestion: function (c, state) { return sb.from('smp_comments').update({ suggestion: Object.assign({}, c.suggestion, { state: state }) }).eq('id', c.id).select().single().then(un); },
    clientComment: function (t, pid, name, body, req) { return sb.rpc('smp_client_comment', { p_token: t, p_post: pid, p_name: name, p_body: body, p_request: !!req }).then(un); }
  };
}

/* ---------- images ---------- */
function profileOf(file) {
  return file.slice(0, 262144).arrayBuffer().then(function (buf) {
    const s = new TextDecoder('latin1').decode(new Uint8Array(buf)).replace(/\0/g, '');
    if (/Adobe RGB/i.test(s)) return 'Adobe RGB'; if (/Display P3/i.test(s)) return 'Display P3'; if (/ProPhoto/i.test(s)) return 'ProPhoto RGB';
    return /sRGB/i.test(s) ? 'sRGB' : '';
  }).catch(function () { return ''; });
}
function readImage(file) {
  return new Promise(function (res, rej) {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = function () { res(im); }; im.onerror = function () { rej(new Error(file.name + ' is not an image the browser can read')); }; im.src = url;
  });
}
function prepare(file) { // measures the original and makes a light preview. Only the preview is uploaded, the original stays on your own disk.
  return Promise.all([readImage(file), profileOf(file)]).then(function (r) {
    const im = r[0], w = im.naturalWidth, hh = im.naturalHeight, k = Math.min(1, 1600 / Math.max(w, hh));
    const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(hh * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(im.src);
    return new Promise(function (res) { c.toBlob(function (b) { res({ small: b, meta: { w: w, h: hh, bytes: file.size, type: file.type, name: file.name, profile: r[1] } }); }, 'image/jpeg', 0.86); });
  });
}
function filesOf(media) { return (media || []).map(function (m) { return m.path; }).filter(Boolean); }

/* ---------- placements and formats ---------- */
const ORDER = ['feed', 'stories', 'reels'];
function placements(post) { const a = (post.data && post.data.placements) || [post.placement || 'feed']; const out = ORDER.filter(function (x) { return a.indexOf(x) >= 0; }); return out.length ? out : ['feed']; }
function placementNames(post) { return placements(post).map(function (x) { return SPEC.placements[x].label; }).join(', '); }
function fit(m, post) { // which placement group an image belongs to, judged by its aspect ratio
  const r = m.w / m.h, near = function (v) { return Math.abs(r - v) / v <= SPEC.tolerance; };
  if (near(0.5625)) return 'vertical';
  return SPEC.placements.feed.ratios[post.kind].some(function (x) { return near(x[1]); }) ? 'feed' : '';
}
function mediaFor(post, pl) { const g = pl === 'feed' ? 'feed' : 'vertical'; return (post.media || []).filter(function (m) { return fit(m, post) === g; }); }

/* ---------- videos: links to Frame.io or file names, one or more per post ---------- */
function videoSlot(v, post) { // feed or vertical, by the video's own format when it is known
  const r = v.w && v.h ? v.w / v.h : 0, near = function (x) { return Math.abs(r - x) / x <= SPEC.tolerance; };
  if (r && near(0.5625)) return 'vertical';
  if (r && SPEC.placements.feed.ratios[post.kind].some(function (x) { return near(x[1]); })) return 'feed';
  return v.slot || 'vertical';
}
function videos(post) {
  const d = post.data || {};
  if (Array.isArray(d.videos)) return d.videos;
  const tall = placements(post).some(function (x) { return x !== 'feed'; });
  if (d.video_file && d.video_file.url === d.video) return [Object.assign({ slot: tall ? 'vertical' : 'feed' }, d.video_file)];
  return d.video ? [{ url: d.video, name: d.video.replace(/^https?:\/\/(www\.)?/, ''), slot: tall ? 'vertical' : 'feed' }] : [];
}
function videoFor(post, pl) { // the video shown for a placement. Feed borrows the 9:16 video when it has none of its own.
  const g = pl === 'feed' ? 'feed' : 'vertical', all = videos(post), own = all.filter(function (v) { return videoSlot(v, post) === g; })[0];
  return own || (g === 'feed' ? all.filter(function (v) { return videoSlot(v, post) === 'vertical'; })[0] : null) || null;
}
function posterPaths(post) { return videos(post).map(function (v) { return v.poster_path; }).filter(Boolean); }

/* ---------- checks ---------- */
function ratioName(r) { const known = [['1:1', 1], ['4:5', 0.8], ['3:4', 0.75], ['2:3', 2 / 3], ['9:16', 0.5625], ['16:9', 16 / 9], ['3:2', 1.5], ['4:3', 4 / 3], ['5:4', 1.25], ['6:5', 1.2], ['1.91:1', 1.91]]; for (const k of known) if (Math.abs(r - k[1]) / k[1] <= SPEC.tolerance) return k[0]; return r.toFixed(2) + ':1'; }
function hashtags(t) { return ((t || '').match(/#[\p{L}\p{N}_]+/gu) || []).length; }
function limits(post) { return SPEC.text.ad[placements(post)[0]]; }
function checks(post) {
  const out = [], d = post.data || {}, media = post.media || [], ad = post.kind === 'ad', pls = placements(post), vids = videos(post);
  const push = function (group, level, text, slot) { if (!out.some(function (o) { return o.text === text && o.slot === slot; })) out.push({ group: group, level: level, text: text, slot: slot }); };
  const feedRatios = SPEC.placements.feed.ratios[post.kind], feedNames = feedRatios.map(function (r) { return r[0]; }).join(', ');
  const hasFeed = pls.indexOf('feed') >= 0, hasReels = pls.indexOf('reels') >= 0, tall = pls.some(function (x) { return x !== 'feed'; });
  const fileRows = function (slot, label, m) {
    const n = m.name || 'Image';
    push('format', 'ok', label + ': ' + n + ', ' + m.w + ' × ' + m.h + ' px, ' + ratioName(m.w / m.h) + '.', slot);
    if (m.w < SPEC.minWidth) push('format', 'fail', n + ' is ' + m.w + ' px wide. Minimum is ' + SPEC.minWidth + ' px.', slot);
    else if (m.w < SPEC.recWidth) push('format', 'warn', n + ' is ' + m.w + ' px wide. Recommended is at least ' + SPEC.recWidth + ' px.', slot);
    if (m.bytes > SPEC.maxBytes[post.kind]) push('format', 'fail', n + ' is ' + mb(m.bytes) + '. Maximum is ' + mb(SPEC.maxBytes[post.kind]) + '.', slot);
    if (m.type && !/jpeg|png/.test(m.type)) push('format', 'fail', n + ' is ' + m.type.replace('image/', '').toUpperCase() + '. Use JPG or PNG.', slot);
    if (m.profile && m.profile !== 'sRGB') push('format', 'warn', n + ' uses ' + m.profile + '. Export in sRGB so colours stay the same.', slot);
  };
  const videoRow = function (slot, v) {
    const r = v.w && v.h ? v.w / v.h : 0, near = function (x) { return Math.abs(r - x) / x <= SPEC.tolerance; }, fits = !r || (slot === 'vertical' ? near(0.5625) : feedRatios.some(function (x) { return near(x[1]); }));
    push('format', fits ? 'ok' : 'fail', 'Video: ' + v.name + (r ? ', ' + v.w + ' × ' + v.h + ' px, ' + ratioName(r) : '') + (v.dur ? ', ' + Math.round(v.dur) + ' s' : '') + (v.bytes ? ', ' + mb(v.bytes) : '') + (fits ? '.' : '. This format needs ' + (slot === 'vertical' ? '9:16.' : feedNames + '.')), slot);
  };
  const mins = function (sec) { return sec >= 120 ? Math.round(sec / 60) + ' minutes' : Math.round(sec) + ' s'; };
  const videoNotes = function (slot, v) {
    const V = SPEC.video, k = post.kind, n = v.name, len = v.dur ? Math.round(v.dur) + ' s' : '';
    if (!(v.w && v.h)) { push('format', 'warn', n + ' is not measured. Check format, length and file size by hand.', slot); return; }
    if (v.w < V.minWidth) push('format', 'fail', n + ' is ' + v.w + ' px wide. Minimum is ' + V.minWidth + ' px.', slot);
    else if (v.w < V.recWidth) push('format', 'warn', n + ' is ' + v.w + ' px wide. Recommended is at least ' + V.recWidth + ' px.', slot);
    if (v.bytes > V.maxBytes) push('format', 'fail', n + ' is ' + (v.bytes / 1073741824).toFixed(1) + ' GB. Maximum is 4 GB.', slot);
    if (/\.[a-z0-9]{2,4}$/i.test(n) && !/\.(mp4|mov)$/i.test(n)) push('format', 'warn', n + ' is not MP4 or MOV. Meta recommends MP4 or MOV with H.264 video and AAC sound.', slot);
    if (v.fps && (v.fps < V.fps[0] || v.fps > V.fps[1])) push('format', 'warn', n + ' is ' + Math.round(v.fps) + ' fps. Keep it between ' + V.fps[0] + ' and ' + V.fps[1] + ' fps.', slot);
    if (!v.dur) return;
    if (v.dur < V.minLength) push('format', 'warn', 'The video is ' + len + '. Meta’s publishing tools need at least ' + V.minLength + ' s.', slot);
    if (slot === 'vertical') {
      if (pls.indexOf('stories') >= 0 && v.dur > V.storyCard[k]) push('format', 'warn', 'Stories: the video is ' + len + '. ' + (ad ? 'Story ads longer than about 15 s are split into cards with “Keep watching”.' : 'Instagram splits Stories into 60 s clips.'), slot);
      if (hasReels && v.dur > V.reelsMax[k]) push('format', 'fail', 'Reels: the video is ' + mins(v.dur) + '. Maximum is ' + mins(V.reelsMax[k]) + '.', slot);
      else if (hasReels && !ad && v.dur > V.reelsReach) push('format', 'warn', 'Reels: the video is ' + mins(v.dur) + '. Reels over 3 minutes are not recommended to people who do not follow the account.', slot);
    } else {
      if (v.dur > V.feedMax[k]) push('format', 'fail', 'The video is ' + mins(v.dur) + '. Maximum in Feed is ' + mins(V.feedMax[k]) + '.', slot);
      else if (!ad && v.dur > V.reelsReach) push('format', 'warn', 'The video is ' + mins(v.dur) + '. Instagram posts feed videos as Reels, and Reels over 3 minutes are not recommended to people who do not follow the account.', slot);
    }
  };
  const fv = vids.filter(function (v) { return videoSlot(v, post) === 'feed'; }), vv = vids.filter(function (v) { return videoSlot(v, post) === 'vertical'; });
  if (hasFeed) {
    const ms = mediaFor(post, 'feed');
    ms.forEach(function (m, i) { fileRows('feed', ms.length > 1 ? 'Image ' + (i + 1) : 'Image', m); });
    fv.forEach(function (v) { videoRow('feed', v); videoNotes('feed', v); });
    if (!ms.length && !fv.length) {
      if (vv.length) push('format', 'info', 'Uses the 9:16 video, shown cropped to 4:5. Add a 4:5 version here for a better fit.', 'feed');
      else push('format', 'fail', 'Empty. Add an image or a video in ' + SPEC.placements.feed.rec + ' or 1080 × 1080 px (1:1).', 'feed');
    }
    if (ms.length > SPEC.carousel[post.kind]) push('format', 'fail', 'The carousel has ' + ms.length + ' images. Maximum is ' + SPEC.carousel[post.kind] + '.', 'feed');
    if (ms.length > 1) { const r0 = ms[0].w / ms[0].h; if (ms.some(function (m) { return Math.abs(m.w / m.h - r0) / r0 > SPEC.tolerance; })) push('format', 'warn', 'The carousel images have different aspect ratios. All are cropped to the first image.', 'feed'); }
    if (fv.length > 1) push('format', 'warn', 'More than one Feed video. Only the first is used.', 'feed');
  }
  if (tall) {
    const ms = mediaFor(post, 'stories');
    if (ms.length) fileRows('vertical', vv.length ? 'Cover image' : 'Image', ms[0]);
    vv.forEach(function (v) { videoRow('vertical', v); videoNotes('vertical', v); });
    if (!ms.length && !vv.length) push('format', 'fail', 'Empty. Add an image or a video in ' + SPEC.placements.stories.rec + '.', 'vertical');
    else if (hasReels && !vv.length) push('format', 'fail', 'Reels needs a video. Choose one from Frame.io or add a link.', 'vertical');
    else if (hasReels && !ms.length) push('format', 'info', 'No cover image for Reels. The cover is picked from the video when you publish.', 'vertical');
    if (ms.length > 1) push('format', 'warn', 'More than one 9:16 image. Only the first is used.', 'vertical');
    if (vv.length > 1) push('format', 'warn', 'More than one 9:16 video. Only the first is used.', 'vertical');
  }
  media.forEach(function (m) {
    const f = fit(m, post), n = m.name || 'Image', size = m.w + ' × ' + m.h + ' px';
    if (!f) push('format', 'fail', n + ': ' + size + ' is ' + ratioName(m.w / m.h) + ' and fits no placement. Use ' + feedNames + ' or 9:16.', 'other');
    else if (f === 'feed' && !hasFeed) push('format', 'warn', n + ': ' + size + ' is a Feed format, but Feed is not selected.', 'other');
    else if (f === 'vertical' && !tall) push('format', 'warn', n + ': ' + size + ' is 9:16, but Stories and Reels are not selected.', 'other');
  });
  vids.forEach(function (v) {
    const g = videoSlot(v, post);
    if (g === 'feed' && !hasFeed) push('format', 'warn', 'Video ' + v.name + ' is a Feed format, but Feed is not selected.', 'other');
    else if (g === 'vertical' && !tall) { if (!(hasFeed && !fv.length)) push('format', 'warn', 'Video ' + v.name + ' is 9:16, but Stories and Reels are not selected.', 'other'); }
  });
  if (!post.title) push('setup', 'warn', 'The post has no name.');
  if (!post.publish_date) push('setup', 'warn', 'Publish date is not set.'); else if (!post.publish_time) push('setup', 'info', 'Publish time is not set.');
  if (ad) {
    const L = limits(post), n = (d.primary || '').length;
    if (!d.primary) push('text', 'fail', 'Primary text is missing.'); else if (n > L.primary) push('text', 'warn', 'Primary text is ' + n + ' characters. It may be cut off after ' + L.primary + '.');
    pls.slice(1).forEach(function (pl) { const x = SPEC.text.ad[pl].primary; if (x < L.primary && n > x) push('text', 'warn', 'Primary text is ' + n + ' characters. ' + SPEC.placements[pl].label + ' may cut it off after ' + x + '.'); });
    if (!d.headline) push('text', 'warn', 'Headline is missing.'); else if (d.headline.length > L.headline) push('text', 'warn', 'Headline is ' + d.headline.length + ' characters. It may be cut off after ' + L.headline + '.');
    if (d.description && d.description.length > L.description) push('text', 'warn', 'Description is ' + d.description.length + ' characters. It may be cut off after ' + L.description + '.');
    if (!d.url) push('text', 'fail', 'Website URL is missing.'); else if (!/^https:\/\/\S+\.\S+/.test(d.url)) push('text', 'warn', 'Website URL should start with https://');
    if (!d.cta) push('text', 'warn', 'Choose a call to action.');
  } else {
    const T = SPEC.text, onlyStories = pls.length === 1 && pls[0] === 'stories';
    if (!d.caption) push('text', onlyStories ? 'info' : 'warn', onlyStories ? 'Stories have no caption. Add one only as a note to the client.' : 'Caption is missing.');
    else {
      if (d.caption.length > T.caption) push('text', 'fail', 'Caption is ' + d.caption.length + ' characters. Maximum is ' + T.caption + '.');
      const at = (d.caption.match(/@[\w.]+/g) || []).length; if (at > SPEC.video.mentions) push('text', 'fail', at + ' @mentions. Maximum is ' + SPEC.video.mentions + '.');
      const n = hashtags(d.caption);
      if (n > T.hashtagsMax) push('text', 'fail', n + ' hashtags. Maximum is ' + T.hashtagsMax + '.'); else if (n > T.hashtags) push('text', 'warn', n + ' hashtags. Instagram recommends up to ' + T.hashtags + '.');
    }
    if (pls.indexOf('feed') >= 0 && mediaFor(post, 'feed').length && !d.alt) push('text', 'info', 'Alt text is empty. It helps people who use screen readers.');
  }
  return out;
}
function issues(post) { return checks(post).filter(function (c) { return c.level === 'fail'; }).length; }
function checkList(rows) { return rows.map(function (c) { return h('li', { class: c.level }, h('span', { class: 'i' }, { ok: '✓', warn: '!', fail: '✕', info: 'i' }[c.level]), h('span', null, c.text)); }); }

/* ---------- preview ---------- */
function folded(lead, text, limit, moreLabel, cls) {
  const box = h('div', { class: 'pv-text ' + (cls || '') });
  const draw = function (open) {
    box.textContent = '';
    if (lead) add(box, [h('b', null, lead), ' ']);
    if (!text) { add(box, h('span', { style: { color: '#777' } }, 'No text yet')); return; }
    if (open || text.length <= limit) add(box, text);
    else add(box, [text.slice(0, limit).trimEnd() + '… ', h('button', { class: 'fold', onclick: function () { draw(true); } }, moreLabel)]);
  };
  draw(false); return box;
}
function preview(post, client, o) { // o.view: ig, fb, stories or reels
  const d = post.data || {}, ad = post.kind === 'ad', P = o.view === 'stories' || o.view === 'reels' ? o.view : 'feed', media = mediaFor(post, P);
  const handle = client.handle || client.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
  const vid = videoFor(post, P), vfp = vid && vid.poster ? { url: vid.poster } : null;
  const idx = Math.max(0, Math.min(o.index || 0, media.length - 1)), m = (P === 'feed' ? media[idx] : media[0]) || vfp;
  const text = ad ? d.primary : d.caption, cta = d.cta && d.cta !== 'No button' ? d.cta : '';
  const tall = P !== 'feed', ratio = tall ? 9 / 16 : (media[0] ? Math.max(0.75, Math.min(1.91, media[0].w / media[0].h)) : 0.8);
  const box = h('div', { class: 'pv-media', style: { aspectRatio: String(ratio) } });
  if (m) box.appendChild(h('img', { src: m.url, alt: d.alt || '' })); else box.appendChild(h('div', { class: 'ph' }, 'Nothing in ' + (tall ? '9:16' : 'a Feed format') + ' yet'));
  if (!tall && media.length > 1) {
    box.appendChild(h('span', { class: 'pv-count' }, (idx + 1) + '/' + media.length));
    if (idx > 0) box.appendChild(h('button', { class: 'pv-nav l', 'aria-label': 'Previous image', onclick: function () { o.onIndex(idx - 1); } }, '‹'));
    if (idx < media.length - 1) box.appendChild(h('button', { class: 'pv-nav r', 'aria-label': 'Next image', onclick: function () { o.onIndex(idx + 1); } }, '›'));
  }
  if (vid && m && (P !== 'feed' || !media.length || videoSlot(vid, post) === 'feed')) box.appendChild(h('span', { class: 'pv-play' }, '▶'));
  const av = h('span', { class: 'pv-av' }, (client.name || '?').slice(0, 1).toUpperCase());
  if (tall) {
    const who = h('div', { class: 'who' }, av, h('span', null, handle, ' ', h('small', null, ad ? 'Sponsored' : (P === 'stories' ? '2h' : ''))));
    const over = h('div', { class: 'pv-over' });
    if (P === 'stories') add(over, [h('div', null, h('div', { class: 'bars' }, h('i', { class: 'on' }), h('i'), h('i')), who), h('div', { class: 'bottom' }, ad ? (cta ? h('span', { class: 'chip' }, cta) : null) : h('span', { class: 'reply' }, 'Send message'))]);
    else add(over, [h('div'), h('div', { class: 'rail' }, svg(IC.heart), svg(IC.comment), svg(IC.send)), h('div', { class: 'bottom' }, who, text ? h('div', { class: 'cap' }, text) : null, ad && cta ? h('span', { class: 'wide' }, cta) : null)]);
    box.appendChild(over);
  }
  if (o.safe && tall) {
    const s = SPEC.safe;
    add(box, [h('div', { class: 'zone z-top', style: { height: s.top + '%' } }, h('span', null, 'Keep clear ' + s.top + '%')), h('div', { class: 'zone z-bottom', style: { height: s.bottom + '%' } }, h('span', null, 'Keep clear ' + s.bottom + '%')),
      h('div', { class: 'zone z-left', style: { width: s.side + '%' } }), h('div', { class: 'zone z-right', style: { width: s.side + '%' } })]);
  }
  if (o.grid && m) {
    const g = SPEC.gridRatio, st = ratio > g ? { top: '0', bottom: '0', width: (g / ratio * 100) + '%', left: ((1 - g / ratio) * 50) + '%' } : { left: '0', right: '0', height: (ratio / g * 100) + '%', top: ((1 - ratio / g) * 50) + '%' };
    box.appendChild(h('div', { class: 'gridcrop', style: st }, h('span', null, 'Profile grid 3:4')));
  }
  if (tall) return h('div', { class: 'pv tall' }, box);
  const dots = media.length > 1 ? h('div', { class: 'pv-dots' }, media.map(function (x, i) { return h('i', { class: i === idx ? 'on' : '' }); })) : null;
  if (o.view === 'fb') {
    let host = ''; try { host = new URL(d.url).hostname.replace(/^www\./, ''); } catch (e) {}
    return h('div', { class: 'pv' },
      h('div', { class: 'pv-head' }, av, h('div', null, h('b', null, client.name), h('small', null, ad ? 'Sponsored' : 'Just now')), h('span', { class: 'more' }, '•••')),
      folded('', text, SPEC.text.fold, 'See more', 'top'), box,
      ad ? h('div', { class: 'pv-cta' }, h('div', { class: 'tx' }, h('div', { class: 'dom' }, host || 'website'), h('div', { class: 'hl' }, d.headline || 'Headline'), d.description ? h('div', { class: 'ds' }, d.description) : null), cta ? h('span', { class: 'bt' }, cta) : null) : null,
      h('div', { class: 'pv-fbacts' }, h('span', null, 'Like'), h('span', null, 'Comment'), h('span', null, 'Share')));
  }
  return h('div', { class: 'pv' },
    h('div', { class: 'pv-head' }, av, h('div', null, h('b', null, handle), ad ? h('small', null, 'Sponsored') : null), h('span', { class: 'more' }, '•••')),
    box, ad && cta ? h('div', { class: 'pv-cta ig' }, h('span', null, cta), h('span', null, '›')) : null,
    h('div', { class: 'pv-acts' }, svg(IC.heart), svg(IC.comment), svg(IC.send), h('span', { class: 'sp' }, svg(IC.save))), dots,
    folded(handle, text, SPEC.text.fold, 'more'));
}
function previewPane(post, client) { // preview of every chosen placement side by side, or one at a time. Used in editor and client view.
  const st = { view: 'all', safe: false, grid: false, index: 0 };
  const wrap = h('div', { class: 'pane' });
  const draw = function () {
    wrap.textContent = '';
    const pls = placements(post), views = [];
    if (pls.indexOf('feed') >= 0) views.push(['ig', 'Instagram feed'], ['fb', 'Facebook feed']);
    if (pls.indexOf('stories') >= 0) views.push(['stories', 'Stories']);
    if (pls.indexOf('reels') >= 0) views.push(['reels', 'Reels']);
    const tabs = views.length > 1 ? [['all', 'All']].concat(views) : views;
    if (!tabs.some(function (v) { return v[0] === st.view; })) st.view = tabs[0][0];
    const shown = st.view === 'all' ? views : views.filter(function (v) { return v[0] === st.view; });
    const anyTall = shown.some(function (v) { return v[0] === 'stories' || v[0] === 'reels'; });
    const tools = h('div', { class: 'tools' });
    if (anyTall) tools.appendChild(h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.safe, onchange: function (e) { st.safe = e.target.checked; draw(); } }), 'Safe zones'));
    tools.appendChild(h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.grid, onchange: function (e) { st.grid = e.target.checked; draw(); } }), 'Profile grid'));
    const one = function (v) { return preview(post, client, Object.assign({}, st, { view: v[0], grid: st.grid && v[0] === 'ig' || st.grid && shown.length === 1, onIndex: function (i) { st.index = i; draw(); } })); };
    add(wrap, [h('div', { class: 'seg', role: 'group', 'aria-label': 'Preview' }, tabs.map(function (v) { return h('button', { 'aria-pressed': String(st.view === v[0]), onclick: function () { st.view = v[0]; st.index = 0; draw(); } }, v[1]); })), tools,
      shown.length > 1 ? h('div', { class: 'pv-all' }, shown.map(function (v) { return h('figure', null, h('figcaption', null, v[1]), one(v)); })) : one(shown[0])]);
    const links = videos(post).filter(function (v) { return /^https?:\/\//.test(v.url); });
    if (links.length) wrap.appendChild(h('div', { class: 'pv-links' }, links.map(function (v) { return h('a', { class: 'btn', href: v.url, target: '_blank', rel: 'noopener noreferrer' }, 'Open ' + (links.length > 1 ? (videoSlot(v, post) === 'feed' ? 'Feed ' : '9:16 ') : '') + 'video ↗'); })));
  };
  draw(); wrap.redraw = draw; wrap.state = st; return wrap;
}

/* ---------- export package ---------- */
const CRC = (function () { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u) { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zip(files) { // stored, no compression: the images are already compressed
  const enc = new TextEncoder(), parts = [], central = [], d = new Date(); let off = 0;
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  files.forEach(function (f) {
    const name = enc.encode(f.name), crc = crc32(f.data), n = f.data.length;
    const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(10, time, true); lh.setUint16(12, date, true); lh.setUint32(14, crc, true); lh.setUint32(18, n, true); lh.setUint32(22, n, true); lh.setUint16(26, name.length, true);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(12, time, true); ch.setUint16(14, date, true); ch.setUint32(16, crc, true); ch.setUint32(20, n, true); ch.setUint32(24, n, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
    parts.push(lh.buffer, name, f.data); central.push(ch.buffer, name); off += 30 + name.length + n;
  });
  const size = central.reduce(function (s, b) { return s + b.byteLength; }, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, off, true);
  return new Blob(parts.concat(central, [end.buffer]), { type: 'application/zip' });
}
function slug(s) { return String(s || '').normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').toLowerCase().slice(0, 48) || 'post'; }
function postFiles(post) { // the files a post needs, named by where they go
  const pls = placements(post), out = [], ext = function () { return '.jpg'; };
  if (pls.indexOf('feed') >= 0) mediaFor(post, 'feed').forEach(function (m, i, all) { out.push({ m: m, placement: 'Feed', name: 'preview-feed-' + (all.length > 1 ? (i + 1) + '-' : '') + ratioName(m.w / m.h).replace(':', 'x') + ext(m) }); });
  const tall = pls.filter(function (x) { return x !== 'feed'; }), v = mediaFor(post, 'stories')[0];
  if (tall.length && v) out.push({ m: v, placement: tall.map(function (x) { return SPEC.placements[x].label + (x === 'reels' ? ' cover' : ''); }).join(' and '), name: 'preview-' + tall.join('-') + '-9x16' + ext(v) });
  return out;
}
function copyText(post, files) {
  const d = post.data || {}, ad = post.kind === 'ad', L = [], sec = function (t, v) { if (v) L.push('', t.toUpperCase(), v); };
  L.push(post.title || 'Untitled post', '='.repeat(Math.max(8, (post.title || 'Untitled post').length)), '',
    'Status:      ' + STATUS[post.status][0] + (post.approved_by ? ' by ' + post.approved_by : ''),
    'Publish:     ' + (post.publish_date ? fmtDay(post.publish_date) + ' ' + parse(post.publish_date).getFullYear() + (post.publish_time ? ' at ' + post.publish_time : '') : 'Not set'),
    'Type:        ' + (ad ? 'Ad' : 'Organic post'),
    'Placements:  ' + placementNames(post));
  if (ad) { sec('Primary text', d.primary); sec('Headline', d.headline); sec('Description', d.description); sec('Call to action', d.cta); sec('Website URL', d.url); }
  else { sec('Caption', d.caption); sec('Alt text', d.alt); sec('Photo credit', d.credit); }
  const vl = videos(post); if (vl.length) L.push('', 'VIDEO', vl.map(function (v) { return (videoSlot(v, post) === 'feed' ? 'Feed' : '9:16') + ':   ' + v.name + (v.w && v.h ? ', ' + v.w + ' × ' + v.h + ' px' : '') + (v.dur ? ', ' + Math.round(v.dur) + ' s' : '') + (v.url !== v.name ? '\n        ' + v.url : ''); }).join('\n'));
  if (files.length) L.push('', 'ORIGINAL FILES TO UPLOAD', files.map(function (f) { return (f.m.name || 'unknown file') + '   ' + f.placement + ', ' + f.m.w + ' × ' + f.m.h + ' px (preview: ' + f.name + ')'; }).join('\n'));
  const bad = checks(post).filter(function (c) { return c.level === 'fail'; });
  if (bad.length) L.push('', 'NOT READY', bad.map(function (c) { return '- ' + c.text; }).join('\n'));
  return L.join('\n') + '\n';
}
function exportPosts(posts, client, label) {
  const enc = new TextEncoder(), files = [], index = [], used = {};
  toast('Building package…');
  return posts.reduce(function (chain, post) {
    return chain.then(function () {
      let dir = (post.publish_date || 'no-date') + '-' + slug(post.title); while (used[dir]) dir += '-2'; used[dir] = 1;
      const pf = postFiles(post), d = post.data || {};
      index.push({ folder: dir, title: post.title, status: post.status, approved_by: post.approved_by || null, publish_date: post.publish_date, publish_time: post.publish_time, platform: post.platform || 'meta', type: post.kind, placements: placements(post),
        text: post.kind === 'ad' ? { primary_text: d.primary || '', headline: d.headline || '', description: d.description || '', call_to_action: d.cta || '', website_url: d.url || '' } : { caption: d.caption || '', alt_text: d.alt || '', photo_credit: d.credit || '' },
        videos: videos(post).map(function (v) { return { format: videoSlot(v, post) === 'feed' ? 'feed' : '9:16', name: v.name, link: v.url, width: v.w || null, height: v.h || null, seconds: v.dur || null }; }), files: pf.map(function (f) { return { original_file: f.m.name || '', preview: dir + '/' + f.name, placement: f.placement, width: f.m.w, height: f.m.h }; }) });
      files.push({ name: dir + '/copy.txt', data: enc.encode(copyText(post, pf)) });
      return pf.reduce(function (c2, f) { return c2.then(function () { return fetch(f.m.url); }).then(function (r) { if (!r.ok) throw new Error('Could not fetch ' + f.name); return r.arrayBuffer(); }).then(function (buf) { files.push({ name: dir + '/' + f.name, data: new Uint8Array(buf) }); }); }, Promise.resolve());
    });
  }, Promise.resolve()).then(function () {
    files.unshift({ name: 'posts.json', data: enc.encode(JSON.stringify({ client: client.name, instagram: client.handle || '', exported: new Date().toISOString(), posts: index }, null, 2)) });
    const t = new Date(), name = slug(client.name) + '-' + label + '-' + String(t.getFullYear()).slice(2) + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()) + '.zip';
    const a = h('a', { href: URL.createObjectURL(zip(files)), download: name }); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    toast('Package downloaded');
  }).catch(fail);
}

/* ---------- app state ---------- */
const params = new URLSearchParams(location.search);
const DEMO = params.has('demo'), TOKEN = params.get('c');
const fioBack = (function () { // back from the Adobe login for Frame.io
  const st = params.get('state'); let s = null; try { s = JSON.parse(sessionStorage.getItem('smp-fio-state')); } catch (e) {}
  if (!st || !s || s.state !== st) return null;
  sessionStorage.removeItem('smp-fio-state'); history.replaceState(null, '', location.pathname);
  return { code: params.get('code'), error: params.get('error_description') || params.get('error'), verifier: s.verifier, post: s.post };
})();
const api = DEMO ? demoStore() : liveStore();
const root = document.getElementById('app');
const S = { me: null, clients: [], client: null, week: sessionStorage.getItem('smp-week') || monday(new Date()), posts: [], comments: [], stats: [] };
function fail(e) { console.error(e); toast(e && e.message ? e.message : 'Something went wrong'); }
function show() { root.textContent = ''; for (let i = 0; i < arguments.length; i++) add(root, arguments[i]); window.scrollTo(0, 0); }
function weekHead(week, go, stat) {
  const now = monday(new Date()), weeks = []; for (let i = -1; i <= 4; i++) weeks.push(addDays(week, i * 7));
  const day = function (w) { const d = parse(w); return d.getDate() + ' ' + MON[d.getMonth()]; };
  return h('div', { class: 'weekhead' },
    h('div', { class: 'wh-top' },
      h('button', { class: 'btn icon', 'aria-label': 'Previous week', onclick: function () { go(addDays(week, -7)); } }, '‹'),
      h('div', { class: 'wh-title' }, h('h1', null, 'Week ' + isoWeek(week)), h('p', null, fmtRange(week))),
      h('button', { class: 'btn icon', 'aria-label': 'Next week', onclick: function () { go(addDays(week, 7)); } }, '›'),
      week !== now ? h('button', { class: 'btn ghost', onclick: function () { go(now); } }, 'This week') : null),
    h('div', { class: 'strip', role: 'group', 'aria-label': 'Weeks' }, weeks.map(function (w) {
      const s = stat(w) || {};
      return h('button', { class: 'wk' + (w === week ? ' on' : ''), 'aria-pressed': String(w === week), onclick: function () { if (w !== week) go(w); } },
        h('b', null, 'Week ' + isoWeek(w), w === now ? h('i', null, 'Now') : null), h('small', null, day(w) + ' to ' + day(addDays(w, 6))),
        h('span', { class: 'st' }, s.mark ? h('em', null, s.mark) : null, s.line || ''));
    })));
}
function clientLink(c) { return location.origin + location.pathname + '?' + (DEMO ? 'demo&' : '') + 'c=' + c.token; }

/* ---------- Frame.io: pick a video from your own account ---------- */
const FIO = { client: '4f80746cb9514f7cb8d9084815fc23d3', ims: 'https://ims-na1.adobelogin.com/ims', scope: 'openid email profile offline_access additional_info.roles', proxy: CFG.url + '/functions/v1/smp-frameio', redirect: location.origin + location.pathname };
const fio = (function () {
  const b64 = function (buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const rnd = function (n) { return b64(crypto.getRandomValues(new Uint8Array(n))); };
  const read = function () { try { return JSON.parse(sessionStorage.getItem('smp-fio')); } catch (e) { return null; } };
  const keep = function (r) { sessionStorage.setItem('smp-fio', JSON.stringify({ access: r.access_token, refresh: r.refresh_token || '', exp: Date.now() + ((r.expires_in || 3600) - 60) * 1000 })); return r.access_token; };
  const post = function (fields) {
    return fetch(FIO.ims + '/token/v3', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(Object.assign({ client_id: FIO.client }, fields)) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.access_token) throw new Error('Frame.io login failed: ' + (j.error_description || j.error || r.status)); return keep(j); }); });
  };
  const self = {
    connected: function () { const t = read(); return !!(t && (t.exp > Date.now() || t.refresh)); },
    token: function () {
      const t = read(); if (!t) return Promise.resolve('');
      if (t.exp > Date.now()) return Promise.resolve(t.access);
      if (!t.refresh) { sessionStorage.removeItem('smp-fio'); return Promise.resolve(''); }
      return post({ grant_type: 'refresh_token', refresh_token: t.refresh }).catch(function () { sessionStorage.removeItem('smp-fio'); return ''; });
    },
    connect: function (postId) { // leaves the page for the Adobe login and comes back to the same post
      const verifier = rnd(48), state = rnd(16);
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)).then(function (d) {
        sessionStorage.setItem('smp-fio-state', JSON.stringify({ state: state, verifier: verifier, post: postId || '' }));
        location.assign(FIO.ims + '/authorize/v2?' + new URLSearchParams({ client_id: FIO.client, scope: FIO.scope, response_type: 'code', redirect_uri: FIO.redirect, code_challenge: b64(d), code_challenge_method: 'S256', state: state }));
      });
    },
    finish: function (back) { if (back.error || !back.code) return Promise.reject(new Error('Frame.io login failed: ' + (back.error || 'no code'))); return post({ grant_type: 'authorization_code', code: back.code, code_verifier: back.verifier }); },
    call: function (path, body) {
      return Promise.all([self.token(), api.sb.auth.getSession()]).then(function (r) {
        if (!r[0]) throw new Error('Frame.io login has expired. Connect again.');
        const s = r[1].data.session;
        return fetch(FIO.proxy + '?path=' + encodeURIComponent(path), { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + (s ? s.access_token : CFG.key), apikey: CFG.key, 'x-frameio-token': r[0], 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          if (res.status === 401) { sessionStorage.removeItem('smp-fio'); throw new Error('Frame.io login has expired. Connect again.'); }
          if (!res.ok) { const e = (j.errors && j.errors[0]) || j; throw new Error('Frame.io: ' + (e.detail || e.title || e.message || e.error || res.status)); }
          return j;
        });
      });
    },
    still: function (account, file) { // a still image of the video, or null
      return Promise.all([self.token(), api.sb.auth.getSession()]).then(function (r) {
        const s = r[1].data.session;
        return fetch(FIO.proxy + '?still=' + encodeURIComponent(account + '/' + file), { headers: { Authorization: 'Bearer ' + (s ? s.access_token : CFG.key), apikey: CFG.key, 'x-frameio-token': r[0] } });
      }).then(function (res) { return res.ok ? res.blob() : null; }).then(function (b) { return b && /^image\//.test(b.type) ? b : null; }).catch(function () { return null; });
    },
    list: function (path, query) { // follows the paging until the list is complete
      const out = [], page = function (after) {
        return self.call(path + '?' + new URLSearchParams(Object.assign({ page_size: '100' }, query || {}, after ? { after: after } : {}))).then(function (j) {
          Array.prototype.push.apply(out, j.data || []);
          let next = ''; try { next = j.links && j.links.next ? new URL(j.links.next, 'https://api.frame.io').searchParams.get('after') : ''; } catch (e) {}
          return next && out.length < 1000 ? page(next) : out;
        });
      };
      return page('');
    }
  };
  return self;
})();
function videoFacts(file) { // width, height and length, when Frame.io has them. Field names differ between accounts, so they are matched loosely.
  const out = {}, num = function (v) { const n = parseFloat(v); return isFinite(n) ? n : 0; };
  (file.metadata || []).forEach(function (f) {
    const k = String(f.field_definition_name || '').toLowerCase(), v = f.value; if (v == null || v === '') return;
    if (/width/.test(k) && num(v)) out.w = num(v); else if (/height/.test(k) && num(v)) out.h = num(v);
    else if (/resolution|dimension/.test(k)) { const m = /(\d{2,5})\s*[x×]\s*(\d{2,5})/.exec(typeof v === 'object' ? [v.width, v.height].join('x') : String(v)); if (m) { out.w = +m[1]; out.h = +m[2]; } }
    else if (/^duration|length/.test(k) && num(v)) out.dur = num(v);
    else if (/frame.?rate|fps/.test(k) && num(v)) out.fps = num(v);
  });
  return out;
}
function framePicker(onPick) {
  const key = 'smp-fio-place', list = h('div', { class: 'fio-list' }), crumbs = h('div', { class: 'fio-crumbs' });
  let trail = []; try { trail = JSON.parse(localStorage.getItem(key)) || []; } catch (e) {}
  const close = dialog('Choose from Frame.io', [crumbs, list], [{ label: 'Close' }]);
  const say = function (t) { list.textContent = ''; list.appendChild(h('p', { class: 'help' }, t)); };
  const row = function (icon, name, meta, run, thumb) { return h('button', { class: 'fio-row', onclick: run }, thumb ? h('img', { src: thumb, alt: '' }) : h('span', { class: 'ic' }, icon), h('span', { class: 'nm' }, name), meta ? h('span', { class: 'mt' }, meta) : null); };
  const enter = function (step) { trail.push(step); draw(); };
  const pick = function (it, at) {
    const f = it.type === 'version_stack' && it.head_version ? it.head_version : it;
    say('Creating a share link for ' + it.name + '…');
    Promise.all([
      fio.call('/accounts/' + at.account + '/projects/' + (it.project_id || at.project) + '/shares', { data: { type: 'asset', access: 'public', name: it.name.slice(0, 175), asset_ids: [it.id], downloading_enabled: false } }),
      fio.call('/accounts/' + at.account + '/files/' + f.id + '?include=metadata').catch(function () { return {}; }),
      fio.still(at.account, f.id)
    ]).then(function (r) {
      const url = r[0].data && r[0].data.short_url; if (!url) throw new Error('Frame.io gave no share link.');
      const full = (r[1] && r[1].data) || {}; if (full.metadata) console.info('Frame.io metadata fields', full.metadata.map(function (m) { return m.field_definition_name + '=' + JSON.stringify(m.value); }).join(' | '));
      close(); onPick(Object.assign({ url: url, name: it.name, bytes: f.file_size || 0, still: r[2] }, videoFacts(full)));
    }).catch(function (e) { fail(e); draw(); });
  };
  const draw = function () {
    localStorage.setItem(key, JSON.stringify(trail));
    crumbs.textContent = ''; crumbs.appendChild(h('button', { class: 'copy', onclick: function () { trail = []; draw(); } }, 'Frame.io'));
    trail.forEach(function (t, i) { if (!t.name) return; add(crumbs, [' › ', i === trail.length - 1 ? h('b', null, t.name) : h('button', { class: 'copy', onclick: function () { trail = trail.slice(0, i + 1); draw(); } }, t.name)]); });
    say('Loading…');
    const at = {}; trail.forEach(function (t) { Object.assign(at, t); }); const depth = trail.length, last = trail[depth - 1];
    const stale = function () { return trail.length !== depth || trail[depth - 1] !== last; };
    const fill = function (rows, empty) { if (stale()) return; list.textContent = ''; if (!rows.length) list.appendChild(h('p', { class: 'help' }, empty)); add(list, rows); };
    let job;
    if (!at.account) job = fio.list('/accounts').then(function (a) { if (a.length === 1) return enter({ account: a[0].id }); fill(a.map(function (x) { return row('▸', x.display_name || 'Account', '', function () { enter({ account: x.id, name: x.display_name || 'Account' }); }); }), 'No Frame.io accounts found.'); });
    else if (!at.workspace) job = fio.list('/accounts/' + at.account + '/workspaces').then(function (w) { if (w.length === 1) return enter({ workspace: w[0].id }); fill(w.map(function (x) { return row('▸', x.name, 'Workspace', function () { enter({ workspace: x.id, name: x.name }); }); }), 'No workspaces found.'); });
    else if (!at.folder) job = fio.list('/accounts/' + at.account + '/workspaces/' + at.workspace + '/projects').then(function (ps) { fill(ps.filter(function (x) { return x.status !== 'inactive'; }).sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (x) { return row('▸', x.name, 'Project', function () { enter({ project: x.id, folder: x.root_folder_id, name: x.name }); }); }), 'No projects found.'); });
    else job = fio.list('/accounts/' + at.account + '/folders/' + at.folder + '/children', { include: 'media_links.thumbnail', sort: 'name_asc' }).then(function (items) {
      const dirs = items.filter(function (x) { return x.type === 'folder'; }), files = items.filter(function (x) { return x.type !== 'folder'; });
      fill(dirs.map(function (x) { return row('▸', x.name, 'Folder', function () { enter({ folder: x.id, name: x.name }); }); }).concat(files.map(function (x) {
        const f = x.type === 'version_stack' && x.head_version ? x.head_version : x, th = (x.media_links || f.media_links || {}).thumbnail;
        return row('▪', x.name, [(f.media_type || '').replace(/^.*\//, '').toUpperCase(), f.file_size ? mb(f.file_size) : ''].filter(Boolean).join(' · '), function () { pick(x, at); }, th && th.url);
      })), 'This folder is empty.');
    });
    job.catch(function (e) { if (stale()) return; if (trail.length && !/expired/.test(e.message)) { trail = []; localStorage.removeItem(key); return draw(); } say(e.message); });
  };
  draw();
}

/* ---------- admin: week view ---------- */
function loadWeek() {
  if (!S.client) return Promise.resolve(planner());
  sessionStorage.setItem('smp-week', S.week);
  return Promise.all([api.listPosts(S.client.id, S.week), api.listStats(S.client.id, addDays(S.week, -7), addDays(S.week, 28))]).then(function (r) { S.posts = r[0].posts; S.comments = r[0].comments; S.stats = r[1]; planner(); }).catch(fail);
}
function topBar(extra) {
  const sel = h('select', { 'aria-label': 'Client', onchange: function (e) { if (e.target.value === '+') { e.target.value = S.client ? S.client.id : ''; clientDialog(null); return; } S.client = S.clients.find(function (c) { return c.id === e.target.value; }); localStorage.setItem('smp-client', S.client.id); loadWeek(); } },
    S.clients.map(function (c) { return h('option', { value: c.id }, c.name); }), h('option', { value: '+' }, '+ New client…'));
  if (S.client) sel.value = S.client.id;
  return h('div', { class: 'bar' }, logo(function () { S.week = monday(new Date()); loadWeek(); }), h('span', { class: 'brand' }, 'SoMe Planner'), S.clients.length ? sel : null, extra, h('span', { class: 'grow' }),
    DEMO ? h('span', { class: 'demo-flag' }, 'Demo data') : null,
    S.client ? h('button', { class: 'btn', onclick: function () { copy(clientLink(S.client), 'Client link'); } }, 'Copy client link') : null,
    S.client ? h('button', { class: 'btn icon', 'aria-label': 'Client settings', title: 'Client settings', onclick: function () { clientDialog(S.client); } }, svg(IC.gear)) : null,
    h('button', { class: 'btn ghost', onclick: function () { api.logout(); } }, DEMO ? 'Reset demo' : 'Log out'));
}
function card(p) {
  const m = (p.media || [])[0] || videos(p).filter(function (v) { return v.poster; }).map(function (v) { return { url: v.poster }; })[0], n = S.comments.filter(function (c) { return c.post_id === p.id; }).length, bad = issues(p);
  const tag = (p.kind === 'ad' ? 'Ad · ' : '') + placementNames(p) + (videos(p).length && placements(p).indexOf('reels') < 0 ? ' · Video' : '');
  return h('button', { class: 'card ' + p.status, onclick: function () { editor(p); } },
    h('div', { class: 'thumb', style: m ? { backgroundImage: 'url("' + m.url + '")' } : null }, m ? null : 'No media yet', h('span', { class: 'tag' }, tag)),
    h('div', { class: 'meta' }, h('div', { class: 't' }, p.title || 'Untitled post'),
      h('div', { class: 'd' }, h('span', null, p.publish_date ? fmtDay(p.publish_date) + (p.publish_time ? ' ' + p.publish_time : '') : 'No date'), n ? h('span', null, n + (n === 1 ? ' comment' : ' comments')) : null, bad ? h('span', { class: 'bad' }, bad + (bad === 1 ? ' thing missing' : ' things missing')) : null),
      statusEl(p.status)));
}
function exportWeek() {
  const label = 'week-' + isoWeek(S.week), ok = S.posts.filter(function (p) { return p.status === 'approved' || p.status === 'published'; });
  if (!S.posts.length) return toast('No posts this week');
  if (ok.length === S.posts.length) return exportPosts(S.posts, S.client, label);
  const b = [{ label: 'Cancel' }, { label: 'Export all ' + S.posts.length, cls: ok.length ? '' : 'primary', run: function () { exportPosts(S.posts, S.client, label); } }];
  if (ok.length) b.push({ label: 'Export approved', cls: 'primary', run: function () { exportPosts(ok, S.client, label); } });
  dialog('Export week ' + isoWeek(S.week), h('p', null, ok.length + ' of ' + S.posts.length + ' posts are approved. The package holds the text, the publish dates, previews and the names of the original files.'), b);
}
function newPost() {
  api.savePost({ client_id: S.client.id, week: S.week, slot: null, publish_date: null, publish_time: '', platform: 'meta', kind: 'organic', placement: 'feed', title: '', data: {}, media: [], notes: '', status: 'draft' })
    .then(function (p) { S.posts.push(p); editor(p); }).catch(fail);
}
function planner() {
  if (!S.clients.length) return show(topBar(), h('div', { class: 'empty' }, h('h2', null, 'Add your first client'), h('p', null, 'Each client gets a weekly plan and a private link for approvals.'), h('button', { class: 'btn primary', onclick: function () { clientDialog(null); } }, 'New client')));
  const goal = (S.client.slots || []).length || 1;
  const posts = S.posts.slice().sort(function (a, b) { return (a.publish_date || '9999').localeCompare(b.publish_date || '9999') || String(a.created_at).localeCompare(String(b.created_at)); });
  const count = function (s) { return S.posts.filter(function (p) { return p.status === s; }).length; };
  const stat = function (w) {
    const rows = S.stats.filter(function (r) { return r.week === w; });
    const mark = rows.some(function (r) { return r.status === 'changes_requested'; }) ? '!' : (rows.length >= goal && rows.every(function (r) { return r.status === 'approved' || r.status === 'published'; }) ? '✓' : '');
    return { line: rows.length + ' of ' + goal + ' planned', mark: mark };
  };
  const cells = posts.map(card);
  for (let i = posts.length; i < goal; i++) cells.push(h('button', { class: 'add', onclick: newPost }, h('div', null, h('span', null, '+'), h('div', null, 'Add post'))));
  show(topBar(),
    h('div', { class: 'page' },
      weekHead(S.week, function (w) { S.week = w; loadWeek(); }, stat),
      h('div', { class: 'summary' }, h('span', null, h('b', null, posts.length + ' of ' + goal), ' planned'), h('span', null, h('b', null, count('in_review')), ' in review'), h('span', null, h('b', null, count('changes_requested')), ' changes requested'), h('span', null, h('b', null, count('approved') + count('published')), ' approved'), h('span', { class: 'grow' }), h('button', { class: 'btn', onclick: exportWeek }, 'Export week')),
      h('div', { class: 'cards' }, cells),
      posts.length >= goal ? h('div', { class: 'extras' }, h('button', { class: 'add thin', onclick: newPost }, '+ Add another post')) : null));
}

/* ---------- admin: client settings ---------- */
function clientDialog(c) {
  const isNew = !c; c = c ? clone(c) : { name: '', handle: '', slots: ['', '', '', ''] };
  const name = h('input', { type: 'text', value: c.name, placeholder: 'Client name' }), handle = h('input', { type: 'text', value: c.handle, placeholder: 'instagram_username' });
  const slots = h('input', { type: 'number', min: '1', max: '14', step: '1', value: String(c.slots.length || 4), style: { width: '90px' } });
  const body = [h('div', { class: 'field' }, h('span', { class: 'label' }, 'Client name'), name),
    h('div', { class: 'field' }, h('span', { class: 'label' }, 'Instagram username'), handle, h('p', { class: 'help' }, 'Shown in the previews.')),
    h('div', { class: 'field' }, h('span', { class: 'label' }, 'Posts per week'), slots, h('p', { class: 'help' }, 'Your weekly goal. You can always add more or fewer.'))];
  if (!isNew) body.push(h('div', { class: 'field' }, h('span', { class: 'label' }, 'Client link'), h('div', { class: 'linkrow' }, h('input', { type: 'text', value: clientLink(c), readonly: true, onfocus: function (e) { e.target.select(); } }), h('button', { class: 'btn', onclick: function () { copy(clientLink(c), 'Client link'); } }, 'Copy')), h('p', { class: 'help' }, 'Anyone with this link can view, approve and comment. Drafts are never shown.')));
  const save = function (close) {
    c.name = name.value.trim(); c.handle = handle.value.trim().replace(/^@/, ''); c.slots = Array(Math.max(1, Math.min(14, parseInt(slots.value, 10) || 4))).fill('');
    if (!c.name) { toast('Add a client name'); return false; }
    api.saveClient(c).then(function (saved) { return api.listClients().then(function (list) { S.clients = list; S.client = list.find(function (x) { return x.id === saved.id; }) || list[0] || null; if (S.client) localStorage.setItem('smp-client', S.client.id); close(); return loadWeek(); }); }).catch(fail);
    return false;
  };
  const buttons = [{ label: 'Cancel' }, { label: isNew ? 'Create client' : 'Save', cls: 'primary', keep: true, run: save }];
  if (!isNew) buttons.unshift({ label: 'Archive client', cls: 'ghost l', keep: true, run: function (close) { confirmBox('Archive ' + c.name + '?', 'The client disappears from the list and the client link stops working. Nothing is deleted.', 'Archive', function () { c.archived = true; save(close); }); return false; } });
  dialog(isNew ? 'New client' : 'Client settings', body, buttons);
}

/* ---------- admin: editor ---------- */
function editor(post) {
  const client = S.client; post.data = post.data || {}; post.media = post.media || [];
  post.data.videos = videos(post); delete post.data.video_file; // older posts kept one video in another shape
  let drawSlots = function () {};
  let timer = null, saving = Promise.resolve();
  const saved = h('span', { class: 'saved' }, 'All changes saved');
  const flush = function () { clearTimeout(timer); timer = null; saved.textContent = 'Saving…'; saving = saving.then(function () { return api.savePost(post); }).then(function (r) { post.updated_at = r.updated_at; if (!timer) saved.textContent = 'All changes saved'; }).catch(function (e) { saved.textContent = 'Not saved'; fail(e); }); return saving; };
  const touch = function () { saved.textContent = 'Unsaved changes'; clearTimeout(timer); timer = setTimeout(flush, 700); pane.redraw(); drawChecks(); };
  const back = function () { reopen = ''; (timer ? flush() : saving).then(loadWeek); };
  const pane = previewPane(post, client);
  const textList = h('ul', { class: 'checks' }), textWrap = h('div', { class: 'field' }, h('span', { class: 'label' }, 'Text checklist'), textList);
  const drawChecks = function () {
    const all = checks(post), t = all.filter(function (c) { return c.group === 'text'; });
    drawSlots(all.filter(function (c) { return c.group === 'format'; })); drawProof(all);
    textList.textContent = ''; add(textList, checkList(t)); textWrap.hidden = !t.length;
  };
  const proof = h('div', { class: 'proof' });
  const drawProof = function (all) {
    const tallName = placements(post).filter(function (x) { return x !== 'feed'; }).map(function (x) { return SPEC.placements[x].label; }).join(' and ');
    const where = function (c) { return c.group === 'text' ? 'Text' : c.group === 'setup' ? 'Set up' : c.slot === 'feed' ? 'Feed' : c.slot === 'vertical' ? tallName : 'Not used'; };
    const line = function (c) { return { level: c.level, text: where(c) + ': ' + c.text }; };
    const fails = all.filter(function (c) { return c.level === 'fail'; }), notes = all.filter(function (c) { return c.level === 'warn'; }), hand = [], hasVideo = videos(post).length > 0;
    if (tallName) hand.push('Text and logos sit inside the safe zones. Tick Safe zones in the preview to see them.');
    if (placements(post).indexOf('feed') >= 0) hand.push('The picture still works in the profile grid crop. Tick Profile grid in the preview.');
    if (hasVideo) hand.push('The video works without sound, or has captions.', 'Music and footage are cleared for use on Meta.');
    if (post.kind === 'ad') hand.push('The website URL opens the right page.');
    proof.textContent = '';
    add(proof, [h('div', { class: 'verdict ' + (fails.length ? 'fail' : 'ok') }, h('span', { class: 'i' }, fails.length ? '✕' : '✓'), h('b', null, fails.length ? fails.length + (fails.length === 1 ? ' thing to fix before publishing' : ' things to fix before publishing') : 'No media missing'), notes.length ? h('span', null, notes.length + (notes.length === 1 ? ' note to read' : ' notes to read')) : null),
      fails.length || notes.length ? h('ul', { class: 'checks' }, checkList(fails.concat(notes).map(line))) : null,
      h('div', { class: 'field' }, h('span', { class: 'label' }, 'Check by hand'), h('ul', { class: 'checks hand' }, hand.map(function (t) { return h('li', null, h('span', { class: 'i' }), h('span', null, t)); }))),
      h('p', { class: 'help' }, 'Checked against Meta’s specifications as of 22 Dec 2026. Text limits are where Meta may cut the text off, not hard stops.')]);
  };
  const rebuild = function () { flush(); editor(post); };
  const pls = placements(post);

  const field = function (label, key, o) {
    o = o || {};
    const count = o.limit ? h('span', { class: 'count' }) : null;
    const upd = function () { if (!count) return; const n = (post.data[key] || '').length, left = o.limit - n; count.textContent = n + ' of max ' + o.limit + ' characters' + (left < 0 ? ', ' + (-left) + ' too many' : ', ' + left + ' left'); count.className = 'count' + (left < 0 ? ' over' : ''); };
    const ph = o.placeholder || (o.limit ? 'Max ' + o.limit + ' characters' : '');
    const input = o.rows ? h('textarea', { rows: o.rows, placeholder: ph }) : h('input', { type: o.type || 'text', placeholder: ph });
    input.value = post.data[key] || '';
    input.addEventListener('input', function () { post.data[key] = input.value; upd(); touch(); });
    upd();
    return h('label', { class: 'field' }, h('span', { class: 'top' }, h('span', { class: 'label' }, label), o.copy === false ? null : h('button', { class: 'copy', type: 'button', onclick: function (e) { e.preventDefault(); copy(post.data[key], label); } }, 'Copy'), count), input, o.help ? h('p', { class: 'help' }, o.help) : null);
  };

  /* step 1 */
  const dt = function (inp) { const w = h('span', { class: 'dt' }, inp), set = function () { if (inp.value) w.removeAttribute('data-empty'); else w.setAttribute('data-empty', ''); }; inp.addEventListener('input', set); inp.addEventListener('change', set); set(); return w; };
  const date = h('input', { type: 'date', value: post.publish_date || '' });
  date.addEventListener('change', function () { post.publish_date = date.value || null; if (date.value && monday(parse(date.value)) !== post.week) { post.week = monday(parse(date.value)); S.week = post.week; toast('Moved to week ' + isoWeek(post.week)); } touch(); });
  const time = h('input', { type: 'time', value: post.publish_time || '' }); time.addEventListener('change', function () { post.publish_time = time.value; touch(); });
  const kind = h('div', { class: 'field' }, h('span', { class: 'label' }, 'Type'), h('div', { class: 'seg', role: 'group', 'aria-label': 'Type' }, [['organic', 'Organic post'], ['ad', 'Ad']].map(function (x) { return h('button', { 'aria-pressed': String(post.kind === x[0]), onclick: function () { if (post.kind !== x[0]) { post.kind = x[0]; rebuild(); } } }, x[1]); })));
  const where = h('div', { class: 'field' }, h('span', { class: 'label' }, 'Placements'), h('div', { class: 'seg', role: 'group', 'aria-label': 'Placements' }, ORDER.map(function (x) {
    const on = pls.indexOf(x) >= 0;
    return h('button', { 'aria-pressed': String(on), onclick: function () {
      const next = on ? pls.filter(function (y) { return y !== x; }) : pls.concat([x]);
      if (!next.length) return toast('Keep at least one placement');
      post.data.placements = ORDER.filter(function (y) { return next.indexOf(y) >= 0; }); post.placement = post.data.placements[0]; rebuild();
    } }, (on ? '✓ ' : '') + SPEC.placements[x].label);
  })), h('p', { class: 'help' }, 'Choose every placement this post is made for. The Media list below shows which formats they need.'));
  const step1 = [kind, where, h('div', { class: 'row2' }, h('label', { class: 'field' }, h('span', { class: 'label' }, 'Publish date'), dt(date)), h('label', { class: 'field' }, h('span', { class: 'label' }, 'Time'), dt(time)))];

  /* step 2: one row per format the chosen placements need */
  const hasFeed = pls.indexOf('feed') >= 0, tallPls = pls.filter(function (x) { return x !== 'feed'; });
  const slotDefs = [];
  if (hasFeed) slotDefs.push({ id: 'feed', name: 'Feed', spec: '4:5 or 1:1' });
  if (tallPls.length) slotDefs.push({ id: 'vertical', name: tallPls.map(function (x) { return SPEC.placements[x].label; }).join(' and '), spec: '9:16' });
  const slotList = h('div', { class: 'slots' }), drawThumbs = function () {};
  const syncVideo = function () { const v = post.data.videos, web = v.filter(function (x) { return /^https?:\/\//.test(x.url); })[0]; post.data.video = (web || v[0] || { url: '' }).url; };
  const addVideo = function (v, slot) {
    v.slot = slot; const g = videoSlot(v, post); post.data.videos.push(v); syncVideo();
    if (g !== slot) toast('Placed under ' + (g === 'feed' ? 'Feed' : '9:16') + ': the video is ' + ratioName(v.w / v.h));
  };
  const file = h('input', { type: 'file', accept: 'image/jpeg,image/png', multiple: true, hidden: true });
  let busy = false;
  const take = function (files) {
    files = Array.prototype.filter.call(files, function (f) { return /^image\//.test(f.type); }); if (!files.length) return;
    busy = true; drawChecks();
    files.reduce(function (chain, f) { return chain.then(function () { return prepare(f); }).then(function (r) { return api.upload(r, client.id).then(function (u) { post.media.push(Object.assign(r.meta, u)); }); }); }, Promise.resolve())
      .catch(fail).then(function () { busy = false; touch(); });
  };
  file.addEventListener('change', function () { take(file.files); file.value = ''; });
  slotList.addEventListener('dragover', function (e) { e.preventDefault(); slotList.classList.add('over'); });
  slotList.addEventListener('dragleave', function () { slotList.classList.remove('over'); });
  slotList.addEventListener('drop', function (e) { e.preventDefault(); slotList.classList.remove('over'); take(e.dataTransfer.files); });
  const pickFrame = function (slot) {
    const open = function () { framePicker(function (v) {
      const item = { url: v.url, name: v.name, bytes: v.bytes, w: v.w || 0, h: v.h || 0, dur: v.dur || 0, fps: v.fps || 0 };
      const done = function () { addVideo(item, slot); toast('Video linked: ' + v.name); touch(); };
      if (!v.still) return done();
      prepare(new File([v.still], 'still.jpg', { type: v.still.type })).then(function (r) { return api.upload(r, client.id); }).then(function (u) { item.poster = u.url; item.poster_path = u.path; }).catch(function () {}).then(done);
    }); };
    if (fio.connected()) return open();
    confirmBox('Connect Frame.io', 'You log in with your Adobe account and come straight back to this post. Only you see your Frame.io files. The client only gets the share link of the file you choose.', 'Log in with Adobe', function () { flush().then(function () { sessionStorage.setItem('smp-week', post.week); fio.connect(post.id); }); });
  };
  const addLink = function (slot) {
    const input = h('input', { type: 'text', placeholder: 'https:// or reel-final.mp4', 'aria-label': 'Video link or file name' });
    dialog('Add a video link', [h('p', { class: 'help' }, 'A link the client can open, or the name of the file on your disk. Videos are not uploaded here.'), input], [{ label: 'Cancel' }, { label: 'Add', cls: 'primary', run: function () { const t = input.value.trim(); if (!t) return false; addVideo({ url: t, name: t.replace(/^https?:\/\/(www\.)?/, '') }, slot); touch(); } }]);
  };
  const imageThumb = function (m) {
    const i = post.media.indexOf(m), group = post.media.filter(function (x) { return fit(x, post) === fit(m, post); }), k = group.indexOf(m);
    return h('div', { class: 'th' }, h('img', { src: m.url, alt: m.name || '' }),
      k > 0 ? h('button', { class: 'mv', title: 'Move left', 'aria-label': 'Move image left', onclick: function () { const j = post.media.indexOf(group[k - 1]); post.media.splice(i, 1); post.media.splice(j, 0, m); touch(); } }, '‹') : null,
      h('button', { class: 'x', title: 'Remove', 'aria-label': 'Remove image', onclick: function () { post.media.splice(i, 1); api.removeFiles(filesOf([m])); touch(); } }, '×'),
      h('small', null, ratioName(m.w / m.h)));
  };
  const videoThumb = function (v) {
    return h('div', { class: 'th vid' }, v.poster ? h('img', { src: v.poster, alt: '' }) : h('span', { class: 'ph' }), h('span', { class: 'pl' }, '▶'),
      h('button', { class: 'x', title: 'Remove', 'aria-label': 'Remove video', onclick: function () { post.data.videos.splice(post.data.videos.indexOf(v), 1); if (v.poster_path) api.removeFiles([v.poster_path]); syncVideo(); touch(); } }, '×'),
      h('small', null, 'Video'));
  };
  drawSlots = function (rows) {
    slotList.textContent = '';
    slotDefs.forEach(function (sd) {
      const mine = rows.filter(function (r) { return r.slot === sd.id; }), imgs = post.media.filter(function (m) { return fit(m, post) === sd.id; }), vs = post.data.videos.filter(function (v) { return videoSlot(v, post) === sd.id; });
      const empty = !imgs.length && !vs.length, bad = mine.some(function (r) { return r.level === 'fail'; }), borrowed = empty && !bad;
      const state = empty && bad ? 'blank' : bad ? 'fail' : 'ok', notes = mine.filter(function (r) { return r.level === 'warn'; }).length;
      slotList.appendChild(h('section', { class: 'slot ' + state, 'data-slot': sd.id },
        h('header', null, h('span', { class: 'i' }, state === 'ok' ? '✓' : state === 'fail' ? '✕' : ''), h('b', null, sd.name), h('span', { class: 'spec' }, sd.spec), h('span', { class: 'st' }, state === 'ok' ? (borrowed ? 'Uses the 9:16 video' : notes ? 'Ready · ' + notes + (notes === 1 ? ' note' : ' notes') : 'Ready') : state === 'fail' ? 'Needs a fix' : 'Empty')),
        imgs.length || vs.length ? h('div', { class: 'thumbs' }, imgs.map(imageThumb), vs.map(videoThumb)) : null,
        h('ul', { class: 'checks' }, checkList(mine.filter(function (r) { return !(empty && r.level === 'fail'); }))),
        h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', onclick: function () { file.click(); } }, busy ? 'Making previews…' : 'Upload image'),
          DEMO ? null : h('button', { class: 'btn', type: 'button', onclick: function () { pickFrame(sd.id); } }, 'Choose video from Frame.io'),
          h('button', { class: 'btn ghost', type: 'button', onclick: function () { addLink(sd.id); } }, 'Add video link'))));
    });
    const other = rows.filter(function (r) { return r.slot === 'other'; });
    if (other.length) {
      const loose = post.media.filter(function (m) { const f = fit(m, post); return !f || (f === 'feed' && !hasFeed) || (f === 'vertical' && !tallPls.length); }), lv = post.data.videos.filter(function (v) { const g = videoSlot(v, post); return (g === 'feed' && !hasFeed) || (g === 'vertical' && !tallPls.length && !hasFeed); });
      slotList.appendChild(h('section', { class: 'slot ' + (other.some(function (r) { return r.level === 'fail'; }) ? 'fail' : 'warn'), 'data-slot': 'other' },
        h('header', null, h('span', { class: 'i' }, other.some(function (r) { return r.level === 'fail'; }) ? '✕' : '!'), h('b', null, 'Not used'), h('span', { class: 'spec' }, 'Files that fit no chosen placement')),
        loose.length || lv.length ? h('div', { class: 'thumbs' }, loose.map(imageThumb), lv.map(videoThumb)) : null, h('ul', { class: 'checks' }, checkList(other))));
    }
  };
  const step2 = [slotList, file, h('p', { class: 'help' }, 'One row per format. Images are measured and only a light preview is uploaded. You can also drop image files anywhere on this list, they sort themselves by format. Videos stay on Frame.io.')];

  /* step 3 */
  let step3;
  if (post.kind === 'ad') {
    const L = limits(post);
    const cta = h('select', { onchange: function (e) { post.data.cta = e.target.value; touch(); } }, h('option', { value: '' }, 'Choose…'), SPEC.cta.map(function (c) { return h('option', { value: c }, c); })); cta.value = post.data.cta || '';
    step3 = [field('Primary text', 'primary', { rows: 4, limit: L.primary }), field('Headline', 'headline', { limit: L.headline }), field('Description', 'description', { limit: L.description }),
      h('div', { class: 'row2' }, h('label', { class: 'field' }, h('span', { class: 'label' }, 'Call to action'), cta), field('Website URL', 'url', { type: 'url', placeholder: 'https://' })), textWrap];
  } else {
    step3 = [field('Caption', 'caption', { rows: 7, limit: SPEC.text.caption, help: 'The first ' + SPEC.text.fold + ' characters show before “more”.' }),
      pls.indexOf('feed') >= 0 ? field('Alt text', 'alt', { rows: 2, limit: SPEC.text.alt }) : null,
      field('Photo credit', 'credit', { placeholder: '@photographer', help: 'For reposts. Not published automatically, add it to the caption too.' }), textWrap];
  }

  /* step 4 */
  const notes = h('textarea', { rows: 3, placeholder: 'Only you can see this.' }); notes.value = post.notes || ''; notes.addEventListener('input', function () { post.notes = notes.value; touch(); });
  const thread = h('div', { class: 'thread' });
  const drawThread = function () { thread.textContent = ''; const list = S.comments.filter(function (c) { return c.post_id === post.id; }); if (!list.length) thread.appendChild(h('p', { class: 'help' }, 'No comments yet.')); list.forEach(function (c) { thread.appendChild(msgEl(c, c.suggestion && (c.suggestion.state || 'open') === 'open' ? h('div', { class: 'acts' }, h('button', { class: 'btn primary', onclick: function () { settle(c, 'used'); } }, 'Use this text'), h('button', { class: 'btn ghost', onclick: function () { settle(c, 'dismissed'); } }, 'Dismiss')) : null)); }); };
  const settle = function (c, state) {
    if (state === 'used') Object.keys(c.suggestion.fields).forEach(function (k) { post.data[k] = c.suggestion.fields[k].to; });
    (state === 'used' ? flush() : saving).then(function () { return api.resolveSuggestion(c, state); }).then(function (r) { const i = S.comments.findIndex(function (x) { return x.id === c.id; }); if (i >= 0) S.comments[i] = r; toast(state === 'used' ? 'Text replaced. Send for review again when you are ready.' : 'Suggestion dismissed'); editor(post); }).catch(fail);
  };
  const reply = h('textarea', { rows: 2, placeholder: 'Reply to the client…' });
  const send = h('button', { class: 'btn', onclick: function () { const t = reply.value.trim(); if (!t) return; api.addComment(post.id, (S.me && S.me.name) || 'Agency', t).then(function (c) { S.comments.push(c); reply.value = ''; drawThread(); }).catch(fail); } }, 'Send reply');

  /* header */
  const title = h('input', { class: 'titlein', type: 'text', value: post.title, placeholder: 'Name this post', 'aria-label': 'Post name' }); title.addEventListener('input', function () { post.title = title.value; touch(); });
  const setStatus = function (s, msg, by) { post.status = s; if (by) { post.approved_by = by; post.approved_at = new Date().toISOString(); } else if (s !== 'approved' && s !== 'published') { post.approved_by = null; post.approved_at = null; } flush().then(function () { editor(post); if (s === 'in_review') dialog('Sent for review', h('p', null, 'The client can now see this post on their page and approve it or ask for changes. The post is marked In review. Send them the client link if they do not have it yet.'), [{ label: 'Done' }, { label: 'Copy client link', cls: 'primary', run: function () { copy(clientLink(S.client), 'Client link'); } }]); else toast(msg); }); };
  const act = { draft: ['Send for review', 'in_review', 'Sent for review'], changes_requested: ['Send for review again', 'in_review', 'Sent for review'], in_review: ['Back to draft', 'draft', 'Back in drafts'], approved: ['Mark as published', 'published', 'Marked as published'], published: ['Reopen as draft', 'draft', 'Back in drafts'] }[post.status];
  const go = h('button', { class: 'btn ' + (post.status === 'in_review' || post.status === 'published' ? '' : 'primary'), onclick: function () {
    const bad = issues(post);
    if (act[1] === 'in_review' && bad) confirmBox('Send with ' + bad + (bad === 1 ? ' thing missing?' : ' things missing?'), 'The checklists show red items that are not fixed yet. The client will see the post as it is.', 'Send anyway', function () { setStatus(act[1], act[2]); });
    else setStatus(act[1], act[2]);
  } }, act[0]);
  const okBtn = post.status === 'in_review' || post.status === 'changes_requested' ? h('button', { class: 'btn approve', title: 'Approve the post yourself, without waiting for the client', onclick: function () { setStatus('approved', 'Approved', (S.me && (S.me.name || S.me.email)) || 'Agency'); } }, '✓ Approve') : null;
  const del = h('button', { class: 'btn ghost', onclick: function () { confirmBox('Delete this post?', 'The post, its images and its comments are removed. This cannot be undone.', 'Delete', function () { clearTimeout(timer); timer = null; saving.then(function () { return api.deletePost(post); }).then(loadWeek).catch(fail); }); } }, 'Delete');
  const exp = h('button', { class: 'btn', onclick: function () { (timer ? flush() : saving).then(function () { exportPosts([post], client, slug(post.title)); }); } }, 'Export');
  const step = function (n, name, hint, kids) { return h('section', { class: 'step' }, h('header', null, h('span', { class: 'n' }, n), h('h3', null, name), hint ? h('span', { class: 'hint' }, hint) : null), h('div', { class: 'in' }, kids)); };

  show(h('div', { class: 'bar' }, logo(back), h('button', { class: 'btn', onclick: back }, '‹ Week ' + isoWeek(post.week)), title, statusEl(post.status), post.approved_by ? h('span', { class: 'help' }, 'by ' + post.approved_by) : null, h('span', { class: 'grow' }), saved, del, exp, h('span', { class: 'next' }, 'Next step'), okBtn, go),
    h('div', { class: 'editor' }, h('div', { class: 'stage' }, pane),
      h('div', { class: 'side' }, step(1, 'Set up', null, step1), step(2, 'Media', placementNames(post), step2), step(3, 'Text', post.kind === 'ad' ? 'Ad copy' : 'Organic post', step3),
        step(4, 'Proof', 'Before publishing on Meta', [proof]), step(5, 'Review', null, [h('div', { class: 'field' }, h('span', { class: 'label' }, 'Comments'), thread), h('div', { class: 'compose' }, reply, h('div', { class: 'acts' }, send)), h('label', { class: 'field' }, h('span', { class: 'label' }, 'Internal notes'), notes)]))));
  drawThumbs(); drawChecks(); drawThread();
}

/* ---------- admin: boot ---------- */
function loginView(msg) {
  const email = h('input', { type: 'email', placeholder: 'you@agency.com', autocomplete: 'email', 'aria-label': 'Email' });
  const pass = h('input', { type: 'password', placeholder: 'Password', autocomplete: 'current-password', 'aria-label': 'Password', hidden: true });
  const note = h('p', { class: 'help' }, msg || 'We email you a link. No password needed.');
  const go = h('button', { class: 'btn primary', type: 'submit' }, 'Email me a login link');
  const swap = h('button', { class: 'copy', type: 'button', onclick: function () { pass.hidden = !pass.hidden; go.textContent = pass.hidden ? 'Email me a login link' : 'Log in'; swap.textContent = pass.hidden ? 'Log in with a password instead' : 'Email me a login link instead'; note.textContent = pass.hidden ? 'We email you a link. No password needed.' : 'Use the password set for you in Supabase.'; if (!pass.hidden) pass.focus(); } }, 'Log in with a password instead');
  const form = h('form', { class: 'login', onsubmit: function (e) {
    e.preventDefault(); const v = email.value.trim().toLowerCase(); if (!v) return;
    if (!pass.hidden) { if (!pass.value) return; note.textContent = 'Logging in…'; api.loginPassword(v, pass.value).catch(function (er) { note.textContent = /invalid/i.test(er.message) ? 'Wrong email or password.' : er.message; }); return; }
    note.textContent = 'Sending…'; api.login(v).then(function () { note.textContent = 'Check your inbox for the login link.'; }).catch(function (er) { note.textContent = /rate limit/i.test(er.message) ? 'Too many login emails right now. Try again in an hour, or log in with a password.' : er.message; });
  } }, h('h1', null, 'SoMe Planner'), email, pass, go, note, swap);
  show(form);
}
let reopen = fioBack ? fioBack.post : ''; // the post to return to after the Adobe login
function bootAdmin() {
  api.me().then(function (me) {
    if (!me) return loginView();
    if (me.denied) return loginView(me.email + ' does not have access. Log in with another address.');
    S.me = me;
    return api.listClients().then(function (list) { S.clients = list; S.client = list.find(function (c) { return c.id === localStorage.getItem('smp-client'); }) || list[0] || null; return loadWeek(); }).then(function () { const p = reopen && S.posts.find(function (x) { return x.id === reopen; }); if (p) editor(p); });
  }).catch(function (e) { fail(e); loginView(); });
  if (api.sb) api.sb.auth.onAuthStateChange(function (ev) { if (ev === 'SIGNED_IN' && !S.me) setTimeout(bootAdmin, 0); });
}

/* ---------- client view ---------- */
function clientView() {
  let data = null, week = null, name = localStorage.getItem('smp-name') || '';
  const askName = function (then) {
    if (name) return then();
    const input = h('input', { type: 'text', placeholder: 'Your name', maxlength: '80' });
    dialog('Who is this?', [h('p', null, 'Your name is shown next to approvals and comments.'), input], [{ label: 'Cancel' }, { label: 'Continue', cls: 'primary', run: function () { const v = input.value.trim(); if (!v) { toast('Add your name'); return false; } name = v; localStorage.setItem('smp-name', v); then(); } }]);
  };
  const reload = function () { return api.clientGet(TOKEN).then(function (r) { data = r; draw(); }).catch(fail); };
  const postEl = function (p) {
    const c = data.client, d = p.data || {}, ad = p.kind === 'ad';
    const block = function (label, v) { return v ? h('div', null, h('span', { class: 'label' }, label), h('div', { class: 'v' }, v)) : null; };
    const copyEls = ad ? [block('Primary text', d.primary), block('Headline', d.headline), block('Description', d.description), block('Call to action', d.cta), block('Website URL', d.url)] : [block('Caption', d.caption), block('Alt text', d.alt), block('Photo credit', d.credit)];
    const list = data.comments.filter(function (m) { return m.post_id === p.id; });
    const keys = (ad ? ['primary', 'headline', 'description'] : ['caption', 'alt', 'credit']), canEdit = p.status === 'in_review' || p.status === 'changes_requested' || p.status === 'approved';
    const ins = {}, hint = h('p', { class: 'help edited', hidden: true }, 'You have changed the text. Request changes sends your version to the agency.');
    const edits = function () { const f = {}; Object.keys(ins).forEach(function (k) { if (ins[k].value.trim() !== (d[k] || '').trim()) f[k] = ins[k].value.trim(); }); return f; };
    const grow = function (el) { if (el.tagName !== 'TEXTAREA') return; el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2) + 'px'; };
    const editable = function (k, i) {
      if (!canEdit) return block(SUG[k], d[k]);
      if (!d[k] && i > 0) return null;
      const el = k === 'headline' || k === 'description' || k === 'credit' ? h('input', { type: 'text' }) : h('textarea', { rows: 1 }); el.value = d[k] || ''; ins[k] = el;
      el.addEventListener('input', function () { grow(el); const ch = el.value.trim() !== (d[k] || '').trim(); el.classList.toggle('changed', ch); hint.hidden = !Object.keys(edits()).length; });
      setTimeout(function () { grow(el); }, 0);
      return h('label', { class: 'field' }, h('span', { class: 'label' }, SUG[k]), el);
    };
    const copyBox = h('div', { class: 'copyblock' }, keys.map(editable), ad ? [block('Call to action', d.cta), block('Website URL', d.url)] : null, canEdit ? h('p', { class: 'help' }, 'You can edit the text right here.') : null);
    const box = h('textarea', { rows: 2, placeholder: 'Write a comment…', maxlength: '2000', 'aria-label': 'Comment' });
    const sendC = function (req) {
      const t = box.value.trim(), f = edits(), n = Object.keys(f).length;
      if (!req && n) { toast('You changed the text. Use Request changes to send it.'); return; }
      if (!t && !n) { toast(req ? 'Change the text or describe what should change' : 'Write a comment first'); box.focus(); return; }
      askName(function () { (n ? api.clientSuggest(TOKEN, p.id, name, f) : Promise.resolve()).then(function () { return t ? api.clientComment(TOKEN, p.id, name, t, req) : null; }).then(function () { toast(req ? 'Changes requested' : 'Comment sent'); return reload(); }).catch(fail); });
    };
    const approve = function () { if (Object.keys(edits()).length) { toast('You changed the text. Use Request changes to send it.'); return; } askName(function () { api.clientApprove(TOKEN, p.id, name).then(function () { toast('Approved'); return reload(); }).catch(fail); }); };
    const open = p.status === 'in_review' || p.status === 'changes_requested';
    return h('article', { class: 'cl-post', id: 'p-' + p.id },
      h('div', { class: 'cl-l' }, previewPane(p, c)),
      h('div', { class: 'cl-r' },
        h('div', { class: 'cl-top' }, h('h2', null, p.title || 'Post'), statusEl(p.status)),
        h('div', { class: 'cl-facts' }, h('span', null, (ad ? 'Ad · ' : 'Organic post · ') + placementNames(p) + (videos(p).length && placements(p).indexOf('reels') < 0 ? ' · Video' : '')), h('span', null, p.publish_date ? 'Publishes ' + fmtDay(p.publish_date) + (p.publish_time ? ' at ' + p.publish_time : '') : 'Publish date not set')),
        copyBox,
        p.status === 'approved' || p.status === 'published' ? h('p', { class: 'approvedline' }, '✓ Approved' + (p.approved_by ? ' by ' + p.approved_by : '') + (p.approved_at ? ', ' + fmtStamp(p.approved_at) : '')) : null,
        list.length ? h('div', { class: 'thread' }, list.map(function (m) { return msgEl(m); })) : null,
        p.status === 'published' ? null : h('div', { class: 'compose' }, box, hint, h('div', { class: 'decide' },
          open ? h('button', { class: 'btn primary', onclick: approve }, '✓ Approve') : null,
          h('button', { class: 'btn', onclick: function () { sendC(true); } }, 'Request changes'),
          h('button', { class: 'btn ghost', onclick: function () { sendC(false); } }, 'Send comment')))));
  };
  const draw = function () {
    if (!data) return show(h('div', { class: 'empty' }, h('h2', null, 'This link is not active'), h('p', null, 'Ask your contact for a new link.')));
    document.title = data.client.name + ' · SoMe Planner';
    const waiting = data.posts.filter(function (p) { return p.status === 'in_review'; });
    if (!week) week = (waiting[0] && waiting[0].week) || monday(new Date());
    const weeks = Array.from(new Set(waiting.map(function (p) { return p.week; }))).filter(function (w) { return w !== week; });
    const here = data.posts.filter(function (p) { return p.week === week; });
    const y = window.scrollY;
    show(h('div', { class: 'bar' }, logo(function () { sessionStorage.removeItem('smp-week'); location.reload(); }), h('span', { class: 'brand' }, data.client.name), h('span', { class: 'help' }, 'Content for approval'), h('span', { class: 'grow' }), DEMO ? h('span', { class: 'demo-flag' }, 'Demo data') : null, name ? h('button', { class: 'btn ghost', title: 'Change name', onclick: function () { name = ''; askName(draw); } }, name) : null),
      h('div', { class: 'cl-head' }, weekHead(week, function (w) { week = w; draw(); window.scrollTo(0, 0); }, function (w) {
        const ps = data.posts.filter(function (p) { return p.week === w; }), wait = ps.filter(function (p) { return p.status === 'in_review'; }).length;
        if (!ps.length) return { line: 'No posts' };
        if (wait) return { line: wait + ' to approve' };
        return ps.some(function (p) { return p.status === 'changes_requested'; }) ? { line: 'Changes requested', mark: '!' } : { line: 'All approved', mark: '✓' };
      }), h('p', { class: 'help' }, waiting.length ? waiting.length + (waiting.length === 1 ? ' post is' : ' posts are') + ' waiting for your approval.' : 'Nothing is waiting for your approval right now.'),
        weeks.length ? h('div', { class: 'cl-wait' }, h('span', { class: 'help' }, 'Also waiting in:'), weeks.map(function (w) { return h('button', { class: 'btn small', onclick: function () { week = w; draw(); window.scrollTo(0, 0); } }, 'Week ' + isoWeek(w)); })) : null),
      h('div', { class: 'cl-list' }, here.length ? here.map(postEl) : h('div', { class: 'empty', style: { margin: '8vh auto' } }, h('h2', null, 'No posts this week yet'), h('p', null, 'Posts appear here when they are ready for review.'))));
    window.scrollTo(0, y);
  };
  reload();
}

if (TOKEN) clientView();
else if (fioBack) fio.finish(fioBack).then(function () { toast('Frame.io connected'); }, fail).then(bootAdmin);
else bootAdmin();
})();

/* Tell the person when a newer version is published. Browsers keep the page for a while, so an open or cached tab can lag behind. */
(function () {
  const mine = Number((((document.currentScript || {}).src || '').match(/[?&]v=(\d+)/) || [])[1]);
  if (!mine) return;
  let shown = false;
  const check = function () {
    if (shown || document.hidden) return;
    fetch('index.html?_=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      const live = Number((t.match(/app\.js\?v=(\d+)/) || [])[1]);
      if (!live || live <= mine || shown) return;
      shown = true;
      const bar = document.createElement('div'); bar.className = 'newver'; bar.setAttribute('role', 'status');
      const txt = document.createElement('span'); txt.textContent = 'A newer version of this page is available.';
      const btn = document.createElement('button'); btn.className = 'btn primary'; btn.type = 'button'; btn.textContent = 'Reload';
      btn.onclick = function () { const u = new URL(location.href); u.searchParams.set('_', String(Date.now())); location.replace(u.toString()); };
      bar.appendChild(txt); bar.appendChild(btn); document.body.appendChild(bar);
    }).catch(function () {});
  };
  setTimeout(check, 1500); setInterval(check, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', check);
})();
