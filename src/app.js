// Floor School. One page, routed on the hash: #feed (default), #lesson, #new, #me, #channels, #c-<channel>, #admin.
// Every word a member reads comes from content/feed.json; member actions live in the backend.
import * as account from './account.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = {
  heart: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7C19.5 15.9 12 20.5 12 20.5z"/></svg>',
  comment: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.6-4.4A8.5 8.5 0 1 1 20.5 11.5z"/></svg>',
  share: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 2.5L10.5 13.5M21.5 2.5l-7 19-4-8-8-4z"/></svg>',
  save: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18.5 21l-6.5-5-6.5 5V4.5A1.5 1.5 0 0 1 7 3h10a1.5 1.5 0 0 1 1.5 1.5z"/></svg>',
  plus: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/></svg>',
  home: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path class="fillme" d="M3.5 10.5L12 3.5l8.5 7V20a.5.5 0 0 1-.5.5h-5v-6h-6v6H4a.5.5 0 0 1-.5-.5z"/></svg>',
  reel: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect class="fillme" x="3" y="3" width="18" height="18" rx="5"/><path d="M10 8.5v7l6-3.5z"/></svg>',
  search: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="M21 21l-5.2-5.2"/></svg>',
  back: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  x: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>',
  chev: '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:16px;height:16px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round"><path d="M9 6l6 6-6 6"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:11px;height:11px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>',
  lockBig: '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>',
  badge: '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:24px;height:24px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 1px 3px rgba(15,23,42,.7))"><circle cx="12" cy="9" r="5.5"/><path d="M8.7 13.5L7.5 21l4.5-2.5 4.5 2.5-1.2-7.5"/></svg>',
  shield: '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:20px;height:20px;flex-shrink:0;fill:none;stroke:#2563EB;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/></svg>',
  img: '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>',
  tick: '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:12px;height:12px;fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round"><path d="M5 12l5 5 9-10"/></svg>',
  grid: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" style="width:23px;height:23px"><rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17"/></svg>',
};

let C = null;            // content
let me = { follows: new Set(), useful: new Set(), saves: new Set(), notify: new Set(), admin: false, mine: [] };
let counts = {};
let approved = [];
let slideAt = {};

const chan = (id) => C.channels.find((c) => c.id === id);
const initials = (email) => (email.split('@')[0].replace(/[^a-z]/gi, ' ').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2) || 'ME').toUpperCase();
const ringBg = (c) => `conic-gradient(from 200deg, ${c}, ${c}99, ${c})`;
const ls = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* fine */ } } };

function toast(text) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = text; document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

// ---------- data
async function loadMine() {
  if (!account.signedIn()) return;
  const [f, r, n, a, adm] = await Promise.all([
    account.api('GET', '/rest/v1/fs_follows?select=channel'),
    account.api('GET', '/rest/v1/fs_reactions?select=post_id,kind'),
    account.api('GET', '/rest/v1/fs_notify?select=channel'),
    account.api('GET', `/rest/v1/fs_artifacts?select=*&user_id=eq.${account.userId()}&order=created_at.desc`),
    account.api('POST', '/rest/v1/rpc/fs_is_admin', {}),
  ]);
  me.follows = new Set((f || []).map((x) => x.channel));
  me.useful = new Set((r || []).filter((x) => x.kind === 'useful').map((x) => x.post_id));
  me.saves = new Set((r || []).filter((x) => x.kind === 'save').map((x) => x.post_id));
  me.notify = new Set((n || []).map((x) => x.channel));
  me.mine = a || [];
  me.admin = adm === true;
}
async function loadPublic() {
  const [c, a] = await Promise.all([
    account.pub('/rest/v1/rpc/fs_useful_counts', 'POST', {}),
    account.pub('/rest/v1/fs_artifacts?select=id,module,ran_on,found,changed,display_as,image_path,created_at&status=eq.approved&order=created_at.desc&limit=30'),
  ]);
  counts = Object.fromEntries((c || []).map((x) => [x.post_id, Number(x.n)]));
  approved = a || [];
}

function needSignIn(why) {
  if (account.signedIn()) return false;
  openJoin(why);
  return true;
}
async function toggle(set, table, row, key) {
  const has = set.has(key);
  has ? set.delete(key) : set.add(key);
  const q = Object.entries(row).map(([k, v]) => `${k}=eq.${encodeURIComponent(v)}`).join('&');
  const ok = has ? await account.api('DELETE', `/rest/v1/${table}?${q}`) : await account.api('POST', `/rest/v1/${table}`, row, { Prefer: 'resolution=ignore-duplicates,return=minimal' });
  if (!ok) { has ? set.add(key) : set.delete(key); toast('That did not save. Check your connection.'); }
  return ok;
}

