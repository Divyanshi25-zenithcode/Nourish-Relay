import test from 'node:test';
import assert from 'node:assert/strict';
import { seed, demoAccounts } from '../src/data.js';
import { connectNgo, respondConnection } from '../src/connections.js';

test('donor requests and NGO accepts a connection', () => {
  const state = seed(), [donor, ngo] = demoAccounts;
  const connection = connectNgo(state, ngo.id, donor);
  assert.equal(connection.status, 'Pending');
  assert.throws(() => connectNgo(state, ngo.id, donor));
  assert.throws(() => respondConnection(state, connection.id, donor, true));
  respondConnection(state, connection.id, ngo, true);
  assert.equal(connection.status, 'Connected');
  assert.equal(state.notifications.length, 2);
});

test('only donors can connect and only the recipient can respond', () => {
  const state = seed(), [donor, ngo] = demoAccounts;
  assert.throws(() => connectNgo(state, ngo.id, ngo));
  assert.throws(() => connectNgo(state, donor.id, donor));
  const connection = connectNgo(state, ngo.id, donor);
  assert.throws(() => respondConnection(state, connection.id, { ...ngo, id:'someone-else' }, false));
  respondConnection(state, connection.id, ngo, false);
  assert.equal(connection.status, 'Declined');
});
