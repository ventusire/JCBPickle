const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// Get all courts
router.get('/', (req, res) => {
  const courts = db.get('courts').filter({ status: 'active' }).value();
  res.json(courts);
});

// Get all courts (admin)
router.get('/all', adminMiddleware, (req, res) => {
  res.json(db.get('courts').value());
});

// Get court by id
router.get('/:id', (req, res) => {
  const court = db.get('courts').find({ id: req.params.id }).value();
  if (!court) return res.status(404).json({ error: 'Court not found' });
  res.json(court);
});

// Get available slots for a court on a date
router.get('/:id/availability', (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ error: 'Date required' });

  const court = db.get('courts').find({ id: req.params.id }).value();
  if (!court) return res.status(404).json({ error: 'Court not found' });

  const settings = db.get('settings').value();
  const bookings = db.get('bookings')
    .filter(b => b.courtId === req.params.id && b.date === date && b.status !== 'cancelled')
    .value();

  const bookedSlots = new Set(bookings.map(b => b.timeSlot));

  // Generate time slots
  const slots = [];
  const [openH, openM] = settings.openTime.split(':').map(Number);
  const [closeH, closeM] = settings.closeTime.split(':').map(Number);
  const openMinutes = openH * 60 + openM;
  const closeMinutes = closeH * 60 + closeM;
  const duration = settings.slotDuration;

  for (let m = openMinutes; m + duration <= closeMinutes; m += duration) {
    const hour = Math.floor(m / 60);
    const min = m % 60;
    const timeStr = `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
    const display = new Date(2000, 0, 1, hour, min).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

    // Check if in the past
    const now = new Date();
    const slotDate = new Date(`${date}T${timeStr}:00`);
    const isPast = slotDate < now;

    slots.push({
      time: timeStr,
      display,
      available: !bookedSlots.has(timeStr) && !isPast
    });
  }

  res.json(slots);
});

// Create court (admin)
router.post('/', adminMiddleware, (req, res) => {
  const { name, description, type, pricePerHour, image } = req.body;
  if (!name) return res.status(400).json({ error: 'Court name required' });
  const court = { id: uuidv4(), name, description: description || '', type: type || 'indoor', status: 'active', pricePerHour: pricePerHour || db.get('settings.pricePerHour').value(), image: image || 'court1', createdAt: new Date().toISOString() };
  db.get('courts').push(court).write();
  res.json(court);
});

// Update court (admin)
router.put('/:id', adminMiddleware, (req, res) => {
  const court = db.get('courts').find({ id: req.params.id });
  if (!court.value()) return res.status(404).json({ error: 'Court not found' });
  court.assign(req.body).write();
  res.json(court.value());
});

// Delete court (admin)
router.delete('/:id', adminMiddleware, (req, res) => {
  db.get('courts').remove({ id: req.params.id }).write();
  res.json({ success: true });
});

module.exports = router;