// ---------- shell
function nav(active) {
  const who = account.signedIn() ? esc(initials(account.email())) : '';
  return `<nav class="nav" aria-label="Main">
    <a href="#feed" class="ib ${active === 'feed' ? 'on' : ''}" aria-label="Home">${I.home}</a>
    <a href="#lesson" class="ib ${active === 'lesson' ? 'on' : ''}" aria-label="Lessons">${I.reel}</a>
    <a href="#channels" class="ib ${active === 'channels' ? 'on' : ''}" aria-label="Channels">${I.search}</a>
    <a href="#me" class="ib ${active === 'me' ? 'on' : ''}" aria-label="Profile"><span class="mini">${who || '<svg viewBox="0 0 24 24" style="width:16px;height:16px;fill:none;stroke:#475569;stroke-width:2"><circle cx="12" cy="9" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>'}</span></a>
  </nav>`;
}
function avatar(c, size = '') {
  const inner = c.avatar ? `<img class="ph" src="${c.avatar}" alt="">` : `<span class="ini">${esc(c.initials)}</span>`;
  return `<span class="av" style="background:${ringBg(c.ring || '#CBD5E1')}${size}"><span>${inner}</span></span>`;
}

// ---------- feed
function postMedia(p) {
  if (p.kind === 'slides') {
    const i = slideAt[p.id] || 0;
    const slides = p.slides.map((s) => {
      if (s.type === 'photo') return `<div><img class="ph ken" src="${s.img}" alt="${esc(s.alt)}"><span class="tag">${esc(s.tag)}</span><span class="stkline" style="font-size:26px"><span class="stk">${esc(s.sticker)}</span></span></div>`;
      if (s.type === 'stat') return `<div class="slide-stat"><span><span class="big">${esc(s.big)}</span><div class="line">${esc(s.line)}</div></span><span class="foot"><span>${esc(s.kicker)}</span><b>${esc(s.quote)}</b></span></div>`;
      return `<div class="slide-pat"><span class="k">${esc(s.tag)}</span><span><div class="a">${esc(s.a)}</div><div class="b">${esc(s.b)}</div></span><a href="#lesson">${esc(s.cta)}</a></div>`;
    }).join('');
    return `<div class="media m45"><div class="track" style="transform:translateX(${-100 * i}%)">${slides}</div><span class="count">${i + 1}/${p.slides.length}</span>
      <button class="tap l" data-slide="${p.id}" data-d="-1" aria-label="Previous slide"></button><button class="tap r" data-slide="${p.id}" data-d="1" aria-label="Next slide"></button></div>`;
  }
  if (p.kind === 'landscape') {
    const i = slideAt[p.id] || 0;
    return `<div class="media m169" id="m-${p.id}"><div class="track" style="transform:translateX(${-100 * i}%)">${p.frames.map((f) => `<div><img class="ph" src="${f}" alt=""></div>`).join('')}</div>
      <span class="count">${i + 1}/${p.frames.length}</span>
      <button class="tap l" data-slide="${p.id}" data-d="-1" aria-label="Previous frame"></button><button class="tap r" data-slide="${p.id}" data-d="1" aria-label="Next frame"></button>
      <button class="play" data-video="${p.id}" aria-label="Play the video">${I.play}</button></div>
      <a class="cta" href="${p.cta.href}" target="_blank" rel="noopener" style="background:${p.cta.color}">${esc(p.cta.text)}${I.chev}</a>`;
  }
  if (p.kind === 'youtube') {
    return `<div class="media m169" id="m-${p.id}"><img class="ph" src="${p.img}" alt="${esc(p.title)}"><button class="play" data-yt="${p.yt}" data-host="m-${p.id}" aria-label="Play ${esc(p.title)}">${I.play}</button><span class="dur">${esc(p.dur)}</span></div>`;
  }
  return `<div class="media m45"><img class="ph" src="${p.img}" alt="${esc(p.alt)}"><span class="tag w">${esc(p.tag)}</span>
    <span class="stkline"><span class="bigplate">${esc(p.big)}</span><br><span style="font-size:20px"><span class="stk">${esc(p.sticker)}</span></span></span></div>`;
}
function acts(id, dotsFor) {
  const n = counts[id] || 0;
  const dots = dotsFor ? `<span class="dots">${Array.from({ length: dotsFor }, (_, k) => `<i class="${k === (slideAt[id] || 0) ? 'on' : ''}"></i>`).join('')}</span>` : '';
  return `<div class="acts">
      <button class="ib ${me.useful.has(id) ? 'liked' : ''}" data-useful="${id}" aria-label="Useful" aria-pressed="${me.useful.has(id)}">${I.heart}</button>
      <button class="ib" data-share="${id}" aria-label="Share">${I.share}</button>${dots}
      <button class="ib ${me.saves.has(id) ? 'saved' : ''}" data-save="${id}" aria-label="Save" aria-pressed="${me.saves.has(id)}" style="margin-left:auto">${I.save}</button>
    </div>${n ? `<div class="cap" style="padding-bottom:4px"><span class="n">${n} ${n === 1 ? 'manager' : 'managers'} found this useful</span></div>` : ''}`;
}
function postHtml(p) {
  const c = chan(p.channel);
  const dots = p.kind === 'slides' ? p.slides.length : p.kind === 'landscape' ? p.frames.length : 0;
  const title = p.title ? `<b>${esc(p.title)}</b> ` : '';
  return `<article class="po" data-post="${p.id}">
    <div class="ph-head"><a href="#c-${c.id}">${avatar(c)}</a><a class="who" href="#c-${c.id}"><b>${esc(c.handle)}</b><span>${esc(p.sub)}</span></a></div>
    ${postMedia(p)}${acts(p.id, dots)}
    <div class="cap"><span><span class="n">${esc(c.handle)}</span> ${title}${esc(p.caption)}</span><span class="t">${esc(p.when)}</span></div>
  </article>`;
}
function artifactPost(a) {
  const m = C.modules.find((x) => x.n === a.module);
  const img = a.image_path ? `<div class="media m45"><img class="ph" src="${account.imageUrl(a.image_path)}" alt="Artifact screenshot"></div>` : '';
  return `<article class="po">
    <div class="ph-head"><span class="av" style="background:#E2E8F0"><span><span class="ini" style="height:100%">${esc(initials(a.display_as))}</span></span></span><span class="who"><b>${esc(a.display_as)}</b><span>Artifact · Module ${esc(a.module)} · ${esc(m ? m.name : '')}</span></span></div>
    ${img}${acts('art-' + a.id, 0)}
    <div class="cap">${a.ran_on ? `<span><span class="n">Ran it on</span> ${esc(a.ran_on)}</span>` : ''}${a.found ? `<span><span class="n">Found</span> ${esc(a.found)}</span>` : ''}${a.changed ? `<span><span class="n">Changed</span> ${esc(a.changed)}</span>` : ''}<span class="t">${new Date(a.created_at).toLocaleDateString()}</span></div>
  </article>`;
}
function feed() {
  const signed = account.signedIn();
  const mine = signed ? `<a class="st" href="#new"><span class="me">${esc(initials(account.email()))}<i>+</i></span><b>Your artifact</b></a>` : `<button class="st" data-join="1"><span class="me">+<i>+</i></span><b>Join free</b></button>`;
  const stories = C.channels.map((c) => c.live
    ? `<a class="st" href="${c.id === 'preshift' ? '#lesson' : '#c-' + c.id}"><span class="ring" style="background:${ringBg(c.ring)}"><span><img class="ph" src="${c.avatar}" alt=""></span></span><b>${esc(c.id === 'vbc' ? 'VideoBookclub' : c.name)}</b></a>`
    : `<a class="st off" href="#channels"><span class="dash">${esc(c.initials)}</span><b>${esc(c.name)}</b></a>`).join('');
  const posts = [...C.posts.map(postHtml)];
  approved.forEach((a, k) => posts.splice(Math.min(1 + k * 2, posts.length), 0, artifactPost(a)));
  return `<header class="top"><span style="display:flex;align-items:center;gap:2px"><a href="#new" class="ib" aria-label="Post an artifact">${I.plus}</a><span class="word">Preshift<small>Floor School</small></span></span>
      <a href="#me" class="ib" aria-label="Your activity" style="position:relative">${I.heart}</a></header>
    <div class="tray hs">${mine}${stories}</div>${posts.join('')}
    <div class="empty">You're all caught up. New lessons land every week.</div>`;
}

