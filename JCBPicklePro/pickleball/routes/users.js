const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const db = require('../db');
const { adminMiddleware, authMiddleware, JWT_SECRET } = require('../middleware/auth');
const bcrypt = require('bcryptjs');

// Get all users (admin)
router.get('/', adminMiddleware, (req, res) => {
  const users = db.get('users').value().map(({ password, ...u }) => u);
  res.json(users);
});

// Update own profile
router.put('/profile', authMiddleware, (req, res) => {
  const { name, phone } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Name is required' });
  if (name.trim().length > 100) return res.status(400).json({ error: 'Name is too long' });
  const user = db.get('users').find({ id: req.user.id });
  if (!user.value()) return res.status(404).json({ error: 'User not found' });
  user.assign({ name: name.trim(), phone: phone || '' }).write();
  const updated = user.value();
  const token = jwt.sign({ id: updated.id, name: updated.name, email: updated.email, role: updated.role }, JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 });
  res.json({ success: true, user: { id: updated.id, name: updated.name, email: updated.email, role: updated.role, phone: updated.phone || '' } });
});

// Update own password
router.put('/password', authMiddleware, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Current and new password required' });
  if (newPassword.length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters' });
  if (newPassword.length > 128) return res.status(400).json({ error: 'Password is too long' });
  const user = db.get('users').find({ id: req.user.id }).value();
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (!bcrypt.compareSync(currentPassword, user.password)) return res.status(400).json({ error: 'Current password incorrect' });
  db.get('users').find({ id: req.user.id }).assign({ password: bcrypt.hashSync(newPassword, 10) }).write();
  res.json({ success: true });
});

// Delete user (admin)
router.delete('/:id', adminMiddleware, (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ error: 'Cannot delete your own account' });
  const target = db.get('users').find({ id: req.params.id }).value();
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (target.role === 'admin') return res.status(400).json({ error: 'Cannot delete admin users' });
  db.get('users').remove({ id: req.params.id }).write();
  res.json({ success: true });
});

module.exports = router;
