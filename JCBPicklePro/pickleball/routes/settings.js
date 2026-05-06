const express = require('express');
const router = express.Router();
const db = require('../db');
const { adminMiddleware } = require('../middleware/auth');

// Get settings
router.get('/', (req, res) => {
  const settings = db.get('settings').value();
  // Don't expose sensitive settings to public
  const { siteName, address, phone, email, openTime, closeTime, slotDuration, currency, pricePerHour, maxAdvanceDays, cancellationHours } = settings;
  res.json({ siteName, address, phone, email, openTime, closeTime, slotDuration, currency, pricePerHour, maxAdvanceDays, cancellationHours });
});

// Update settings (admin)
router.put('/', adminMiddleware, (req, res) => {
  const allowed = ['siteName', 'address', 'phone', 'email', 'openTime', 'closeTime', 'slotDuration', 'pricePerHour', 'maxAdvanceDays', 'cancellationHours', 'currency'];
  const update = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  }
  if (update.slotDuration !== undefined && ![30, 60, 90, 120].includes(Number(update.slotDuration))) {
    return res.status(400).json({ error: 'Slot duration must be 30, 60, 90, or 120' });
  }
  if (update.pricePerHour !== undefined && (isNaN(update.pricePerHour) || Number(update.pricePerHour) <= 0)) {
    return res.status(400).json({ error: 'Price must be a positive number' });
  }
  if (update.maxAdvanceDays !== undefined && (isNaN(update.maxAdvanceDays) || Number(update.maxAdvanceDays) < 1)) {
    return res.status(400).json({ error: 'Max advance days must be at least 1' });
  }
  if (update.cancellationHours !== undefined && (isNaN(update.cancellationHours) || Number(update.cancellationHours) < 0)) {
    return res.status(400).json({ error: 'Cancellation hours cannot be negative' });
  }
  if (update.openTime && !/^\d{2}:\d{2}$/.test(update.openTime)) {
    return res.status(400).json({ error: 'Invalid opening time format' });
  }
  if (update.closeTime && !/^\d{2}:\d{2}$/.test(update.closeTime)) {
    return res.status(400).json({ error: 'Invalid closing time format' });
  }
  if (update.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(update.email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }
  db.set('settings', { ...db.get('settings').value(), ...update }).write();
  res.json({ success: true, settings: db.get('settings').value() });
});

module.exports = router;