// ---------- channels
function channels(q = '') {
  const live = C.channels.filter((c) => c.live && (c.name + c.about).toLowerCase().includes(q.toLowerCase()));
  const soon = C.channels.filter((c) => !c.live && (c.name + c.about).toLowerCase().includes(q.toLowerCase()));
  const tiles = [...C.channelGrids.sopleased.slice(0, 2), ...C.channelGrids.vbc.slice(5, 7), C.channelGrids.preshift[0], C.channelGrids.vbc[8]];
  return `<div style="position:sticky;top:0;z-index:10;background:rgba(255,255,255,.97);backdrop-filter:blur(12px);padding-top:env(safe-area-inset-top,0px)">
      <label class="search">${I.search.replace('class="ic"', 'style="width:17px;height:17px;fill:none;stroke:#64748B;stroke-width:2"')}<input id="q" type="search" placeholder="Search channels" value="${esc(q)}" aria-label="Search channels"></label></div>
    <div class="h2">Channels</div>
    ${live.map((c) => `<div class="row"><a class="pic" href="#c-${c.id}"><img class="ph" src="${c.avatar}" alt=""></a><a class="txt" href="#c-${c.id}"><b>${esc(c.name)}</b><small>@${esc(c.handle)}</small><span>${esc(c.about)}</span></a>
      <button class="fb ${me.follows.has(c.id) ? '' : 'blue'}" data-follow="${c.id}">${me.follows.has(c.id) ? 'Following' : 'Follow'}</button></div>`).join('') || '<div class="sub2">No channel matches that.</div>'}
    ${soon.length ? `<div class="h2" style="border-top:1px solid var(--line);margin-top:6px;padding-top:16px">In the studio</div><div class="sub2">Built, not published yet.</div>
    ${soon.map((c) => `<div class="row"><span class="pic dash" style="width:54px;height:54px;font-size:16px">${esc(c.initials)}</span><span class="txt"><b>${esc(c.name)}</b><span>${esc(c.about)}</span></span>
      <button class="fb line" data-notify="${c.id}">${me.notify.has(c.id) ? 'On the list' : 'Notify me'}</button></div>`).join('')}` : ''}
    <div class="h2" style="border-top:1px solid var(--line);margin-top:6px;padding-top:16px">Trending this week</div>
    <div class="grid">${tiles.map(tileHtml).join('')}</div>`;
}
function tileHtml(t) {
  const attrs = t.yt ? `data-ytfull="${t.yt}"` : t.video ? `data-vfull="${t.video}"` : t.full ? `data-imgfull="${t.full}"` : '';
  const inner = `<img class="ph" src="${t.img}" alt="">${t.yt || t.video ? '<svg class="rc" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M10 8.5v7l6-3.5z"/></svg>' : ''}${t.label ? `<span class="lab">${esc(t.label)}</span>` : ''}`;
  return t.href ? `<a class="tile" href="${t.href}">${inner}</a>` : `<button class="tile" ${attrs} aria-label="${esc(t.label || 'Open')}">${inner}</button>`;
}
function channelPage(id) {
  const c = chan(id);
  if (!c || !c.live) return channels();
  const grid = C.channelGrids[id] || [];
  const stats = c.stats || [[String(C.posts.filter((p) => p.channel === id).length), 'posts'], ['6', 'modules'], ['Free', 'always']];
  const hl = id === 'preshift' ? C.modules.map((m) => [m.img, m.short]) : grid.filter((t) => t.name).slice(0, 4).map((t) => [t.img, t.name]);
  const cta = c.cta ? `<a class="fb" href="${c.cta.href}" target="_blank" rel="noopener" style="background:${c.cta.color};color:#fff">${esc(c.cta.text)}</a>` : `<a class="fb" href="#lesson" style="background:var(--blue2);color:#fff">Start Lesson 01</a>`;
  return `<header class="top"><a href="#channels" class="ib" aria-label="Back">${I.back}</a><span style="flex:1;font-size:19px;font-weight:700;letter-spacing:-.03em">${esc(c.handle)}</span><span style="width:43px"></span></header>
    <div class="prof"><span class="big" style="background:${ringBg(c.ring)}"><span><img class="ph" src="${c.avatar}" alt=""></span></span>
      <span class="stats">${stats.map(([a, b]) => `<span><b>${esc(a)}</b><small>${esc(b)}</small></span>`).join('')}</span></div>
    <div class="bio"><b>${esc(c.name)}</b><span>${esc(c.about)}</span><a href="${c.link}" target="_blank" rel="noopener">${esc(c.linkText)}</a></div>
    <div class="btns"><button class="fb ${me.follows.has(id) ? '' : 'blue'}" data-follow="${id}">${me.follows.has(id) ? 'Following' : 'Follow'}</button>${cta}</div>
    <div class="hl hs">${hl.map(([img, l]) => `<span><span class="ring"><span><img class="ph" src="${img}" alt=""></span></span>${esc(l)}</span>`).join('')}</div>
    <div class="tabs2"><span class="on">${I.reel.replace('class="fillme" ', '')}</span><span>${I.grid}</span></div>
    <div class="grid">${grid.map(tileHtml).join('')}</div>`;
}

