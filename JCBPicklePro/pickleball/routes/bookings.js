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

  const confirmed = bookings.filter(b => b.status === 'confirmed');
  const monthlyConfirmed = confirmed.filter(b => b.date.startsWith(thisMonth));
  const paid = confirmed.filter(b => b.paymentStatus === 'paid');
  const monthlyPaidList = monthlyConfirmed.filter(b => b.paymentStatus === 'paid');
  const sumBy = (list, method) => list.filter(b => b.paymentMethod === method).reduce((s, b) => s + (b.price || 0), 0);
  const stats = {
    totalBookings: bookings.length,
    todayBookings: bookings.filter(b => b.date === today && b.status !== 'cancelled').length,
    monthlyRevenue: monthlyConfirmed.reduce((sum, b) => sum + (b.price || 0), 0),
    monthlyPaid: monthlyPaidList.reduce((sum, b) => sum + (b.price || 0), 0),
    monthlyUnpaid: monthlyConfirmed.filter(b => b.paymentStatus !== 'paid').reduce((sum, b) => sum + (b.price || 0), 0),
    totalPaid: paid.reduce((sum, b) => sum + (b.price || 0), 0),
    totalUnpaid: confirmed.filter(b => b.paymentStatus !== 'paid').reduce((sum, b) => sum + (b.price || 0), 0),
    totalUsers: db.get('users').filter({ role: 'user' }).value().length,
    pendingBookings: bookings.filter(b => b.status === 'pending').length,
    activeCourts: db.get('courts').filter({ status: 'active' }).value().length,
    paidByCash: sumBy(paid, 'cash'),
    paidByCard: sumBy(paid, 'card'),
    paidByQr: sumBy(paid, 'qr'),
    monthlyByCash: sumBy(monthlyPaidList, 'cash'),
    monthlyByCard: sumBy(monthlyPaidList, 'card'),
    monthlyByQr: sumBy(monthlyPaidList, 'qr'),
  };
  res.json(stats);
});

// Create booking
router.post('/', authMiddleware, (req, res) => {
  const { courtId, date, timeSlots, timeSlot, duration, notes, userId: reqUserId } = req.body;

  // Admin can book on behalf of a user
  const bookingUserId = (req.user.role === 'admin' && reqUserId) ? reqUserId : req.user.id;
  if (req.user.role === 'admin' && reqUserId) {
    const targetUser = db.get('users').find({ id: reqUserId }).value();
    if (!targetUser) return res.status(400).json({ error: 'Selected user not found' });
  }

  // Support both new format (timeSlots array) and legacy (timeSlot + duration)
  let slotsToBook;
  if (timeSlots && Array.isArray(timeSlots) && timeSlots.length > 0) {
    slotsToBook = [...timeSlots].sort();
  } else if (timeSlot) {
    const hours = Math.max(1, parseInt(duration) || 1);
    slotsToBook = [];
    const settings = db.get('settings').value();
    const slotDur = settings.slotDuration || 60;
    const [sh, sm] = timeSlot.split(':').map(Number);
    for (let i = 0; i < hours; i++) {
      const m = (sh * 60 + sm) + i * slotDur;
      slotsToBook.push(`${Math.floor(m/60).toString().padStart(2,'0')}:${(m%60).toString().padStart(2,'0')}`);
    }
  } else {
    return res.status(400).json({ error: 'Court, date, and time slots required' });
  }

  if (!courtId || !date) return res.status(400).json({ error: 'Court, date, and time slots required' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: 'Invalid date format (YYYY-MM-DD)' });
  const parsedDate = new Date(date + 'T12:00:00');
  if (isNaN(parsedDate.getTime())) return res.status(400).json({ error: 'Invalid date' });

  const court = db.get('courts').find({ id: courtId }).value();
  if (!court) return res.status(404).json({ error: 'Court not found' });

  const settings = db.get('settings').value();

  // Check advance booking limit (skip for admin)
  const bookingDate = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = (bookingDate - today) / (1000 * 60 * 60 * 24);
  if (req.user.role !== 'admin') {
    if (diffDays > settings.maxAdvanceDays) return res.status(400).json({ error: `Cannot book more than ${settings.maxAdvanceDays} days in advance` });
    if (diffDays < 0) return res.status(400).json({ error: 'Cannot book past dates' });
  }

  // Validate slots are within operating hours
  const slotDuration = settings.slotDuration || 60;
  const [openH, openM] = settings.openTime.split(':').map(Number);
  const [closeH, closeM] = settings.closeTime.split(':').map(Number);
  const openMin = openH * 60 + openM;
  let closeMin = closeH * 60 + closeM;
  if (closeMin <= openMin) closeMin = 24 * 60;

  for (const slot of slotsToBook) {
    const [h, m] = slot.split(':').map(Number);
    const slotMin = h * 60 + m;
    if (slotMin < openMin || slotMin + slotDuration > closeMin) {
      return res.status(400).json({ error: `Time slot ${slot} is outside operating hours` });
    }
  }

  // Check all slots are available
  const existingBookings = db.get('bookings')
    .filter(b => b.courtId === courtId && b.date === date && b.status !== 'cancelled')
    .value();

  const bookedSlots = new Set();
  for (const b of existingBookings) {
    if (b.timeSlots && Array.isArray(b.timeSlots)) {
      b.timeSlots.forEach(s => bookedSlots.add(s));
    } else if (b.timeSlot) {
      const [bh, bm] = b.timeSlot.split(':').map(Number);
      const bDuration = b.duration || 1;
      for (let i = 0; i < bDuration; i++) {
        const m = (bh * 60 + bm) + i * slotDuration;
        bookedSlots.add(`${Math.floor(m/60).toString().padStart(2,'0')}:${(m%60).toString().padStart(2,'0')}`);
      }
    }
  }

  for (const slot of slotsToBook) {
    if (bookedSlots.has(slot)) {
      return res.status(400).json({ error: `The time slot ${slot} is already booked` });
    }
  }

  const totalPrice = court.pricePerHour * slotsToBook.length;

  const booking = {
    id: uuidv4(),
    userId: bookingUserId,
    courtId,
    date,
    timeSlots: slotsToBook,
    timeSlot: slotsToBook[0],
    duration: slotsToBook.length,
    notes: notes || '',
    status: 'confirmed',
    paymentStatus: 'unpaid',
    price: totalPrice,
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
  if (!['confirmed', 'cancelled', 'pending'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
  const booking = db.get('bookings').find({ id: req.params.id });
  if (!booking.value()) return res.status(404).json({ error: 'Booking not found' });
  const update = { status };
  if (status === 'cancelled') update.cancelledAt = new Date().toISOString();
  booking.assign(update).write();
  res.json({ success: true });
});

// Admin: toggle payment status
router.put('/:id/payment', adminMiddleware, (req, res) => {
  const { paymentStatus, paymentMethod } = req.body;
  if (!['paid', 'unpaid'].includes(paymentStatus)) return res.status(400).json({ error: 'Invalid payment status' });
  if (paymentStatus === 'paid' && paymentMethod && !['cash', 'card', 'qr'].includes(paymentMethod)) {
    return res.status(400).json({ error: 'Payment method must be cash, card, or qr' });
  }
  const booking = db.get('bookings').find({ id: req.params.id });
  if (!booking.value()) return res.status(404).json({ error: 'Booking not found' });
  const update = {
    paymentStatus,
    paidAt: paymentStatus === 'paid' ? new Date().toISOString() : null,
    paymentMethod: paymentStatus === 'paid' && paymentMethod ? paymentMethod : null,
  };
  booking.assign(update).write();
  res.json({ success: true });
});

module.exports = router;
