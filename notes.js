import { roles, notify } from './data.js';

export function sendThankYou(state, listingId, sender, message) {
  const l = state.listings.find(x => x.id === listingId);
  if (!l || l.status !== 'Collected' || sender?.role !== roles[1] || l.reservedBy !== sender.id) throw Error('Only the receiving NGO can thank the donor after collection.');
  const text = String(message || '').trim();
  if (!text || text.length > 500) throw Error('Enter a message of up to 500 characters.');
  const notes = state.notes ||= [];
  if (notes.some(n => n.listing === l.id && n.sender === sender.id)) throw Error('A thank-you note has already been sent.');
  const note = { id:crypto.randomUUID(), listing:l.id, sender:sender.id, recipient:l.owner, donorOrg:l.org, ngoOrg:sender.org,
    meals:l.servings, collectedAt:l.history.find(h => h.status === 'Collected')?.at || new Date().toISOString(), message:text, at:new Date().toISOString() };
  notes.push(note);
  notify(state, l.owner, 'Thank-you note from ' + sender.org + ' for ' + l.name);
  return note;
}