// ---------- profile
function profile() {
  if (!account.signedIn()) {
    return `<header class="top"><span class="word" style="padding-left:12px">Your profile</span></header>
      <div class="empty"><p style="font-size:17px;font-weight:600;color:var(--ink);margin:0 0 8px">Lessons, badges and your artifacts live here.</p>Join free to keep your place and earn your first badge.</div>
      <div style="padding:0 16px"><button class="go" data-join="1">Join Floor School</button></div>`;
  }
  const em = account.email();
  const earned = new Set(me.mine.filter((a) => a.status === 'approved').map((a) => a.module));
  const done = ls.get('fs:lessonDone', []);
  const hl = C.modules.map((m) => earned.has(m.n)
    ? `<span><span class="arc"><span><span class="ring" style="background:${ringBg('#2563EB')}"><span style="background:#0F172A url(${m.img}) center/cover;display:flex;align-items:center;justify-content:center">${I.badge}</span></span></span></span>${esc(m.short)}</span>`
    : `<span><span class="ring"><span><img class="ph" src="${m.img}" alt="" style="filter:grayscale(1) brightness(.9)"></span><span class="lk">${I.lock}</span></span><span style="color:var(--mute)">${esc(m.short)}</span></span>`).join('');
  const tiles = C.modules.map((m) => {
    const mine = me.mine.find((a) => a.module === m.n);
    if (mine) {
      const pic = mine.image_path ? `<img class="ph" src="${account.imageUrl(mine.image_path)}" alt="">` : `<img class="ph" src="${m.img.replace('-sq', '-34')}" alt="">`;
      const lab = mine.status === 'approved' ? 'Posted' : mine.status === 'pending' ? 'In review' : 'Not posted';
      return `<span class="tile">${pic}<span class="lab">${lab}</span></span>`;
    }
    return m.open ? `<a class="tile" href="#lesson"><img class="ph" src="${m.img.replace('-sq', '-34')}" alt=""><span class="lab">Lesson ${m.n}${done.includes(m.n) ? ' · watched' : ''}</span></a>`
      : `<span class="tile"><img class="ph" src="${m.img.replace('-sq', '-34')}" alt="" style="filter:grayscale(1) brightness(.55)"><span class="lock">${I.lockBig}Module ${m.n}</span></span>`;
  }).join('');
  return `<header class="top"><span style="padding-left:12px;font-size:21px;font-weight:700;letter-spacing:-.03em">${esc(em.split('@')[0])}</span><span style="display:flex"><a href="#new" class="ib" aria-label="Post an artifact">${I.plus}</a>${me.admin ? `<a href="#admin" class="ib" aria-label="Review queue" style="font-size:13px;font-weight:700;color:var(--blue2)">Review</a>` : ''}</span></header>
    <div class="prof"><span class="big" style="background:${ringBg('#2563EB')}"><span>${esc(initials(em))}</span></span>
      <span class="stats"><span><b>${me.mine.length}</b><small>${me.mine.length === 1 ? 'artifact' : 'artifacts'}</small></span><span><b>${earned.size}</b><small>${earned.size === 1 ? 'badge' : 'badges'}</small></span><span><b>${done.length}/6</b><small>modules</small></span></span></div>
    <div class="bio"><b>${esc(em)}</b><span>Floor School · Preshift</span></div>
    <div class="btns"><a class="fb" href="#new">Post an artifact</a><button class="fb" data-signout="1">Sign out</button></div>
    <div class="hl hs">${hl}</div>
    <div class="tabs2"><span class="on">${I.grid}</span></div><div class="grid">${tiles}</div>
    <div class="fine" style="padding:18px 16px"><a href="privacy.html">Privacy</a> · <button class="fb line" data-wipe="1" style="height:28px;font-size:12px;padding:0 10px">Delete my account data</button></div>`;
}

