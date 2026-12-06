require('dotenv').config();
const http = require('http');
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const bus = require('./events');
const Message = require('./models/Message');
const { extractToken } = require('./middleware/auth');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/notes', require('./routes/notes'));
app.get('/api/chat/:room/history', require('./middleware/auth').verifyToken, async (req, res) => {
  const msgs = await Message.find({ room: req.params.room }).sort({ createdAt: -1 }).limit(50);
  res.json(msgs.reverse());
});

// ---- Socket.IO: authenticate every connection with the JWT ----
io.use((socket, next) => {
  const token = socket.handshake.auth?.token || extractToken({ headers: socket.handshake.headers });
  if (!token) return next(new Error('No token provided'));
  try {
    socket.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new Error('Invalid or expired token'));
  }
});

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id} (${socket.user.username})`);

  socket.on('joinRoom', (room = 'general') => {
    room = String(room).slice(0, 30);
    socket.rooms.forEach((r) => r !== socket.id && socket.leave(r));
    socket.join(room);
    socket.room = room;
    console.log(`${socket.id} joined room ${room}`);
    io.to(room).emit('system', `${socket.user.username} joined #${room}`);
  });

  socket.on('chatMessage', async (text) => {
    text = String(text || '').trim().slice(0, 500);
    if (!text || !socket.room) return;
    const msg = { room: socket.room, username: socket.user.username, text };
    bus.emit('chat:message', msg);
    await Message.create(msg).catch(() => {});
    io.to(socket.room).emit('chatMessage', { ...msg, at: new Date().toISOString() });
  });

  socket.on('typing', () => socket.room && socket.to(socket.room).emit('typing', socket.user.username));

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    if (socket.room) io.to(socket.room).emit('system', `${socket.user.username} left #${socket.room}`);
  });
});

const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => server.listen(PORT, () => console.log(`[server] listening on http://localhost:${PORT}`)))
  .catch((err) => { console.error('MongoDB connection failed:', err.message); process.exit(1); });
