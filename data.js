export const roles = ['Food Donor', 'NGO / Shelter', 'Administrator'];
export const categories = ['Prepared meals', 'Prepared Meals', 'Rice', 'Bread', 'Vegetables', 'Fruit', 'Pasta', 'Sandwiches', 'Dairy', 'Salads', 'Packaged Food', 'Produce', 'Bakery', 'Other'];
export const demoAccounts = [
  { id: 'donor', name: 'Alex Morgan', org: 'GreenLeaf Kitchen', email: 'donor@nourishrelay.demo', role: roles[0], location: 'Downtown', verified: true },
  { id: 'ngo', name: 'Sam Rivera', org: 'Hope Community Shelter', email: 'ngo@nourishrelay.demo', role: roles[1], location: 'Downtown', verified: true },
  { id: 'admin', name: 'Jordan Lee', org: 'NourishRelay', email: 'admin@nourishrelay.demo', role: roles[2], location: 'Downtown', verified: true }
];
const future = hours => new Date(Date.now() + hours * 3600000).toISOString();
export function seed() {
  const rows = [
    ['Vegetable Rice Bowls', 'GreenLeaf Kitchen', 45, 'Downtown', 5, 'Prepared meals', 'Vegan', 'rice', 'Soy'],
    ['Fresh Sandwich Boxes', 'Urban Plate Cafe', 30, 'Midtown', 7, 'Sandwiches', 'Vegetarian', 'sandwich', 'Wheat, milk'],
    ['Pasta Meal Trays', 'Harvest Hotel', 60, 'Riverside', 9, 'Pasta', 'None', 'pasta', 'Wheat, milk'],
    ['Fresh Fruit Packs', 'Fresh Basket Market', 25, 'West End', 12, 'Produce', 'Vegan', 'fruit', 'None listed'],
    ['Garden Lunch Bowls', 'GreenLeaf Kitchen', 22, 'Downtown', 16, 'Prepared meals', 'Vegan', 'rice', 'Soy']
  ];
  return {
    version: 1, users: [...structuredClone(demoAccounts),
      ...['Urban Plate Cafe','Harvest Hotel','Fresh Basket Market'].map((org,i) => ({
        id: 'org-' + (i+1), name: 'Pickup team', org, email: 'pickup@' + org.toLowerCase().replace(/[^a-z]/g,'') + '.example',
        role: roles[0], location: ['Midtown','Riverside','West End'][i], verified: true
      })),
      ...['City Food Collective','CareLink Foundation'].map((org,i) => ({
        id: 'ngo-' + (i+1), name: 'Community team', org, email: 'team@' + org.toLowerCase().replace(/[^a-z]/g,'') + '.example',
        role: roles[1], location: ['Midtown','Riverside'][i], verified: true
      }))
    ], requests: [], notifications: [], reports: [],
    listings: rows.map((r, i) => ({
      id: 'food-' + i, name: r[0], org: r[1], owner: i === 0 || i === 4 ? 'donor' : 'org-' + i,
      servings: r[2], location: r[3], deadline: future(r[4]), category: r[5], dietary: r[6],
      image: './public/images/' + r[7] + '.jpg', allergens: r[8], status: 'Available',
      description: 'Freshly prepared surplus food, packed for a convenient community pickup.',
      weight: Math.round(r[2] * 0.4), prepared: future(-1), address: r[3] + ', community pickup entrance',
      storage: 'Keep chilled until collection', contact: 'pickup@' + r[1].toLowerCase().replace(/[^a-z]/g, '') + '.example',
      history: [{ status: 'Available', at: future(-1) }]
    }))
  };
}
export function transition(listing, status) {
  listing.status = status;
  listing.history.push({ status, at: new Date().toISOString() });
}
export function expire(state) {
  for (const l of state.listings) {
    if (['Available', 'Requested', 'Reserved'].includes(l.status) && new Date(l.deadline).getTime() <= Date.now()) {
      transition(l, 'Expired');
      state.requests.filter(r => r.listing === l.id && ['Pending', 'Accepted'].includes(r.status)).forEach(r => r.status = 'Expired');
    }
  }
}
export function requestFood(state, listingId, user) {
  const l = state.listings.find(x => x.id === listingId);
  if (user?.role !== roles[1] || !l || !['Available', 'Requested'].includes(l.status) || new Date(l.deadline) <= new Date()) throw Error('This donation is no longer available.');
  if (state.requests.some(r => r.listing === l.id && r.user === user.id && r.status === 'Pending')) throw Error('You already requested this donation.');
  const r = { id: crypto.randomUUID(), listing: l.id, user: user.id, org: user.org, status: 'Pending', at: new Date().toISOString() };
  state.requests.push(r);
  if (l.status !== 'Requested') transition(l, 'Requested');
  notify(state, l.owner, 'New request for ' + l.name);
  return r;
}
export function acceptRequest(state, requestId, user) {
  const r = state.requests.find(x => x.id === requestId);
  const l = state.listings.find(x => x.id === r?.listing);
  if (!r || !l || user?.role !== roles[0] || l.owner !== user.id || r.status !== 'Pending' || l.status !== 'Requested' || new Date(l.deadline) <= new Date()) throw Error('This request cannot be accepted.');
  state.requests.filter(x => x.listing === l.id && x.status === 'Pending').forEach(x => x.status = x.id === r.id ? 'Accepted' : 'Declined');
  l.reservedBy = r.user;
  transition(l, 'Reserved');
  notify(state, r.user, 'Pickup confirmed for ' + l.name);
}
export function collect(state, id, user) {
  const l = state.listings.find(x => x.id === id);
  if (!l || user?.role !== roles[0] || l.owner !== user.id || l.status !== 'Reserved' || new Date(l.deadline) <= new Date()) throw Error('This donation cannot be collected.');
  transition(l, 'Collected');
  state.requests.filter(r => r.listing === id && r.status === 'Accepted').forEach(r => r.status = 'Collected');
  notify(state, l.reservedBy, 'Donation collected: ' + l.name);
}
export function notify(state, user, message) {
  if (user) state.notifications.unshift({ id: crypto.randomUUID(), user, message, read: false, at: new Date().toISOString() });
}