// ---------- lesson
function lesson(at) {
  const L = C.lesson, ch = L.chapters[at];
  const bars = L.chapters.map((_, k) => `<i class="${k < at ? 'done' : ''}"><b style="${k === at ? 'width:100%;transition:width 6s linear' : ''}"></b></i>`).join('');
  let body = '';
  if (ch.kind === 'alert') {
    body = `<div class="card"><div style="display:flex;align-items:center;gap:9px"><span class="pill g" style="width:28px;height:28px;border-radius:99px;display:flex;align-items:center;justify-content:center;font-weight:700">M</span><b style="flex:1;font-size:13px">Medallia</b><span style="font-size:11.5px;color:var(--faint)">Alert</span></div>
      <div style="font-size:15px;font-weight:700;line-height:1.28">${esc(ch.title)}</div>
      <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;font-size:12px;color:var(--mute)">To: <span class="pill g">${esc(ch.to[0])}</span><span class="pill r">${esc(ch.to[1])}</span></div>
      <div style="border-top:1px solid var(--line);padding-top:10px;display:flex;flex-direction:column;gap:9px">
        <div class="r"><span>Guest</span><span style="width:92px;height:9px;border-radius:99px;background:var(--line2)"></span></div>
        ${ch.rows.map(([a, b]) => `<div class="r"><span>${esc(a)}</span><b style="color:${b === 'Overdue' ? '#BE123C' : 'var(--ink)'}">${esc(b)}</b></div>`).join('')}
        <div class="flag"><span style="font-size:12.5px;color:var(--mute)">${esc(ch.field)}</span><em>“${esc(ch.value)}”</em></div></div></div>`;
  } else if (ch.kind === 'quote') {
    body = `<div class="qcard"><span class="k">${esc(ch.kicker)}</span><span class="q">${esc(ch.quote)}</span></div>`;
  } else if (ch.kind === 'rule') {
    body = `<div class="qcard"><span class="k">${esc(ch.kicker)}</span><span class="a">${esc(ch.a)}</span><span class="a b">${esc(ch.b)}</span></div>`;
  } else if (ch.kind === 'clock') {
    body = `<div class="qcard"><span class="k">${esc(ch.kicker)}</span><span class="clk">${ch.items.map(([a, b]) => `<span><b>${esc(a)}</b><small>${esc(b)}</small></span>`).join('')}</span></div>`;
  } else {
    body = `<div class="qcard"><span class="k">${esc(ch.kicker)}</span><ol>${ch.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>`;
  }
  const last = at === L.chapters.length - 1;
  const c = chan('preshift');
  return `<div class="reel" role="dialog" aria-label="Lesson ${L.n}"><img class="bg" src="${L.bg}" alt=""><div class="veil"></div>
    <div class="hd"><div class="bars">${bars}</div><div class="ttl"><span><b>Lesson ${L.n}</b><small>Chapter ${at + 1} of ${L.chapters.length}</small></span><a href="#feed" class="ib" aria-label="Close" style="color:#fff;padding:6px">${I.x}</a></div></div>
    <div class="stage"><div class="tapzone"><button class="l" data-ch="${at - 1}" aria-label="Previous chapter"></button><button class="r" data-ch="${at + 1}" aria-label="Next chapter"></button></div>
      ${body}<div class="sticker" style="margin-right:60px"><span class="stk">${esc(ch.sticker)}</span></div></div>
    <div class="rail"><span><button class="ib ${me.useful.has('lesson-01') ? 'liked' : ''}" data-useful="lesson-01" aria-label="Useful">${I.heart}</button>Useful</span><span><button class="ib ${me.saves.has('lesson-01') ? 'saved' : ''}" data-save="lesson-01" aria-label="Save">${I.save}</button>Save</span><span><button class="ib" data-share="lesson-01" aria-label="Share">${I.share}</button>Share</span></div>
    <div class="panel"><div style="display:flex;align-items:center;gap:9px">${avatar(c, ';width:32px;height:32px')}<b style="font-size:14px">${esc(c.handle)}</b><span style="font-size:13px;color:var(--mute)">${esc(L.title)}</span></div>
      <p>${esc(ch.caption)}</p>
      ${last ? `<a class="go" href="#new">Run this on your property</a>` : `<button class="go" data-ch="${at + 1}">Next</button>`}</div></div>`;
}

