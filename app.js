import { seed, roles, categories, demoAccounts, expire, requestFood, acceptRequest, collect, transition, notify } from './data.js';
import { connectNgo, respondConnection } from './connections.js';
import { brandMark, categoryCards, updateCategory, meter, journeySection, comparisonSection, modeSection } from './showcase.js';
import { initInteractions, notesPanel } from './interaction.js';
import { installEffects } from './effects.js';

const app = document.querySelector('#app');
const KEY = 'nourishrelay-demo-v1';
let state;
try { state = JSON.parse(localStorage.getItem(KEY)); } catch {}
if (!state || state.version !== 1) state = seed();
// Resolve built-in images saved by older versions under the deployed site directory.
for (const listing of state.listings) {
  if (listing.image?.startsWith('/public/images/')) listing.image = '.' + listing.image;
}
expire(state);
let stopEffects = () => {}, menuOpen = false, draft = null, dashboardTab = 'Overview';
let filters = { search: '', category: '', dietary: '', location: '', quantity: '', status: 'Open', sort: 'deadline', view: 'cards' };
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const user = () => state.users.find(u => u.id === state.session);
const iconPaths = {
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  heart: '<path d="M20.8 8.6c0 4.2-5.6 8.4-8.8 11-3.2-2.6-8.8-6.8-8.8-11A4.6 4.6 0 0 1 12 6.5a4.6 4.6 0 0 1 8.8 2.1Z"/>',
  pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2m1-15a3 3 0 0 1 0 6m2 3a6 6 0 0 1 3 5v1"/>',
  box: '<path d="m3 7 9-4 9 4v10l-9 4-9-4Zm0 0 9 4 9-4m-9 4v10M7 5l9 4"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Zm-9 12a3 3 0 0 0 6 0"/>',
  leaf: '<path d="M20 3C7 3 3 8 5 15s12 6 15-12ZM3 21c3-6 8-11 13-14"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  chart: '<path d="M4 20h17M7 16v-5m5 5V5m5 11V8"/>',
  plate: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>'
};
const icon = (name, size = 20) => '<svg class="icon" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (iconPaths[name] || '') + '</svg>';
const brand = () => '<a class="brand" href="#home">' + brandMark() + '<span>Nourish<span class="brand-accent">Relay</span></span></a>';
const link = (label, route, cls = '') => '<a class="' + cls + '" href="#' + route + '">' + label + '</a>';
const btn = (label, action, cls = 'primary', extra = '') => '<button class="btn ' + cls + '" data-action="' + action + '" ' + extra + '>' + label + '</button>';
const date = value => new Date(value).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const tag = status => '<span class="status status-' + esc(status.toLowerCase()) + '"><i></i>' + esc(status) + '</span>';
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { throw Error('Browser storage is full. Try a smaller photo.'); }
}
let toastTimer;
function toast(message, error = false) {
  const el = document.querySelector('#toast');
  el.textContent = message; el.className = error ? 'show error' : 'show';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.className = '', 3500);
}
function nav() {
  const u = user(), unread = state.notifications.filter(n => n.user === u?.id && !n.read).length;
  return '<header class="site-header"><div class="nav-inner">' + brand() +
    '<nav class="main-nav ' + (menuOpen ? 'open' : '') + '" aria-label="Main navigation">' +
    [['Home','home'],['How It Works','how'],['Explore Donations','explore'],['Nearby NGOs','ngos']].map(([l,r]) => link(l,r, route() === r ? 'active' : '')).join('') +
    '<div class="mobile-auth">' + (u ? link('Dashboard','dashboard','btn primary') : link('Login','login','btn secondary') + link('Get Started','register','btn primary')) + '</div></nav>' +
    '<div class="nav-actions">' + (u ? link(icon('bell') + (unread ? '<b class="unread">' + unread + '</b>' : ''),'notifications','bell-link') + link('Dashboard','dashboard','btn primary') : link('Login','login','login-link') + link('Get Started ' + icon('arrow',17),'register','btn primary')) + '</div>' +
    btn(icon('menu',24),'menu','menu-toggle','aria-label="Toggle navigation" aria-expanded="' + menuOpen + '"') + '</div></header>';
}
function footer() {
  return '<footer class="footer pattern"><div class="wrap footer-grid"><div>' + brand() + '<p>Rescue food. Deliver hope.</p></div>' +
    '<div><h3>Explore</h3>' + link('How It Works','how') + link('Explore Donations','explore') + link('Our Impact','impact') + '</div>' +
    '<div><h3>About NourishRelay</h3><p>Connecting surplus food with the communities that can use it.</p></div></div></footer>';
}
function heading(kicker, title, subtitle = '') {
  return '<div class="section-heading"><span class="eyebrow">' + kicker + '</span><h2>' + title + '</h2>' + (subtitle ? '<p>' + subtitle + '</p>' : '') + '</div>';
}
const steps = [
  ['List Food','Donors post available surplus food.','box'],
  ['Match','Nearby organizations discover donations.','users'],
  ['Collect','Arrange pickup before the deadline.','clock'],
  ['Make an Impact','Every rescued meal makes a difference.','heart']
];
function howSection() {
  return '<section class="pattern how-section"><div class="wrap">' + heading('HOW IT WORKS','From surplus to shared meals','A simple process that brings food and community together.') +
    '<div class="steps">' + steps.map(([t,d,i],n) => '<article class="step"><div class="step-icon">' + icon(i,32) + '</div><span class="step-number">0' + (n+1) + '</span><h3>' + t + '</h3><p>' + d + '</p></article>').join('') + '</div></div></section>';
}
function foodCard(l) {
  return '<article class="food-card" data-listing="' + esc(l.id) + '"><div class="food-image"><img src="' + esc(l.image) + '" alt="' + esc(l.name) + '" loading="lazy">' + tag(l.status) + '</div><div class="food-body">' +
    '<span class="food-category">' + esc(l.category) + '</span><h3>' + esc(l.name) + '</h3><p class="donor-name">' + esc(l.org) + '</p>' +
    '<div class="food-meta"><span>' + icon('users',16) + ' ' + esc(l.servings) + ' meals</span><span>' + icon('pin',16) + ' ' + esc(l.location) + '</span><span>' + icon('clock',16) + ' ' + date(l.deadline) + '</span><span>' + icon('leaf',16) + ' ' + esc(l.dietary) + '</span></div>' +
    meter(l.deadline) + (l.id === 'preview' ? '' : '<button type="button" class="btn secondary card-link" data-x-action="preview" data-id="' + esc(l.id) + '">Quick Preview ' + icon('arrow',16) + '</button>') + '</div></article>';
}
function home() {
  const letters = [...'NOURISH RELAY'].map(c => c === ' ' ? '<span class="hero-space" aria-hidden="true"> </span>' : '<span class="hero-letter" aria-hidden="true">' + c + '</span>').join('');
  return '<section class="hero"><div class="hero-content"><h1 aria-label="NOURISH RELAY">' + letters + '</h1><p class="hero-tagline">Rescue food. Deliver hope.</p></div></section>' +
    '<section class="pattern intro"><div class="wrap"><span class="eyebrow"><i></i> FOOD RESCUE NETWORK <i></i></span><h2>Every Meal Deserves a Second Chance</h2>' +
    '<p>NourishRelay connects food donors with community organizations to rescue surplus meals and deliver them where they’re needed most.</p>' +
    '<div class="cta-row">' + link(icon('plus',19) + ' Donate Food','post','btn primary') + link('Find Food Donations ' + icon('arrow',18),'explore','btn secondary') + link('Nearby NGOs ' + icon('pin',18),'ngos','btn secondary') + '</div></div></section>' +
    modeSection() + howSection() + journeySection() + comparisonSection() + '<section class="pattern featured"><div class="wrap">' + heading('AVAILABLE NEAR YOU','Featured donations','Fresh opportunities to make a difference in your community.') +
    '<div class="food-grid">' + state.listings.filter(l => ['Available','Requested'].includes(l.status)).slice(0,4).map(foodCard).join('') + '</div>' +
    '<div class="center-actions">' + link('View All Donations ' + icon('arrow',17),'explore','btn primary') + '</div></div></section>' +
    '<section class="pattern community"><div class="wrap community-layout"><div>' + heading('OUR COMMUNITY','Better together','Food businesses and community organizations work side by side to keep good food on the table.') +
    link('Join the Network ' + icon('arrow',18),'register','btn primary') + '</div><div class="community-photos"><img src="./public/images/community-meals.jpg" alt="Packed meals ready for distribution" loading="lazy"><img src="./public/images/community-market.jpg" alt="Prepared food displayed at a market" loading="lazy"></div></div></section>';
}
function impactPage() {
  const collected = state.listings.filter(l => l.status === 'Collected');
  const stats = [[12480 + collected.reduce((s,l) => s + Number(l.servings),0),'Meals Rescued'],[6240 + collected.reduce((s,l) => s + Number(l.weight),0),'Food Saved (kg)'],[38 + Math.max(0,state.users.length - 8),'Partner Organizations'],[286 + collected.length,'Successful Pickups']];
  return '<section class="impact-section"><div class="wrap">' + heading('OUR IMPACT','Small actions, lasting impact','Illustrative platform statistics · demo data') +
    '<div class="stats">' + stats.map(([v,l]) => '<article class="stat"><strong>' + v.toLocaleString() + '</strong><span>' + l + '</span></article>').join('') + '</div></div></section>';
}
let ngoFilters = { search:'', location:'' };
function ngoDirectory() {
  const locations = [...new Set(state.users.filter(u => u.role === roles[1]).map(u => u.location))];
  return '<section class="pattern page-head"><div class="wrap">' + heading('COMMUNITY DIRECTORY','Find nearby NGOs','Search shelters and community groups by name or neighborhood.') + '</div></section>' +
    '<div class="wrap page-space"><div class="filter-panel ngo-filters" data-clear>' +
    '<label>Organization name<input id="ngo-search" placeholder="Search NGOs" value="' + esc(ngoFilters.search) + '"></label>' +
    '<label>Neighborhood<input id="ngo-location" list="ngo-locations" placeholder="All neighborhoods" value="' + esc(ngoFilters.location) + '"></label>' +
    (user()?.location ? btn('Use my area','ngo-area','secondary small') : '') + '<datalist id="ngo-locations">' + locations.map(l => '<option value="' + esc(l) + '"></option>').join('') + '</datalist></div>' +
    '<p id="ngo-count" class="ngo-count" aria-live="polite"></p><div id="ngo-results" class="ngo-grid"></div></div>';
}
function updateNgoResults() {
  const target = document.querySelector('#ngo-results');
  if (!target) return;
  const q = ngoFilters.search.trim().toLowerCase(), area = ngoFilters.location.trim().toLowerCase();
  const myArea = user()?.location?.trim().toLowerCase();
  const ngos = state.users.filter(u => u.role === roles[1] && (!q || u.org.toLowerCase().includes(q)) && (!area || u.location.toLowerCase().includes(area))).sort((a,b) => Number(b.location.toLowerCase() === myArea) - Number(a.location.toLowerCase() === myArea));
  document.querySelector('#ngo-count').textContent = ngos.length + ' organization' + (ngos.length === 1 ? '' : 's') + ' found';
  target.innerHTML = ngos.length ? ngos.map(n => {
    const connection = (state.connections || []).find(c => c.donor === user()?.id && c.ngo === n.id && ['Pending','Connected'].includes(c.status));
    return '<article class="panel ngo-card"><div class="step-icon">' + icon('users',28) + '</div><h2>' + esc(n.org) + '</h2>' +
      '<p>' + icon('pin',17) + ' ' + esc(n.location) + '</p>' + (n.verified ? tag('Verified') : tag('Pending')) +
      (connection ? '<p>' + tag(connection.status) + '</p>' : user()?.role === roles[1] || user()?.role === roles[2] ? '' :
        btn('Connect with NGO ' + icon('arrow',17),'connect-ngo','primary','data-id="' + esc(n.id) + '"')) + '</article>';
  }).join('') : '<div class="empty"><h3>No NGOs found</h3><p>Try another name or neighborhood.</p></div>';
}
function connectionPanel(u) {
  const items = (state.connections || []).filter(c => c.donor === u.id || c.ngo === u.id);
  return '<div class="panel"><h2>Connections</h2><p>Track your connection requests and responses.</p>' +
    (items.length ? items.map(c => {
      const other = state.users.find(x => x.id === (c.donor === u.id ? c.ngo : c.donor));
      return '<div class="activity-row"><div><strong>' + esc(other?.org || 'Organization') + '</strong><p>' + date(c.at) + '</p></div><div class="inline-actions">' + tag(c.status) +
        (c.ngo === u.id && c.status === 'Pending' ? btn('Accept','accept-connection','primary small','data-id="' + esc(c.id) + '"') + btn('Decline','decline-connection','secondary small','data-id="' + esc(c.id) + '"') : '') +
        '</div></div>';
    }).join('') : '<p class="empty">No connection requests yet.</p>') +
    (u.role === roles[0] ? link('Find nearby NGOs','ngos','btn secondary') : '') + '</div>';
}
function explore() {
  const locations = [...new Set(state.listings.map(l => l.location))].sort();
  const options = (items, selected, first) => '<option value="">' + first + '</option>' + items.map(v => '<option ' + (v === selected ? 'selected' : '') + '>' + esc(v) + '</option>').join('');
  return '<section class="pattern page-head"><div class="wrap">' + heading('FOOD DISCOVERY','Explore donations','Find surplus food available for pickup in your community.') + '<div class="cta-row">' + link('Find nearby NGOs ' + icon('pin',17),'ngos','btn secondary') + '</div></div></section>' +
    '<div class="wrap page-space"><div class="filter-panel" data-clear><label class="search-field">Search<input id="filter-search" placeholder="Search food or donor" value="' + esc(filters.search) + '"></label>' +
    '<label>Category<select data-filter="category">' + options(categories,filters.category,'All categories') + '</select></label>' +
    '<label>Dietary<select data-filter="dietary">' + options(['Vegan','Vegetarian','Halal','Gluten-free','None'],filters.dietary,'All dietary labels') + '</select></label>' +
    '<label>Location<select data-filter="location">' + options(locations,filters.location,'All locations') + '</select></label>' +
    '<label>Quantity<select data-filter="quantity">' + options(['10','25','50'],filters.quantity,'Any quantity') + '</select></label>' +
    '<label>Status<select data-filter="status">' + ['Open','Available','Requested','Reserved','Collected','Expired','Cancelled','All'].map(s => '<option ' + (s === filters.status ? 'selected' : '') + '>' + s + '</option>').join('') + '</select></label></div>' +
    '<div class="results-bar"><span id="result-count"></span><div class="inline-actions"><label>Sort <select data-filter="sort"><option value="deadline">Pickup deadline</option><option value="quantity" ' + (filters.sort === 'quantity' ? 'selected' : '') + '>Most meals</option></select></label>' +
    btn(filters.view === 'cards' ? 'List view' : 'Card view','view','secondary small') + btn('Clear filters','clear-filters','text-btn small') + '</div></div><div id="results"></div></div>';
}
function updateResults() {
  const target = document.querySelector('#results');
  if (!target) return;
  let items = state.listings.filter(l => {
    const q = filters.search.trim().toLowerCase();
    return (!q || (l.name + ' ' + l.org + ' ' + l.category).toLowerCase().includes(q)) &&
      (!filters.category || l.category === filters.category) && (!filters.dietary || l.dietary.includes(filters.dietary)) &&
      (!filters.location || l.location === filters.location) && (!filters.quantity || l.servings >= Number(filters.quantity)) &&
      (filters.status === 'All' || (filters.status === 'Open' ? ['Available','Requested'].includes(l.status) : l.status === filters.status));
  });
  items.sort((a,b) => filters.sort === 'quantity' ? b.servings - a.servings : new Date(a.deadline) - new Date(b.deadline));
  document.querySelector('#result-count').textContent = items.length + ' donation' + (items.length === 1 ? '' : 's');
  target.className = filters.view === 'cards' ? 'food-grid' : 'food-list';
  target.innerHTML = items.length ? items.map(foodCard).join('') : '<div class="empty"><h3>No donations found</h3><p>Try changing your filters to see more results.</p>' + btn('Clear filters','clear-filters','secondary') + '</div>';
}
function detail(id) {
  const l = state.listings.find(x => x.id === id);
  if (!l) return missing();
  const canRequest = ['Available','Requested'].includes(l.status);
  return '<section class="pattern page-head compact"><div class="wrap">' + link('← Back to donations','explore','back-link') + '</div></section>' +
    '<div class="wrap detail-layout"><div class="detail-photo"><img src="' + esc(l.image) + '" alt="' + esc(l.name) + '"></div><div class="panel detail-info">' +
    tag(l.status) + '<h1>' + esc(l.name) + '</h1><p>Donated by ' + esc(l.org) + '</p><p>' + esc(l.description) + '</p>' +
    '<dl class="facts">' + [['Servings',l.servings],['Estimated weight',l.weight + ' kg'],['Category',l.category],['Dietary labels',l.dietary],['Allergens',l.allergens],['Prepared',date(l.prepared)],['Pickup deadline',date(l.deadline)],['Pickup address',l.address],['Storage',l.storage],['Contact',l.contact]].map(([k,v]) => '<div><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd></div>').join('') + '</dl>' +
    (canRequest ? btn('Request Donation ' + icon('arrow',17),'request','primary','data-id="' + esc(l.id) + '"') : '') +
    (user() ? btn('Report listing','report','text-btn','data-id="' + esc(l.id) + '"') : '') + '</div></div>' +
    '<div class="wrap timeline"><h2>Donation timeline</h2>' + l.history.map(h => '<p>' + tag(h.status) + ' <span>' + date(h.at) + '</span></p>').join('') + '</div>';
}
function auth(register) {
  return '<section class="pattern auth-section"><div class="auth-card panel"><span class="eyebrow">NOURISHRELAY ACCOUNT</span><h1>' + (register ? 'Join the network' : 'Welcome back') + '</h1>' +
    '<p>' + (register ? 'Create an organization account to get started.' : 'Sign in to manage your food rescue activity.') + '</p>' +
    '<form id="auth-form" data-mode="' + (register ? 'register' : 'login') + '">' +
    (register ? field('Full name','name','text','',true) + field('Organization name','org','text','',true) +
      '<label>Organization role<select name="role" required>' + roles.slice(0,2).map(r => '<option>' + r + '</option>').join('') + '</select></label>' + field('Location','location','text','',true) : '') +
    field('Email','email','email','',true) + '<label>Password<div class="password-field"><input name="password" type="password" minlength="8" required autocomplete="' + (register ? 'new-password' : 'current-password') + '"><button type="button" data-action="password">Show</button></div></label>' +
    '<button class="btn primary" type="submit">' + (register ? 'Create Account' : 'Login') + ' ' + icon('arrow',17) + '</button></form>' +
    '<p>' + (register ? 'Already registered? ' + link('Login','login') : 'New to NourishRelay? ' + link('Create an account','register')) + '</p>' +
    (!register ? '<div class="demo-box"><h3>Explore demo accounts</h3><p>Choose a role to sign in instantly.</p><div class="demo-buttons">' + demoAccounts.map(a => btn(a.role,'demo','secondary small','data-id="' + a.id + '"')).join('') + '</div></div>' : '') +
    '</div></section>';
}
function field(label,name,type='text',value='',required=false,extra='') {
  return '<label>' + label + '<input name="' + name + '" type="' + type + '" value="' + esc(value) + '" ' + (required ? 'required' : '') + ' ' + extra + '></label>';
}
function localDate(value) {
  if (!value) return '';
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0,16);
}
function post() {
  const u = user();
  if (!u || u.role !== roles[0]) return gate('Food donor account required','Sign in as a food donor to post a donation.');
  const l = draft || {};
  return '<section class="pattern page-head"><div class="wrap">' + heading('DONOR WORKSPACE',l.id ? 'Edit donation' : 'Post a donation','Share the details so a community partner can arrange pickup.') + '</div></section>' +
    '<div class="form-wrap panel"><form id="post-form"><div class="form-grid">' +
    field('Food name','name','text',l.name,true) + categoryCards(l.category,l.categoryDetail) +
    '<label class="full">Description<textarea name="description" required rows="3">' + esc(l.description) + '</textarea></label>' +
    field('Number of servings','servings','number',l.servings,true,'min="1" max="100000"') + field('Estimated weight (kg)','weight','number',l.weight,true,'min="0.1" step="0.1"') +
    field('Food preparation time','prepared','datetime-local',localDate(l.prepared),true) + field('Pickup deadline','deadline','datetime-local',localDate(l.deadline),true) +
    field('Pickup address','address','text',l.address,true) + field('Location / neighborhood','location','text',l.location || u.location,true) +
    field('Storage requirements','storage','text',l.storage,true) + field('Allergen information','allergens','text',l.allergens || 'None listed',true) +
    '<label>Dietary labels<select name="dietary">' + ['None','Vegan','Vegetarian','Halal','Gluten-free'].map(x => '<option ' + (l.dietary === x ? 'selected' : '') + '>' + x + '</option>').join('') + '</select></label>' +
    field('Contact information','contact','text',l.contact || u.email,true) +
    '<label class="full">Food photo (optional, up to 5 MB)<input type="file" name="photo" accept="image/*"></label></div>' +
    '<button type="button" class="btn secondary small" data-x-action="guide-form">Guide me through this form</button>' +
    '<p class="notice">Only donate food suitable for redistribution. Follow applicable food safety, storage and handling requirements.</p>' +
    '<button type="submit" class="btn primary">Preview Donation ' + icon('arrow',17) + '</button> ' + link('Cancel','dashboard','btn secondary') + '</form></div>';
}
function preview() {
  if (!draft) return missing();
  return '<div class="wrap page-space"><h1>Preview your donation</h1><p>Review the details before publishing.</p><div class="preview-card">' + foodCard({ ...draft, id:'preview', status:'Available', org:user()?.org }) +
    '<div class="panel"><h3>Pickup details</h3><p>' + esc(draft.description) + '</p><p>' + esc(draft.address) + '</p><p>Storage: ' + esc(draft.storage) + '</p><p>Allergens: ' + esc(draft.allergens) + '</p></div></div>' +
    btn('Publish Donation','publish','primary') + ' ' + link('Back to Edit','post','btn secondary') + '</div>';
}
function gate(title,desc) {
  return '<section class="pattern auth-section"><div class="panel auth-card"><h1>' + title + '</h1><p>' + desc + '</p>' + link('Login','login','btn primary') + ' ' + link('Get Started','register','btn secondary') + '</div></section>';
}
function missing() {
  return '<div class="wrap page-space empty"><h1>Page not found</h1>' + link('Return home','home','btn primary') + '</div>';
}
function dashboard() {
  const u = user();
  if (!u) return gate('Your dashboard','Sign in to see your organization’s activity.');
  const tabs = u.role === roles[0] ? ['Overview','My listings','Requests','History','Notifications'] :
    u.role === roles[1] ? ['Overview','My requests','History','Notifications'] : ['Overview','Organizations','Listings','Reports','History','Notifications'];
  if (u.role !== roles[2]) tabs.push('Connections','Thank-you notes');
  tabs.push('About');
  if (!tabs.includes(dashboardTab)) dashboardTab = 'Overview';
  const mine = state.listings.filter(l => l.owner === u.id);
  const requests = state.requests.filter(r => u.role === roles[0] ? mine.some(l => l.id === r.listing) : r.user === u.id);
  const relevant = u.role === roles[2] ? state.listings : u.role === roles[0] ? mine : state.listings.filter(l => requests.some(r => r.listing === l.id));
  const done = relevant.filter(l => l.status === 'Collected');
  const unread = state.notifications.filter(n => n.user === u.id && !n.read).length;
  let content = '';
  const listingRows = items => items.length ? items.map(l => '<div class="activity-row"><div><strong>' + esc(l.name) + '</strong><p>' + esc(l.org) + ' · ' + date(l.deadline) + '</p></div><div class="inline-actions">' + tag(l.status) + link('Details','detail/' + l.id,'btn secondary small') +
    (u.role === roles[0] && l.owner === u.id && ['Available','Requested'].includes(l.status) ? btn('Edit','edit','secondary small','data-id="' + l.id + '"') + btn('Cancel','cancel','text-btn small','data-id="' + l.id + '"') : '') +
    (u.role === roles[0] && l.status === 'Reserved' ? btn('Mark Collected','collect','primary small','data-id="' + l.id + '"') : '') +
    (u.role === roles[2] && ['Available','Requested','Reserved'].includes(l.status) ? btn('Cancel','cancel','text-btn small','data-id="' + l.id + '"') : '') + '</div></div>').join('') : '<p class="empty">No donations to show yet.</p>';
  const requestRows = items => items.length ? items.map(r => {
    const l = state.listings.find(x => x.id === r.listing);
    return '<div class="activity-row"><div><strong>' + esc(l?.name) + '</strong><p>' + esc(r.org) + ' · ' + date(r.at) + '</p></div><div class="inline-actions">' + tag(r.status) +
      (u.role === roles[0] && r.status === 'Pending' ? btn('Accept Request','accept','primary small','data-id="' + r.id + '"') : '') +
      link('Details','detail/' + r.listing,'btn secondary small') + '</div></div>';
  }).join('') : '<p class="empty">No requests yet.</p>';
  if (dashboardTab === 'Overview') {
    content = '<div class="dashboard-stats">' + [
      [relevant.length,'Donations'],[requests.filter(r => r.status === 'Pending').length,'Pending requests'],
      [done.length,'Collected'],[done.reduce((s,l) => s + Number(l.servings),0),'Meals rescued']
    ].map(([n,t]) => '<div class="panel"><strong>' + n + '</strong><span>' + t + '</span></div>').join('') + '</div>' +
      '<div class="panel"><h2>Recent activity</h2>' + listingRows(relevant.slice(0,5)) + '</div>' +
      '<div class="about-shortcut panel"><div><h3>New to NourishRelay?</h3><p>Learn what the platform does and how food rescue works.</p></div>' + btn('About NourishRelay ' + icon('arrow',17),'tab','secondary','data-tab="About"') + '</div>';
  } else if (dashboardTab === 'Thank-you notes') {
    content = notesPanel(state,u);
  } else if (dashboardTab === 'Connections') {
    content = connectionPanel(u);
  } else if (dashboardTab === 'About') {
    content = aboutDashboard();
  } else if (dashboardTab === 'My listings' || dashboardTab === 'Listings' || dashboardTab === 'History') {
    const rows = dashboardTab === 'History' ? (u.role === roles[2] ? relevant : done) : relevant;
    content = '<div class="panel"><h2>' + dashboardTab + '</h2><label>Search history or listings<input id="row-search" placeholder="Search by food or organization"></label><div id="activity-list">' + listingRows(rows) + '</div></div>';
  } else if (dashboardTab === 'Requests' || dashboardTab === 'My requests') {
    content = '<div class="panel"><h2>' + dashboardTab + '</h2>' + requestRows(requests) + '</div>';
  } else if (dashboardTab === 'Notifications') {
    content = notificationPanel();
  } else if (dashboardTab === 'Organizations') {
    content = '<div class="panel"><h2>Registered organizations</h2>' + state.users.map(a => '<div class="activity-row"><div><strong>' + esc(a.org) + '</strong><p>' + esc(a.role) + ' · ' + esc(a.location) + '</p></div><div class="inline-actions">' + tag(a.verified ? 'Verified' : 'Pending') +
      (!a.verified ? btn('Verify','verify','primary small','data-id="' + a.id + '"') : '') + '</div></div>').join('') + '</div>';
  } else if (dashboardTab === 'Reports') {
    content = '<div class="panel"><h2>Reported listings</h2>' + (state.reports.length ? state.reports.map(r => '<div class="activity-row"><div><strong>' + esc(state.listings.find(l => l.id === r.listing)?.name) + '</strong><p>' + esc(r.reason) + '</p></div>' + btn('Resolve','resolve','secondary small','data-id="' + r.id + '"') + '</div>').join('') : '<p class="empty">No reports to review.</p>') + '</div>';
  }
  return '<div class="wrap dashboard"><aside class="sidebar"><span class="eyebrow">WORKSPACE</span><strong>' + esc(u.org) + '</strong><span>' + esc(u.role) + '</span>' +
    '<nav aria-label="Dashboard navigation">' + tabs.map(t => btn(esc(t) + (t === 'Notifications' && unread ? ' (' + unread + ')' : ''),'tab',dashboardTab === t ? 'tab selected' : 'tab','data-tab="' + esc(t) + '"')).join('') + '</nav>' +
    btn('Sign out','logout','secondary small') + '</aside><div class="dashboard-main"><div class="dashboard-heading"><div><span class="eyebrow">' + esc(u.role) + ' DASHBOARD</span><h1>Welcome, ' + esc(u.name.split(' ')[0]) + '</h1></div>' +
    (u.role === roles[0] ? link(icon('plus',18) + ' Post Donation','post','btn primary') : u.role === roles[1] ? link('Explore Donations ' + icon('arrow',18),'explore','btn primary') : '') + '</div>' + content + '</div></div>';
}
function aboutDashboard() {
  const rolesInfo = [
    ['Food donors','Restaurants, cafes, hotels and markets can list extra food. They can review requests, accept a pickup and mark food as collected.'],
    ['Shelters and community groups','These groups can search for nearby food, check the pickup details and request a donation. They can follow the status of their requests.'],
    ['Administrators','Administrators can review organizations, manage listings and look into reported donations.']
  ];
  const steps = [
    ['Post a donation','The donor enters the food name, number of servings, preparation time, storage needs, allergens, pickup address and deadline. They can add a photo and preview the listing before publishing.'],
    ['Find and request food','A shelter searches available donations and checks the location, quantity, dietary labels and pickup deadline. If the food meets its needs, the shelter sends a request.'],
    ['Confirm the pickup','The donor reviews the requests and accepts one organization. The donation becomes reserved, and the selected group receives an update. Both groups can use the contact and pickup details to arrange collection.'],
    ['Complete the handover','Once the food has been picked up, the donor marks it as collected. The status and history are updated so both groups can keep track of the donation.']
  ];
  return '<section class="about-dashboard panel"><div class="about-dashboard-photo"><img src="./public/images/meal-banner.png" alt="Prepared meals in containers on a wooden table"></div>' +
    '<div class="about-dashboard-body"><span class="eyebrow">ABOUT NOURISHRELAY</span><h2>What is NourishRelay?</h2>' +
    '<p>NourishRelay helps food businesses share surplus food with shelters and community groups. When a business has food that is still suitable to eat, it can offer it for pickup. Community groups can find that food and request it for the people they serve.</p>' +
    '<p>The goal is to make donations easier to coordinate, reduce food waste and help more meals reach people who need them.</p>' +
    '<h3>Who uses it?</h3><div class="about-roles">' + rolesInfo.map(([title,desc]) => '<div><strong>' + title + '</strong><p>' + desc + '</p></div>').join('') + '</div>' +
    '<h3>How a donation works</h3><ol class="about-steps">' +
    steps.map(([title,desc],i) => '<li><span>' + (i+1) + '</span><div><strong>' + title + '</strong><p>' + desc + '</p></div></li>').join('') +
    '</ol><h3>Where to check updates</h3><p>Use your dashboard to see listings, requests, collection history and notifications. Check the pickup deadline and storage instructions before arranging a collection.</p>' +
    '<p class="notice">Donors should follow applicable food safety rules and only offer food that is safe to redistribute.</p></div></section>';
}
function notificationPanel() {
  const items = state.notifications.filter(n => n.user === user()?.id);
  return '<div class="panel"><div class="results-bar"><h2>Notifications</h2>' + btn('Mark all as read','read','secondary small') + '</div>' +
    (items.length ? items.map(n => '<div class="activity-row"><div><strong>' + esc(n.message) + '</strong><p>' + date(n.at) + '</p></div>' + (!n.read ? tag('Unread') : '') + '</div>').join('') : '<p class="empty">You’re all caught up.</p>') + '</div>';
}
function notifications() {
  if (!user()) return gate('Notifications','Sign in to view your notifications.');
  return '<div class="wrap page-space">' + notificationPanel() + '</div>';
}

