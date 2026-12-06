const express = require('express');
const mongoose = require('mongoose');
const Note = require('../models/Note');
const bus = require('../events');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken); // every notes route is protected

const validId = (req, res, next) =>
  mongoose.isValidObjectId(req.params.id) ? next() : res.status(400).json({ message: 'Invalid note id' });

// Admins can access any note; users only their own
const scope = (req) => (req.user.role === 'admin' ? {} : { owner: req.user.id });

router.post('/', async (req, res) => {
  const { title, content } = req.body;
  if (!title) return res.status(400).json({ message: 'title is required' });
  const note = await Note.create({ title, content, owner: req.user.id });
  bus.emit('note:created', note);
  res.status(201).json(note);
});

router.get('/', async (req, res) => {
  res.json(await Note.find(scope(req)).sort({ createdAt: 1 }));
});

router.get('/:id', validId, async (req, res) => {
  const note = await Note.findOne({ _id: req.params.id, ...scope(req) });
  if (!note) return res.status(404).json({ message: 'Note not found' });
  res.json(note);
});

router.put('/:id', validId, async (req, res) => {
  const { title, content } = req.body;
  const note = await Note.findOneAndUpdate(
    { _id: req.params.id, ...scope(req) },
    { $set: { ...(title && { title }), ...(content !== undefined && { content }) } },
    { new: true }
  );
  if (!note) return res.status(404).json({ message: 'Note not found' });
  res.json(note);
});

router.delete('/:id', validId, async (req, res) => {
  const note = await Note.findOneAndDelete({ _id: req.params.id, ...scope(req) });
  if (!note) return res.status(404).json({ message: 'Note not found' });
  bus.emit('note:deleted', note);
  res.json({ message: 'Note deleted' });
});

module.exports = router;