// ---------- join sheet
function openJoin(why) {
  closeSheet();
  const s = document.createElement('div');
  s.id = 'sheetwrap';
  s.innerHTML = `<div class="scrim" data-close="1"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Join Floor School"><div class="grab"></div>
    <h3 class="in">${esc(why || 'Keep watching. It’s free.')}</h3>
    <p class="in">One lesson a week, built on a real hotel. Run it on your own property and post what you found.</p>
    <div class="checks in"><span><i>${I.tick}</i>Six lessons, one a week</span><span><i>${I.tick}</i>A badge for every artifact you post</span><span><i>${I.tick}</i>Follow Preshift, SOPleased and The VideoBookclub</span></div>
    <div class="in" id="gbtn" style="display:flex;justify-content:center;min-height:44px"></div><div class="msg" id="gmsg"></div>
    <div class="fine in">Google sign-in only. We keep your email and what you post — nothing else. <a href="privacy.html">Privacy</a></div></div>`;
  document.body.appendChild(s);
  s.querySelector('[data-close]').onclick = closeSheet;
  if (account.googleClientId()) googleButton(account.googleClientId(), $('gbtn'), $('gmsg'));
  else $('gmsg').textContent = 'Sign-in is not set up yet.';
}
function closeSheet() { const s = $('sheetwrap'); if (s) s.remove(); }
async function googleButton(clientId, holder, msg) {
  const raw = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  const draw = () => {
    window.google.accounts.id.initialize({
      client_id: clientId, nonce: hashed, ux_mode: 'popup',
      callback: async (reply) => {
        msg.textContent = 'Signing you in…';
        if (await account.signInWithGoogle(reply.credential, raw)) location.reload();
        else msg.textContent = 'Google sign-in did not finish. Try again.';
      },
    });
    window.google.accounts.id.renderButton(holder, { type: 'standard', theme: 'filled_blue', size: 'large', text: 'continue_with', shape: 'pill', logo_alignment: 'left', width: Math.min(340, holder.clientWidth || 320) });
  };
  if (window.google && window.google.accounts) { draw(); return; }
  const sc = document.createElement('script');
  sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true; sc.onload = draw;
  sc.onerror = () => { msg.textContent = 'Google sign-in could not load. Check your connection.'; };
  document.head.appendChild(sc);
}

// ---------- submit
let draft = { file: null, preview: '', module: '01', ran_on: '', found: '', changed: '', hide: true };
function submit() {
  if (!account.signedIn()) {
    return `<header class="top"><a href="#feed" class="ib" aria-label="Back">${I.back}</a><b>New artifact</b><span style="width:43px"></span></header>
      <div class="empty">Join free to post what you ran on your property. Every post is reviewed before anyone sees it.</div><div style="padding:0 16px"><button class="go" data-join="1">Join Floor School</button></div>`;
  }
  const em = account.email();
  return `<header class="top"><a href="#feed" class="ib" style="font-size:16px;padding:9px 12px">Cancel</a><b style="font-size:16px">New artifact</b><button class="ib" data-post-art="1" style="font-size:16px;font-weight:600;color:var(--blue2);padding:9px 12px">Share</button></header>
    <div class="form">
      <div class="shot"><label class="pick" for="file">${draft.preview ? `<img src="${draft.preview}" alt="">` : `${I.img}Add`}</label><input id="file" type="file" accept="image/jpeg,image/png,image/webp" hidden>
        <div class="field" style="border:none;padding:0;flex:1"><label for="ran">What you ran it on</label><textarea id="ran" rows="4" maxlength="400" placeholder="Ten alerts from this week's queue">${esc(draft.ran_on)}</textarea></div></div>
      <div class="field"><label for="found">What you found</label><textarea id="found" rows="3" maxlength="600" placeholder="4 of 10 were compliments">${esc(draft.found)}</textarea></div>
      <div class="field"><label for="changed">What you changed</label><textarea id="changed" rows="3" maxlength="600" placeholder="Compliments now get a thank-you, not a ticket">${esc(draft.changed)}</textarea></div>
      <div class="line"><label for="mod">Module</label><select id="mod" style="font:inherit;border:none;background:none;color:var(--mute);text-align:right">${C.modules.map((m) => `<option value="${m.n}" ${m.n === draft.module ? 'selected' : ''}>${m.n} · ${esc(m.name)}</option>`).join('')}</select></div>
      <div class="line"><span>Hide my property<small>Posting as “${esc(draft.hide ? 'A Floor School manager' : em.split('@')[0])}”</small></span><button class="tog ${draft.hide ? 'on' : ''}" id="hide" role="switch" aria-checked="${draft.hide}" aria-label="Hide my property"><i></i></button></div>
      <div class="note">${I.shield}<span>Take guest names, phone numbers, emails and room numbers out of the screenshot before you upload it. Posts with guest details are turned down.</span></div>
      <div class="note" style="flex-direction:column;gap:4px"><b style="color:var(--ink)">What counts</b>Something you actually ran on your own property. A screenshot, a count, a before and after. Not an opinion about AI. Every post is reviewed before it goes up.</div>
      <div class="foot"><button class="go" data-post-art="1">Share artifact</button><div class="msg" id="pmsg"></div></div></div>`;
}
async function postArtifact() {
  const msg = $('pmsg');
  draft.ran_on = $('ran').value.trim(); draft.found = $('found').value.trim(); draft.changed = $('changed').value.trim(); draft.module = $('mod').value;
  if (!draft.found) { msg.textContent = 'Say what you found — that is the artifact.'; $('found').focus(); return; }
  document.querySelectorAll('[data-post-art]').forEach((b) => { b.disabled = true; });
  msg.textContent = 'Posting…';
  let path = null;
  if (draft.file) { path = await account.upload(draft.file); if (!path) { msg.textContent = 'The screenshot did not upload. Try a smaller image.'; document.querySelectorAll('[data-post-art]').forEach((b) => { b.disabled = false; }); return; } }
  const ok = await account.api('POST', '/rest/v1/fs_artifacts', { module: draft.module, ran_on: draft.ran_on, found: draft.found, changed: draft.changed, display_as: draft.hide ? 'A Floor School manager' : account.email().split('@')[0], image_path: path }, { Prefer: 'return=minimal' });
  if (!ok) { msg.textContent = 'That did not post. Check your connection and try again.'; document.querySelectorAll('[data-post-art]').forEach((b) => { b.disabled = false; }); return; }
  draft = { file: null, preview: '', module: '01', ran_on: '', found: '', changed: '', hide: true };
  await loadMine();
  toast('Sent for review. You’ll see it on your profile.');
  location.hash = '#me';
}

