import { roles } from './data.js';
import { sendThankYou } from './notes.js';
import { priority } from './showcase.js';

const safe = v => String(v ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const xbtn = (label, action, id = '') => '<button type="button" class="btn secondary small" data-x-action="' + action + '" data-id="' + safe(id) + '">' + label + '</button>';
const dateText = d => new Date(d).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const openListing = l => ['Available','Requested'].includes(l.status) && new Date(l.deadline).getTime() > Date.now();

export function notesPanel(state, u) {
  const collected = state.listings.filter(l => l.status === 'Collected' && (l.owner === u.id || l.reservedBy === u.id));
  const notes = (state.notes || []).filter(n => n.sender === u.id || n.recipient === u.id);
  const pending = collected.filter(l => l.reservedBy === u.id && !notes.some(n => n.listing === l.id));
  return '<div class="panel"><h2>Thank-you notes</h2><p>Celebrate completed food rescues.</p>' +
    pending.map(l => '<div class="activity-row"><strong>' + safe(l.name) + '</strong>' + xbtn('Send Thank-You Note','note-compose',l.id) + '</div>').join('') +
    (notes.length ? notes.map(n => '<article class="thank-card"><span class="eyebrow">RESCUE THANK-YOU</span><h3>Thank you, ' + safe(n.donorOrg) + '!</h3>' +
      '<p>' + safe(n.message) + '</p><p>' + safe(n.ngoOrg) + ' · ' + safe(n.meals) + ' meals · ' + dateText(n.collectedAt) + '</p>' +
      xbtn('Download Rescue Card','note-download',n.id) + '</article>').join('') : '<p class="empty">No thank-you notes yet.</p>') + '</div>';
}

export function initInteractions(api) {
  const { getState, getUser, transact, render, go, toast, requestListing, openDashboard, startPost } = api;
  let chatOpen = false, chatMessages = [], guideStep = -1, mode = 'donor';
  try { mode = localStorage.getItem('nourish-rescue-mode') || 'donor'; } catch {}
  const dock = document.createElement('div');
  dock.className = 'guide-dock';
  dock.innerHTML = '<section class="guide-panel" id="guide-panel" aria-label="Nourish Guide" hidden></section>' +
    '<button class="guide-toggle" type="button" aria-controls="guide-panel" aria-expanded="false" aria-label="Open Nourish Guide"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21 11a8 8 0 0 1-8 8H8l-5 3 1-6a8 8 0 1 1 17-5Z"/><path d="M8 11h.1m4 0h.1m4 0h.1" stroke-width="3" stroke-linecap="round"/></svg></button>';
  document.body.append(dock);
  const panel = dock.querySelector('.guide-panel'), toggle = dock.querySelector('.guide-toggle');
  function paintChat() {
    panel.innerHTML = '<div class="guide-header"><strong>Nourish Guide</strong>' + xbtn('Close','guide-close') + '</div>' +
      '<div class="guide-log" role="log" aria-live="polite"><p class="guide-bubble">Hi! I’m Nourish Guide. How can I help you rescue food today?</p>' +
      chatMessages.map(m => '<div class="guide-bubble ' + (m.mine ? 'mine' : '') + '">' + safe(m.text) + (m.actions || '') + '</div>').join('') + '</div>' +
      '<div class="guide-actions">' + [['Post a Donation','guide-post'],['Find Donations','guide-find'],['Pickup Guidelines','guide-pickup'],['Track My Rescue','guide-track']].map(([t,a]) => xbtn(t,a)).join('') + '</div>' +
      '<form id="guide-search"><label>Search donations<input name="query" placeholder="Food or neighborhood" required></label><button class="btn primary small">Search</button></form>';
    const log = panel.querySelector('.guide-log'); log.scrollTop = log.scrollHeight;
  }
  function setChat(open) {
    chatOpen = open; panel.hidden = !open; toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open ? 'Close Nourish Guide' : 'Open Nourish Guide');
    if (open) { paintChat(); panel.querySelector('button')?.focus(); } else toggle.focus();
  }
  function reply(text, actions = '') { chatMessages.push({ text, actions }); paintChat(); }
  function search(query) {
    const q = query.trim().toLowerCase();
    const matches = getState().listings.filter(l => openListing(l) && (!q || [l.name,l.category,l.location,l.org].join(' ').toLowerCase().includes(q))).slice(0,5);
    chatMessages.push({ text:query || 'Available donations', mine:true });
    reply(matches.length ? 'These donations are currently listed for pickup.' : 'No available donations match that search. Try another food or neighborhood.',
      matches.map(l => xbtn(safe(l.name) + ' · ' + safe(l.location),'preview',l.id)).join(''));
  }
  toggle.addEventListener('click', () => setChat(!chatOpen));
  dock.addEventListener('keydown', e => { if (e.key === 'Escape' && chatOpen) setChat(false); });
  dock.addEventListener('submit', e => {
    if (e.target.id !== 'guide-search') return;
    e.preventDefault(); search(new FormData(e.target).get('query') || '');
  });
  function dialog(html, cls = '') {
    const d = document.createElement('dialog');
    d.className = 'experience-dialog ' + cls;
    d.setAttribute('aria-label',cls === 'preview-dialog' ? 'Donation quick preview' : 'Thank-you note');
    d.innerHTML = html; document.body.append(d);
    d.addEventListener('click', e => {
      if (e.target === d) {
        const r = d.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
      }
    });
    d.addEventListener('close', () => d.remove());
    d.showModal(); return d;
  }
  function preview(id) {
    const l = getState().listings.find(x => x.id === id);
    if (!l) return toast('Donation not found.',true);
    const d = dialog('<div class="dialog-head"><strong>Donation preview</strong><button class="btn secondary small" data-x-action="close">Close</button></div>' +
      '<img class="preview-image" src="' + safe(l.image) + '" alt="' + safe(l.name) + '">' +
      '<div class="preview-body"><span class="eyebrow">' + safe(l.status) + '</span><h2>' + safe(l.name) + '</h2><p>Donated by ' + safe(l.org) + '</p>' +
      '<dl class="facts">' + [['Servings',l.servings],['Location',l.location],['Pickup deadline',dateText(l.deadline)],['Storage',l.storage],['Allergens',l.allergens],['Dietary',l.dietary]].map(([k,v]) => '<div><dt>' + k + '</dt><dd>' + safe(v) + '</dd></div>').join('') + '</dl>' +
      '<div class="priority-meter" data-deadline="' + safe(l.deadline) + '"></div>' +
      (openListing(l) ? '<button class="btn primary" data-x-action="request" data-id="' + safe(id) + '">Request Donation</button>' : '<p>This donation is unavailable for requests.</p>') +
      '<a class="btn secondary" href="#detail/' + safe(id) + '" data-x-action="close">Full details</a></div>','preview-dialog');
    updateMeters(d);
  }
  function compose(id) {
    const l = getState().listings.find(x => x.id === id), u = getUser();
    if (!l || !u || l.reservedBy !== u.id || l.status !== 'Collected') return toast('This note is unavailable.',true);
    dialog('<div class="dialog-head"><strong>Send a thank-you</strong><button class="btn secondary small" data-x-action="close">Close</button></div>' +
      '<form id="note-form" data-id="' + safe(id) + '" class="note-form"><div class="thank-card"><span class="eyebrow">RESCUE THANK-YOU</span><h2>Thank you, ' + safe(l.org) + '!</h2>' +
      '<p>' + safe(u.org) + ' · ' + safe(l.servings) + ' meals · ' + dateText(l.history.find(h => h.status === 'Collected')?.at || Date.now()) + '</p></div>' +
      '<label>Your message<textarea name="message" required maxlength="500" rows="4">Your donation helped provide ' + safe(l.servings) + ' meals to our community.</textarea></label>' +
      '<button class="btn primary" type="submit">Send Thank-You Note</button></form>');
  }
  function download(id) {
    const n = (getState().notes || []).find(x => x.id === id && [x.sender,x.recipient].includes(getUser()?.id));
    if (!n) return toast('Note unavailable.',true);
    const c = document.createElement('canvas'); c.width = 1200; c.height = 800;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff8e7'; ctx.fillRect(0,0,1200,800);
    ctx.strokeStyle = '#a8c7a0'; ctx.lineWidth = 9; ctx.strokeRect(24,24,1152,752);
    ctx.fillStyle = '#285943'; ctx.font = 'bold 28px sans-serif'; ctx.fillText('NOURISHRELAY  ·  RESCUE THANK-YOU',70,95);
    function wrap(text, y, font, max = 1050) {
      ctx.font = font; let line = '';
      for (const word of String(text).split(/\s+/)) {
        const next = line ? line + ' ' + word : word;
        if (ctx.measureText(next).width > max && line) { ctx.fillText(line,70,y); y += 45; line = word; }
        else line = next;
      }
      if (line) ctx.fillText(line,70,y);
      return y + 52;
    }
    let y = wrap('Thank you, ' + n.donorOrg + '!',170,'bold 48px Georgia');
    y = wrap(n.message,y + 15,'30px sans-serif');
    ctx.fillStyle = '#52675a'; ctx.font = '24px sans-serif';
    ctx.fillText(n.ngoOrg.slice(0,65) + '  ·  ' + n.meals + ' meals  ·  ' + new Date(n.collectedAt).toLocaleDateString(),70,730);
    const a = document.createElement('a'); a.download = 'nourishrelay-rescue-card.png'; a.href = c.toDataURL('image/png'); a.click();
  }
  document.addEventListener('submit', e => {
    if (e.target.id !== 'note-form') return;
    e.preventDefault(); const f = e.target;
    try {
      transact(() => sendThankYou(getState(),f.dataset.id,getUser(),new FormData(f).get('message')));
      f.closest('dialog').close(); render(); toast('Thank-you note sent.');
    } catch (err) { toast(err.message,true); }
  });
  document.addEventListener('click', e => {
    const action = e.target.closest('[data-x-action]');
    const card = e.target.closest('.food-card[data-listing]');
    if (!action) {
      if (card && !e.target.closest('a,button,input')) preview(card.dataset.listing);
      return;
    }
    const a = action.dataset.xAction, id = action.dataset.id;
    if (a === 'close') { action.closest('dialog')?.close(); return; }
    if (a === 'preview') { if (chatOpen) setChat(false); preview(id); return; }
    if (a === 'request') { action.closest('dialog')?.close(); requestListing(id); return; }
    if (a === 'note-compose') { compose(id); return; }
    if (a === 'note-download') { download(id); return; }
    if (a === 'guide-close') { setChat(false); return; }
    if (a === 'guide-find') { reply('Search by food name or neighborhood, or browse all available donations.', xbtn('Browse donations','guide-browse')); return; }
    if (a === 'guide-browse') { setChat(false); go('explore'); return; }
    if (a === 'guide-pickup') {
      reply('Check the pickup deadline, address, storage and allergens. A donor accepts one request. Coordinate the handover using the listing contact details, then the donor marks it collected.'); return;
    }
    if (a === 'guide-track') {
      if (!getUser()) { reply('Sign in to see your requests and activity.',xbtn('Sign in','guide-login')); return; }
      setChat(false); openDashboard(getUser().role === roles[0] ? 'Requests' : getUser().role === roles[1] ? 'My requests' : 'Overview'); return;
    }
    if (a === 'guide-login') { setChat(false); go('login'); return; }
    if (a === 'guide-post') {
      guideStep = 0;
      reply('Let’s prepare a donation. Start with the food name and category, then add quantity, safety and pickup details. You will review and publish it yourself.',
        xbtn('Start donation form','guide-start') + xbtn('Next tip','guide-next')); return;
    }
    if (a === 'guide-form') {
      guideStep = 0; setChat(true);
      reply('Start with the food name and category.',xbtn('Go to food name','guide-focus','name') + xbtn('Next tip','guide-next')); return;
    }
    if (a === 'guide-focus') {
      setChat(false); document.querySelector('#post-form [name="' + id + '"]')?.focus(); return;
    }
    if (a === 'guide-start') { setChat(false); startPost(); return; }
    if (a === 'guide-next') {
      const tips = ['Enter the food name and select its category.','Add servings, weight and preparation time.','Enter storage needs, allergens and dietary labels.','Add the pickup address, deadline and contact information.','Review the preview, then choose Publish Donation when ready.'];
      const i = Math.min(guideStep++,tips.length-1), fields = ['name','servings','storage','address','deadline'];
      reply(tips[i],(location.hash === '#post' ? xbtn('Go to field','guide-focus',fields[i]) : xbtn('Open donation form','guide-start')) + xbtn('Next tip','guide-next')); return;
    }
    if (a === 'mode') {
      mode = id; try { localStorage.setItem('nourish-rescue-mode',mode); } catch {}
      renderMode(); return;
    }
  });
  document.addEventListener('input', e => {
    if (e.target.classList.contains('compare-input')) e.target.closest('.compare-frame').style.setProperty('--split',e.target.value + '%');
  });
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || !matchMedia('(pointer:fine) and (hover:hover)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const card = e.target.closest('.food-card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--spot-x',(e.clientX-r.left) + 'px'); card.style.setProperty('--spot-y',(e.clientY-r.top) + 'px');
  }, { passive:true });
  function renderMode() {
    const root = document.querySelector('#rescue-mode');
    if (!root) return;
    const role = getUser()?.role;
    if (role === roles[0]) mode = 'donor';
    if (role === roles[1]) mode = 'ngo';
    root.querySelectorAll('[data-x-action="mode"]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.id === mode)));
    const body = root.querySelector('.mode-content');
    if (role === roles[2]) { body.innerHTML = '<p>Administrator tools are available in your dashboard.</p><button class="btn primary" data-x-action="guide-track">Open Dashboard</button>'; return; }
    if (mode === 'donor') body.innerHTML = '<h3>Share surplus food</h3><p>Post food details, review requests and mark completed pickups.</p>' + xbtn('Post a Donation','guide-start');
    else {
      const list = getState().listings.filter(openListing).filter(l => !getUser()?.location || l.location.toLowerCase() === getUser().location.toLowerCase()).slice(0,3);
      body.innerHTML = '<h3>Find food for your community</h3><p>Request a donation and follow its pickup status in your dashboard.</p><a class="btn primary" href="#explore">Explore Donations</a>' +
        (list.length ? '<div class="mode-list">' + list.map(l => xbtn(l.name + ' · ' + l.location,'preview',l.id)).join('') + '</div>' : '<p>No available donations in your saved area right now. Explore all donations for other locations.</p>');
    }
  }
  function updateMeters(root = document) {
    root.querySelectorAll('[data-deadline]').forEach(el => {
      const p = priority(el.dataset.deadline);
      el.className = 'priority-meter ' + p.level;
      el.innerHTML = '<div class="priority-label"><strong>' + p.label + '</strong><span>' + p.text + '</span></div><div class="priority-track"><i style="width:' + p.percent + '%"></i></div>';
    });
  }
  function refresh() {
    document.body.classList.add('logo-intro');
    renderMode(); updateMeters();
  }
  document.body.classList.add('logo-intro');
  setTimeout(() => document.body.classList.remove('logo-intro'),1500);
  let journeyObserver;
  function refreshJourney() {
    journeyObserver?.disconnect();
    const stages = [...document.querySelectorAll('.journey-stage')];
    if (!stages.length) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      stages.forEach(s => s.classList.add('revealed')); return;
    }
    journeyObserver = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('revealed'); journeyObserver.unobserve(e.target); }
    }), { threshold:.25 });
    stages.forEach(s => journeyObserver.observe(s)); updateJourney();
  }
  function updateJourney() {
    const stages = [...document.querySelectorAll('.journey-stage')];
    if (!stages.length) return;
    const section = stages[0].closest('.journey-section'), r = section.getBoundingClientRect();
    const progress = Math.max(0,Math.min(1,(innerHeight * .8 - r.top) / Math.max(r.height,1)));
    section.style.setProperty('--journey-progress',progress);
    const mobile = matchMedia('(max-width: 700px)').matches;
    let active = 0;
    if (mobile) {
      stages.forEach((s,i) => { if (s.getBoundingClientRect().top < innerHeight * .55) active = i; });
    } else active = Math.min(4,Math.floor(progress * 5));
    stages.forEach((s,i) => s.classList.toggle('active',i === active));
  }
  window.addEventListener('scroll',updateJourney,{passive:true});
  window.addEventListener('resize',updateJourney,{passive:true});
  setInterval(() => { updateMeters(); api.syncExpiry?.(); },15000);
  const originalRefresh = refresh;
  function refreshAll() { originalRefresh(); refreshJourney(); }
  return { refresh:refreshAll };
}
