import { roles, notify } from './data.js';

export function connectNgo(state, ngoId, donor) {
  const ngo = state.users.find(u => u.id === ngoId && u.role === roles[1]);
  if (!donor || donor.role !== roles[0] || !ngo) throw Error('A donor account and an NGO are required.');
  const connections = state.connections ||= [];
  if (connections.some(c => c.donor === donor.id && c.ngo === ngoId && ['Pending','Connected'].includes(c.status))) {
    throw Error('A connection already exists or is awaiting a reply.');
  }
  const connection = { id:crypto.randomUUID(), donor:donor.id, ngo:ngoId, status:'Pending', at:new Date().toISOString() };
  connections.push(connection);
  notify(state, ngoId, donor.org + ' sent a connection request.');
  return connection;
}

export function respondConnection(state, id, ngo, accept) {
  const connection = state.connections?.find(c => c.id === id);
  if (!connection || ngo?.role !== roles[1] || connection.ngo !== ngo.id || connection.status !== 'Pending') {
    throw Error('This connection request cannot be updated.');
  }
  connection.status = accept ? 'Connected' : 'Declined';
  notify(state, connection.donor, ngo.org + (accept ? ' accepted your connection request.' : ' declined your connection request.'));
}
