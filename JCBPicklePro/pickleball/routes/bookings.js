const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// Get user bookings
router.get('/my', authMiddleware, (req, res) => {
  const bookings = db.get('bookings').filter({ userId: req.user.id }).value();
  const enriched = bookings.map(b => {
    const court = db.get('courts').find({ id: b.courtId }).value();
    return { ...b, courtName: court?.name || 'Unknown Court', courtType: court?.type };
  });
  enriched.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(enriched);
});

// Get all bookings (admin)
router.get('/all', adminMiddleware, (req, res) => {
  const { date, courtId, status } = req.query;
  let bookings = db.get('bookings').value();
  if (date) bookings = bookings.filter(b => b.date === date);
  if (courtId) bookings = bookings.filter(b => b.courtId === courtId);
  if (status) bookings = bookings.filter(b => b.status === status);

  const enriched = bookings.map(b => {
    const court = db.get('courts').find({ id: b.courtId }).value();
    const user = db.get('users').find({ id: b.userId }).value();
    return { ...b, courtName: court?.name || 'Unknown', userName: user?.name || 'Unknown', userEmail: user?.email || '' };
  });
  enriched.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(enriched);
});

// Dashboard stats (admin)
router.get('/stats', adminMiddleware, (req, res) => {
  const bookings = db.get('bookings').value();
  const today = new Date().toISOString().split('T')[0];
  const thisMonth = today.slice(0, 7);

  const stats = {
    totalBookings: bookings.length,
    todayBookings: bookings.filter(b => b.date === today && b.status !== 'cancelled').length,
    monthlyRevenue: bookings
      .filter(b => b.date.startsWith(thisMonth) && b.status === 'confirmed')
      .reduce((sum, b) => sum + (b.price || 0), 0),
    totalUsers: db.get('users').filter({ role: 'user' }).value().length,
    pendingBookings: bookings.filter(b => b.status === 'pending').length,
    activeCourts: db.get('courts').filter({ status: 'active' }).value().length,
  };
  res.json(stats);
});

// Create booking
router.post('/', authMiddleware, (req, res) => {
  const { courtId, date, timeSlot, notes } = req.body;
  if (!courtId || !date || !timeSlot) return res.status(400).json({ error: 'Court, date, and time required' });

  const court = db.get('courts').find({ id: courtId }).value();
  if (!court) return res.status(404).json({ error: 'Court not found' });

  const settings = db.get('settings').value();

  // Check advance booking limit
  const bookingDate = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = (bookingDate - today) / (1000 * 60 * 60 * 24);
  if (diffDays > settings.maxAdvanceDays) return res.status(400).json({ error: `Cannot book more than ${settings.maxAdvanceDays} days in advance` });
  if (diffDays < 0) return res.status(400).json({ error: 'Cannot book past dates' });

  // Check availability
  const existing = db.get('bookings').find(b => b.courtId === courtId && b.date === date && b.timeSlot === timeSlot && b.status !== 'cancelled').value();
  if (existing) return res.status(400).json({ error: 'This slot is already booked' });

  const booking = {
    id: uuidv4(),
    userId: req.user.id,
    courtId,
    date,
    timeSlot,
    notes: notes || '',
    status: 'confirmed',
    price: court.pricePerHour,
    createdAt: new Date().toISOString()
  };

  db.get('bookings').push(booking).write();
  res.json({ success: true, booking: { ...booking, courtName: court.name } });
});

// Cancel booking
router.put('/:id/cancel', authMiddleware, (req, res) => {
  const booking = db.get('bookings').find({ id: req.params.id });
  const b = booking.value();
  if (!b) return res.status(404).json({ error: 'Booking not found' });
  if (b.userId !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: 'Not authorized' });

  const settings = db.get('settings').value();
  const slotDateTime = new Date(`${b.date}T${b.timeSlot}:00`);
  const hoursUntil = (slotDateTime - new Date()) / (1000 * 60 * 60);
  if (hoursUntil < settings.cancellationHours && req.user.role !== 'admin') {
    return res.status(400).json({ error: `Cancellation must be ${settings.cancellationHours}h before the booking` });
  }

  booking.assign({ status: 'cancelled', cancelledAt: new Date().toISOString() }).write();
  res.json({ success: true });
});

// Admin: update booking status
router.put('/:id/status', adminMiddleware, (req, res) => {
  const { status } = req.body;
  const booking = db.get('bookings').find({ id: req.params.id });
  if (!booking.value()) return res.status(404).json({ error: 'Booking not found' });
  booking.assign({ status }).write();
  res.json({ success: true });
});

module.exports = router;
