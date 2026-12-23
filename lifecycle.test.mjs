import test from 'node:test';
import assert from 'node:assert/strict';
import { seed, demoAccounts, requestFood, acceptRequest, collect, expire } from '../src/data.js';

test('request, reserve and collect a donation', () => {
  const state = seed(), [donor, ngo] = demoAccounts;
  const listing = state.listings[0];
  const request = requestFood(state, listing.id, ngo);
  assert.equal(listing.status, 'Requested');
  assert.throws(() => requestFood(state, listing.id, ngo), /already requested/);
  assert.throws(() => acceptRequest(state, request.id, ngo));
  acceptRequest(state, request.id, donor);
  assert.equal(listing.status, 'Reserved');
  assert.equal(listing.reservedBy, ngo.id);
  assert.throws(() => requestFood(state, listing.id, ngo));
  collect(state, listing.id, donor);
  assert.equal(listing.status, 'Collected');
  assert.equal(request.status, 'Collected');
  assert.deepEqual(listing.history.map(h => h.status), ['Available','Requested','Reserved','Collected']);
  assert.ok(state.notifications.length >= 3);
});

test('only one organization can reserve a listing', () => {
  const state = seed(), [donor, ngo] = demoAccounts;
  const other = { id:'other', org:'Other Shelter', role:ngo.role };
  const first = requestFood(state, state.listings[0].id, ngo);
  const second = requestFood(state, state.listings[0].id, other);
  acceptRequest(state, first.id, donor);
  assert.equal(second.status, 'Declined');
  assert.throws(() => acceptRequest(state, second.id, donor));
});

test('expired donations cannot be requested or collected', () => {
  const state = seed(), [donor, ngo] = demoAccounts;
  const listing = state.listings[0];
  requestFood(state, listing.id, ngo);
  listing.deadline = new Date(Date.now() - 1000).toISOString();
  expire(state);
  assert.equal(listing.status, 'Expired');
  assert.equal(state.requests[0].status, 'Expired');
  assert.throws(() => requestFood(state, listing.id, ngo));
  assert.throws(() => collect(state, listing.id, donor));
});

test('donors cannot request food or manage another donor listing', () => {
  const state = seed(), [donor, ngo] = demoAccounts;
  assert.throws(() => requestFood(state, state.listings[0].id, donor));
  const request = requestFood(state, state.listings[1].id, ngo);
  assert.throws(() => acceptRequest(state, request.id, donor));
});