// ---------- admin
async function admin() {
  if (!me.admin) return '<div class="empty">This page is for reviewers.</div>';
  const rows = await account.api('GET', '/rest/v1/fs_artifacts?select=*&status=eq.pending&order=created_at.asc') || [];
  return `<header class="top"><a href="#me" class="ib" aria-label="Back">${I.back}</a><b style="font-size:16px">Review queue · ${rows.length}</b><span style="width:43px"></span></header>
    ${rows.length ? rows.map((a) => `<div class="rev">${a.image_path ? `<img src="${account.imageUrl(a.image_path)}" alt="Submitted screenshot">` : ''}
      <span class="meta">Module ${esc(a.module)} · ${esc(a.display_as)} · ${new Date(a.created_at).toLocaleString()}</span>
      ${a.ran_on ? `<span><b>Ran it on</b> ${esc(a.ran_on)}</span>` : ''}<span><b>Found</b> ${esc(a.found)}</span>${a.changed ? `<span><b>Changed</b> ${esc(a.changed)}</span>` : ''}
      <span class="act"><button class="fb blue" data-review="${a.id}" data-to="approved">Approve</button><button class="fb line" data-review="${a.id}" data-to="rejected">Turn down</button></span></div>`).join('')
      : '<div class="empty">Nothing waiting. New artifacts land here before anyone sees them.</div>'}`;
}

// ---------- video
function playYouTube(id, host) {
  const h = $(host);
  if (!h) return openViewer(`<div class="media m169" style="width:100%;max-width:900px"><iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Video"></iframe></div>`);
  h.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Video"></iframe>`;
}
function playVideo(src, host) {
  const v = `<video src="${src}" controls autoplay playsinline preload="metadata"></video>`;
  const h = host && $(host);
  if (h) { h.innerHTML = v; return; }
  openViewer(`<div class="media m169" style="width:100%;max-width:900px">${v}</div>`);
}
function openViewer(inner) {
  const d = document.createElement('div'); d.className = 'viewer'; d.id = 'viewer';
  d.innerHTML = `${inner}<button class="ib x" aria-label="Close">${I.x}</button>`;
  d.onclick = (e) => { if (e.target === d || e.target.closest('.x')) d.remove(); };
  document.body.appendChild(d);
}

