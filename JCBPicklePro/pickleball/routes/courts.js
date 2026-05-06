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

  const [openH, openM] = settings.openTime.split(':').map(Number);
  const [closeH, closeM] = settings.closeTime.split(':').map(Number);
  const openMinutes = openH * 60 + openM;
  let closeMinutes = closeH * 60 + closeM;
  if (closeMinutes <= openMinutes) closeMinutes = 24 * 60;
  const duration = settings.slotDuration;

  const bookedSlots = new Set();
  for (const b of bookings) {
    if (b.timeSlots && Array.isArray(b.timeSlots)) {
      b.timeSlots.forEach(s => bookedSlots.add(s));
    } else if (b.timeSlot) {
      const [bh, bm] = b.timeSlot.split(':').map(Number);
      const bDuration = b.duration || 1;
      for (let i = 0; i < bDuration; i++) {
        const m = (bh * 60 + bm) + i * duration;
        bookedSlots.add(`${Math.floor(m/60).toString().padStart(2,'0')}:${(m%60).toString().padStart(2,'0')}`);
      }
    }
  }

  // Generate time slots
  const slots = [];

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
  if (!name || !name.trim()) return res.status(400).json({ error: 'Court name required' });
  if (name.trim().length > 100) return res.status(400).json({ error: 'Court name is too long' });
  if (type && !['indoor', 'outdoor'].includes(type)) return res.status(400).json({ error: 'Type must be indoor or outdoor' });
  const price = pricePerHour || db.get('settings.pricePerHour').value();
  if (isNaN(price) || price <= 0) return res.status(400).json({ error: 'Price must be a positive number' });
  const court = { id: uuidv4(), name: name.trim(), description: (description || '').trim(), type: type || 'indoor', status: 'active', pricePerHour: Number(price), image: image || 'court1', createdAt: new Date().toISOString() };
  db.get('courts').push(court).write();
  res.json(court);
});

// Update court (admin)
router.put('/:id', adminMiddleware, (req, res) => {
  const court = db.get('courts').find({ id: req.params.id });
  if (!court.value()) return res.status(404).json({ error: 'Court not found' });
  const allowed = ['name', 'description', 'type', 'pricePerHour', 'status', 'image'];
  const update = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  }
  if (update.name !== undefined && !update.name.trim()) return res.status(400).json({ error: 'Court name required' });
  if (update.pricePerHour !== undefined && (isNaN(update.pricePerHour) || update.pricePerHour <= 0)) return res.status(400).json({ error: 'Price must be a positive number' });
  if (update.type && !['indoor', 'outdoor'].includes(update.type)) return res.status(400).json({ error: 'Type must be indoor or outdoor' });
  if (update.status && !['active', 'inactive'].includes(update.status)) return res.status(400).json({ error: 'Status must be active or inactive' });
  court.assign(update).write();
  res.json(court.value());
});

// Delete court (admin)
router.delete('/:id', adminMiddleware, (req, res) => {
  const court = db.get('courts').find({ id: req.params.id }).value();
  if (!court) return res.status(404).json({ error: 'Court not found' });
  const today = new Date().toISOString().split('T')[0];
  const futureBookings = db.get('bookings')
    .filter(b => b.courtId === req.params.id && b.date >= today && b.status !== 'cancelled')
    .value();
  if (futureBookings.length > 0) return res.status(400).json({ error: `Cannot delete court with ${futureBookings.length} upcoming booking(s). Cancel them first.` });
  db.get('courts').remove({ id: req.params.id }).write();
  res.json({ success: true });
});

module.exports = router;