function route() { return (location.hash.slice(1) || 'home').split('/')[0]; }
let returnTo = '';
function go(path) { if (location.hash === '#' + path) render(); else location.hash = path; }
function render() {
  stopEffects(); menuOpen = false;
  expire(state);
  const r = route(), id = location.hash.split('/')[1];
  const pages = {
    home, how: home, impact: impactPage, explore, ngos: ngoDirectory, detail: () => detail(id), login: () => auth(false), register: () => auth(true),
    post, preview, dashboard, notifications
  };
  let body = (pages[r] || missing)();
  if (!['home','how'].includes(r)) {
    body = '<div class="pattern workspace-pattern">' + body.replaceAll('class="pattern ', 'class="').replaceAll('class="footer pattern"', 'class="footer"') + '</div>';
  }
  app.innerHTML = nav() + '<main id="main">' + body + '</main>' + footer();
  updateResults();
  updateNgoResults();
  stopEffects = installEffects();
  animateCounters();
  interactions.refresh();
  if (r === 'how') {
    requestAnimationFrame(() => document.querySelector('.how-section')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }));
  } else window.scrollTo(0,0);
  document.title = (r === 'home' ? 'NourishRelay' : r[0].toUpperCase() + r.slice(1) + ' · NourishRelay') + ' — Rescue food. Deliver hope.';
}
function animateCounters() {
  const nodes = [...document.querySelectorAll('[data-count]')];
  if (!nodes.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target, value = Number(el.dataset.count), start = performance.now();
    observer.unobserve(el);
    function tick(t) {
      if (!el.isConnected) return;
      const progress = Math.min(1, (t - start) / 850);
      el.textContent = Math.round(value * (1 - Math.pow(1-progress,3))).toLocaleString();
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }), { threshold: .3 });
  nodes.forEach(n => observer.observe(n));
}
function transact(fn) {
  const latest = localStorage.getItem(KEY);
  if (latest) { try { const parsed = JSON.parse(latest); if (parsed.version === 1) state = parsed; } catch {} }
  const before = structuredClone(state);
  try { expire(state); const result = fn(); save(); return result; }
  catch (error) { state = before; throw error; }
}
async function hashPassword(password, salt) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 210000, hash: 'SHA-256' }, key, 256);
  return [...new Uint8Array(bits)].map(n => n.toString(16).padStart(2,'0')).join('');
}
function signIn(id) {
  transact(() => { state.session = id; });
  const next = returnTo || 'dashboard'; returnTo = ''; dashboardTab = 'Overview';
  go(next); toast('Signed in successfully.');
}
async function photoData(file) {
  if (!file?.size) return '';
  if (file.size > 5 * 1024 * 1024 || !file.type.startsWith('image/')) throw Error('Choose an image smaller than 5 MB.');
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas'), scale = Math.min(1, 1000 / Math.max(bitmap.width,bitmap.height));
  canvas.width = bitmap.width * scale; canvas.height = bitmap.height * scale;
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height); bitmap.close();
  return canvas.toDataURL('image/jpeg',.75);
}
function openReport(id) {
  const dialog = document.createElement('dialog');
  dialog.innerHTML = '<form id="report-form"><h2>Report listing</h2><label>Reason<textarea name="reason" required minlength="5" rows="4"></textarea></label><div class="inline-actions"><button class="btn primary" type="submit">Submit report</button><button class="btn secondary" type="button" data-action="close-dialog">Cancel</button></div></form>';
  dialog.dataset.id = id; document.body.append(dialog); dialog.addEventListener('close', () => dialog.remove()); dialog.showModal();
}
document.addEventListener('click', e => {
  const loginLink = e.target.closest('a[href="#login"]');
  if (loginLink && route() === 'post') returnTo = 'post';
  const action = e.target.closest('[data-action]');
  if (!action) return;
  const a = action.dataset.action, id = action.dataset.id;
  try {
    if (a === 'menu') {
      menuOpen = !menuOpen;
      document.querySelector('.main-nav').classList.toggle('open',menuOpen);
      action.setAttribute('aria-expanded',String(menuOpen)); return;
    }
    if (a === 'password') {
      const input = action.parentElement.querySelector('input');
      input.type = input.type === 'password' ? 'text' : 'password';
      action.textContent = input.type === 'password' ? 'Show' : 'Hide'; return;
    }
    if (a === 'demo') { signIn(id); return; }
    if (a === 'logout') { transact(() => { state.session = null; }); draft = null; go('home'); toast('Signed out.'); return; }
    if (a === 'tab') { dashboardTab = action.dataset.tab; render(); return; }
    if (a === 'view') { filters.view = filters.view === 'cards' ? 'list' : 'cards'; render(); return; }
    if (a === 'clear-filters') { filters = { search:'', category:'', dietary:'', location:'', quantity:'', status:'Open', sort:'deadline', view:filters.view }; render(); return; }
    if (a === 'ngo-area') { ngoFilters.location = user()?.location || ''; const input = document.querySelector('#ngo-location'); if (input) input.value = ngoFilters.location; updateNgoResults(); return; }
    if (a === 'connect-ngo') {
      if (!user() || user().role !== roles[0]) { returnTo = 'ngos'; go('login'); toast('Sign in as a food donor to connect.'); return; }
      transact(() => connectNgo(state,id,user())); render(); toast('Connection request sent.'); return;
    }
    if (a === 'accept-connection' || a === 'decline-connection') {
      transact(() => respondConnection(state,id,user(),a === 'accept-connection'));
      render(); toast(a === 'accept-connection' ? 'Connection accepted.' : 'Request declined.'); return;
    }
    if (a === 'request') {
      if (!user() || user().role !== roles[1]) { returnTo = 'detail/' + id; go('login'); toast('Sign in as an NGO to request food.'); return; }
      transact(() => requestFood(state,id,user())); render(); toast('Donation request sent.'); return;
    }
    if (a === 'accept') { transact(() => acceptRequest(state,id,user())); render(); toast('Pickup reserved.'); return; }
    if (a === 'collect') { transact(() => collect(state,id,user())); render(); toast('Donation marked as collected.'); return; }
    if (a === 'edit') {
      const l = state.listings.find(l => l.id === id && l.owner === user()?.id && ['Available','Requested'].includes(l.status));
      if (!l || user()?.role !== roles[0]) throw Error('You cannot edit this listing.');
      draft = structuredClone(l); go('post'); return;
    }
    if (a === 'cancel') {
      if (!confirm('Cancel this donation? Pending requests will be closed.')) return;
      transact(() => {
        const l = state.listings.find(x => x.id === id), u = user();
        if (!l || !u || !(u.role === roles[2] || (u.role === roles[0] && l.owner === u.id)) || !['Available','Requested','Reserved'].includes(l.status)) throw Error('You cannot cancel this listing.');
        transition(l,'Cancelled');
        state.requests.filter(r => r.listing === id && ['Pending','Accepted'].includes(r.status)).forEach(r => { r.status = 'Cancelled'; notify(state,r.user,'Donation cancelled: ' + l.name); });
      }); render(); toast('Donation cancelled.'); return;
    }
    if (a === 'publish') {
      transact(() => {
        const u = user();
        if (!draft || u?.role !== roles[0] || new Date(draft.deadline) <= new Date()) throw Error('Check the pickup deadline and sign in as a donor.');
        if (draft.id) {
          const l = state.listings.find(x => x.id === draft.id && x.owner === u.id);
          if (!l || !['Available','Requested'].includes(l.status)) throw Error('This listing can no longer be edited.');
          Object.assign(l,draft);
        } else state.listings.unshift({ ...draft, id: crypto.randomUUID(), owner:u.id, org:u.org, status:'Available', history:[{ status:'Available', at:new Date().toISOString() }] });
      }); draft = null; dashboardTab = 'My listings'; go('dashboard'); toast('Donation published.'); return;
    }
    if (a === 'read') { transact(() => state.notifications.filter(n => n.user === user()?.id).forEach(n => n.read = true)); render(); toast('Notifications marked as read.'); return; }
    if (a === 'verify') {
      transact(() => { if (user()?.role !== roles[2]) throw Error('Administrator access required.'); const u = state.users.find(x => x.id === id); if (u) { u.verified = true; notify(state,id,'Your organization has been verified.'); } });
      render(); toast('Organization verified.'); return;
    }
    if (a === 'resolve') {
      transact(() => { if (user()?.role !== roles[2]) throw Error('Administrator access required.'); state.reports = state.reports.filter(r => r.id !== id); });
      render(); toast('Report resolved.'); return;
    }
    if (a === 'report') { openReport(id); return; }
    if (a === 'close-dialog') { action.closest('dialog').close(); return; }
  } catch (err) { toast(err.message,true); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'ngo-search') { ngoFilters.search = e.target.value; updateNgoResults(); }
  if (e.target.id === 'ngo-location') { ngoFilters.location = e.target.value; updateNgoResults(); }
  if (e.target.id === 'filter-search') { filters.search = e.target.value; updateResults(); }
  if (e.target.id === 'row-search') {
    const q = e.target.value.toLowerCase();
    document.querySelectorAll('#activity-list .activity-row').forEach(row => row.hidden = !row.textContent.toLowerCase().includes(q));
  }
});
document.addEventListener('change', e => {
  if (e.target.name === 'category' && e.target.type === 'radio') updateCategory(e.target);
  if (e.target.dataset.filter) { filters[e.target.dataset.filter] = e.target.value; updateResults(); }
});
document.addEventListener('submit', async e => {
  const form = e.target;
  if (!['auth-form','post-form','report-form'].includes(form.id)) return;
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const submit = form.querySelector('[type=submit]'); submit.disabled = true;
  try {
    if (form.id === 'auth-form') {
      const email = data.email.trim().toLowerCase();
      if (form.dataset.mode === 'register') {
        const salt = crypto.randomUUID(), hash = await hashPassword(data.password,salt);
        let id;
        transact(() => {
          if (state.users.some(u => u.email.toLowerCase() === email)) throw Error('An account with this email already exists.');
          if (!roles.slice(0,2).includes(data.role)) throw Error('Choose a valid role.');
          id = crypto.randomUUID(); state.users.push({ id, name:data.name.trim(), org:data.org.trim(), email, role:data.role, location:data.location.trim(), salt, hash, verified:false });
        });
        signIn(id);
      } else {
        const u = state.users.find(x => x.email.toLowerCase() === email);
        const isDemo = demoAccounts.some(a => a.id === u?.id);
        const valid = u && (isDemo ? data.password === 'Nourish123!' : u.salt && await hashPassword(data.password,u.salt) === u.hash);
        if (!valid) throw Error('Email or password is incorrect.');
        signIn(u.id);
      }
    } else if (form.id === 'post-form') {
      if (user()?.role !== roles[0]) throw Error('Sign in as a food donor.');
      if (new Date(data.deadline) <= new Date() || new Date(data.prepared) > new Date(data.deadline)) throw Error('Pickup must be in the future and after preparation.');
      const image = await photoData(data.photo);
      delete data.photo;
      draft = { ...draft, ...data, image: image || draft?.image || './public/images/rice.jpg',
        prepared:new Date(data.prepared).toISOString(), deadline:new Date(data.deadline).toISOString(),
        servings:Number(data.servings), weight:Number(data.weight) };
      go('preview');
    } else {
      const dialog = form.closest('dialog');
      transact(() => { if (!user()) throw Error('Sign in to report a listing.'); state.reports.push({ id:crypto.randomUUID(), listing:dialog.dataset.id, reason:data.reason.trim(), user:user().id }); });
      dialog.close(); toast('Report submitted for review.');
    }
  } catch (err) { toast(err.message,true); }
  finally { submit.disabled = false; }
});
window.addEventListener('hashchange', render);
window.addEventListener('storage', e => { if (e.key === KEY && e.newValue) { try { state = JSON.parse(e.newValue); render(); } catch {} } });
try {
  const u = user();
  if (u) {
    for (const l of state.listings.filter(l => (l.owner === u.id || l.reservedBy === u.id) && ['Available','Requested','Reserved'].includes(l.status) && new Date(l.deadline) - Date.now() < 7200000 && new Date(l.deadline) > new Date())) {
      const message = 'Pickup deadline approaching: ' + l.name;
      if (!state.notifications.some(n => n.user === u.id && n.message === message)) notify(state,u.id,message);
    }
    save();
  }
} catch {}
const interactions = initInteractions({
  getState: () => state, getUser: user, transact, render, go, toast,
  requestListing(id) {
    if (!user() || user().role !== roles[1]) { returnTo = 'detail/' + id; go('login'); toast('Sign in as an NGO to request food.'); return; }
    try { transact(() => requestFood(state,id,user())); render(); toast('Donation request sent.'); } catch (e) { toast(e.message,true); }
  },
  openDashboard(tab) { dashboardTab = tab; go('dashboard'); },
  startPost() {
    if (!user()) { returnTo = 'post'; go('login'); toast('Sign in as a donor to post food.'); }
    else if (user().role !== roles[0]) toast('A food donor account is required to post.',true);
    else { draft = null; go('post'); }
  },
  syncExpiry() {
    if (state.listings.some(l => ['Available','Requested','Reserved'].includes(l.status) && new Date(l.deadline) <= new Date())) {
      try { transact(() => {}); render(); } catch {}
    }
  }
});
render();
