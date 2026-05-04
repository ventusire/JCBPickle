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
  db.set('settings', { ...db.get('settings').value(), ...req.body }).write();
  res.json({ success: true, settings: db.get('settings').value() });
});

module.exports = router;
