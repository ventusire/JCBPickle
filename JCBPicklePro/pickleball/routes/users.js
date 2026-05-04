const express = require('express');
const router = express.Router();
const db = require('../db');
const { adminMiddleware, authMiddleware } = require('../middleware/auth');
const bcrypt = require('bcryptjs');

// Get all users (admin)
router.get('/', adminMiddleware, (req, res) => {
  const users = db.get('users').value().map(({ password, ...u }) => u);
  res.json(users);
});

// Update own profile
router.put('/profile', authMiddleware, (req, res) => {
  const { name, phone } = req.body;
  const user = db.get('users').find({ id: req.user.id });
  if (!user.value()) return res.status(404).json({ error: 'User not found' });
  user.assign({ name, phone }).write();
  res.json({ success: true });
});

// Update own password
router.put('/password', authMiddleware, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = db.get('users').find({ id: req.user.id }).value();
  if (!bcrypt.compareSync(currentPassword, user.password)) return res.status(400).json({ error: 'Current password incorrect' });
  db.get('users').find({ id: req.user.id }).assign({ password: bcrypt.hashSync(newPassword, 10) }).write();
  res.json({ success: true });
});

// Delete user (admin)
router.delete('/:id', adminMiddleware, (req, res) => {
  db.get('users').remove({ id: req.params.id }).write();
  res.json({ success: true });
});

module.exports = router;
