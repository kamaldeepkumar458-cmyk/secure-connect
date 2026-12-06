// Central EventEmitter for event-driven features (Lab requirement)
const EventEmitter = require('events');
const bus = new EventEmitter();

bus.on('user:registered', (u) => console.log(`[event] user registered: ${u.username}`));
bus.on('user:login', (u) => console.log(`[event] user logged in: ${u.username}`));
bus.on('note:created', (n) => console.log(`[event] note created: "${n.title}" by ${n.owner}`));
bus.on('note:deleted', (n) => console.log(`[event] note deleted: ${n._id}`));
bus.on('chat:message', (m) => console.log(`[${m.room}] ${m.username}: ${m.text}`));

module.exports = bus;