// ---------- router
const view = $('view');
let lastRoute = '';
async function render() {
  const h = location.hash.replace(/^#/, '') || 'feed';
  const [name, arg] = h.split('/');
  let html = ''; let active = '';
  document.body.style.overflow = '';
  if (name === 'lesson') {
    const at = Math.max(0, Math.min(C.lesson.chapters.length - 1, Number(arg) || 0));
    if (at === C.lesson.chapters.length - 1) { const d = ls.get('fs:lessonDone', []); if (!d.includes('01')) ls.set('fs:lessonDone', [...d, '01']); }
    html = lesson(at); active = 'lesson'; document.body.style.overflow = 'hidden';
  } else if (name === 'channels') { html = channels(); active = 'channels'; }
  else if (name.startsWith('c-')) { html = channelPage(name.slice(2)); active = 'channels'; }
  else if (name === 'me') { html = profile(); active = 'me'; }
  else if (name === 'new') { html = submit(); }
  else if (name === 'admin') { html = await admin(); active = 'me'; }
  else { html = feed(); active = 'feed'; }
  view.innerHTML = html + (name === 'lesson' ? '' : nav(active));
  if (lastRoute !== h && name !== 'lesson') window.scrollTo(0, 0);
  lastRoute = h;
  document.title = name === 'lesson' ? 'Lesson 01 · Floor School' : 'Floor School by Preshift';
  wire();
}
function wire() {
  const q = $('q');
  if (q) q.oninput = () => { const pos = q.selectionStart; view.innerHTML = channels(q.value) + nav('channels'); wire(); const n = $('q'); n.focus(); n.setSelectionRange(pos, pos); };
  const f = $('file');
  if (f) f.onchange = () => { const file = f.files[0]; if (!file) return; if (file.size > 5242880) { toast('Pick an image under 5 MB.'); return; } draft.file = file; draft.preview = URL.createObjectURL(file); keepDraft(); render(); };
  const hide = $('hide');
  if (hide) hide.onclick = () => { keepDraft(); draft.hide = !draft.hide; render(); };
}
function keepDraft() { ['ran', 'found', 'changed'].forEach((k) => { const el = $(k); if (el) draft[{ ran: 'ran_on', found: 'found', changed: 'changed' }[k]] = el.value; }); const m = $('mod'); if (m) draft.module = m.value; }

document.addEventListener('click', async (e) => {
  const t = e.target.closest('button, a');
  if (!t) return;
  const d = t.dataset;
  if (d.join) { openJoin(); return; }
  if (d.slide) {
    const p = C.posts.find((x) => x.id === d.slide); const n = p.slides ? p.slides.length : p.frames.length;
    slideAt[d.slide] = Math.max(0, Math.min(n - 1, (slideAt[d.slide] || 0) + Number(d.d)));
    const art = t.closest('article'); if (art) { const tmp = document.createElement('div'); tmp.innerHTML = postHtml(p); art.replaceWith(tmp.firstElementChild); }
    return;
  }
  if (d.ch !== undefined) { const n = Number(d.ch); if (n < 0) return; if (n >= C.lesson.chapters.length) { location.hash = '#new'; return; } location.hash = `#lesson/${n}`; return; }
  if (d.useful) { if (needSignIn('Join free to keep what’s useful.')) return; await toggle(me.useful, 'fs_reactions', { post_id: d.useful, kind: 'useful' }, d.useful); counts[d.useful] = Math.max(0, (counts[d.useful] || 0) + (me.useful.has(d.useful) ? 1 : -1)); render(); return; }
  if (d.save) { if (needSignIn('Join free to save lessons.')) return; await toggle(me.saves, 'fs_reactions', { post_id: d.save, kind: 'save' }, d.save); render(); return; }
  if (d.follow) { if (needSignIn('Join free to follow channels.')) return; await toggle(me.follows, 'fs_follows', { channel: d.follow }, d.follow); render(); return; }
  if (d.notify) { if (needSignIn('Join free and we’ll tell you when it launches.')) return; await toggle(me.notify, 'fs_notify', { channel: d.notify }, d.notify); render(); return; }
  if (d.share) {
    const url = location.origin + location.pathname + (d.share === 'lesson-01' ? '#lesson' : '#feed');
    try { if (navigator.share) { await navigator.share({ title: 'Floor School', url }); return; } await navigator.clipboard.writeText(url); toast('Link copied.'); } catch { /* dismissed */ }
    return;
  }
  if (d.yt) { playYouTube(d.yt, d.host); return; }
  if (d.video) { const p = C.posts.find((x) => x.id === d.video); playVideo(p.video, `m-${p.id}`); return; }
  if (d.ytfull) { playYouTube(d.ytfull); return; }
  if (d.vfull) { playVideo(d.vfull); return; }
  if (d.imgfull) { openViewer(`<img src="${d.imgfull}" alt="Standard operating procedure">`); return; }
  if (d.postArt) { await postArtifact(); return; }
  if (d.review) { const ok = await account.api('PATCH', `/rest/v1/fs_artifacts?id=eq.${d.review}`, { status: d.to, reviewed_at: new Date().toISOString() }, { Prefer: 'return=minimal' }); toast(ok ? (d.to === 'approved' ? 'Posted to the feed.' : 'Turned down.') : 'That did not save.'); await loadPublic(); render(); return; }
  if (d.signout) { await account.signOut(); location.hash = '#feed'; location.reload(); return; }
  if (d.wipe) {
    if (t.dataset.armed !== '1') { t.dataset.armed = '1'; t.textContent = 'Tap again to delete everything'; return; }
    await Promise.all([account.api('DELETE', '/rest/v1/fs_follows?channel=neq.'), account.api('DELETE', '/rest/v1/fs_reactions?post_id=neq.'), account.api('DELETE', '/rest/v1/fs_notify?channel=neq.'), account.api('DELETE', `/rest/v1/fs_artifacts?user_id=eq.${account.userId()}`)]);
    await account.signOut(); toast('Deleted.'); location.hash = '#feed'; location.reload();
  }
});
document.addEventListener('keydown', (e) => {
  if (!location.hash.startsWith('#lesson')) return;
  const at = Number(location.hash.split('/')[1]) || 0;
  if (e.key === 'ArrowRight') location.hash = `#lesson/${Math.min(C.lesson.chapters.length - 1, at + 1)}`;
  if (e.key === 'ArrowLeft') location.hash = `#lesson/${Math.max(0, at - 1)}`;
  if (e.key === 'Escape') location.hash = '#feed';
});
addEventListener('hashchange', () => { closeSheet(); render(); });

(async () => {
  const [cfg, content] = await Promise.all([fetch('config.json').then((r) => r.json()).catch(() => null), fetch('content/feed.json').then((r) => r.json())]);
  C = content;
  await account.init(cfg);
  render();
  await Promise.all([loadPublic(), loadMine()]);
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
