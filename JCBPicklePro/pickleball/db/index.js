const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const adapter = new FileSync(path.join(__dirname, 'data.json'));
const db = low(adapter);

// Default database structure
db.defaults({
  users: [],
  courts: [],
  bookings: [],
  settings: {
    siteName: 'PicklePro Courts',
    address: '123 Sports Drive, Your City',
    phone: '+1 (555) 123-4567',
    email: 'info@picklepro.com',
    openTime: '06:00',
    closeTime: '22:00',
    slotDuration: 60, // minutes
    currency: 'USD',
    pricePerHour: 25,
    maxAdvanceDays: 14,
    cancellationHours: 24,
  }
}).write();

// Seed initial data if empty
function seedData() {
  // Create admin user if none exists
  if (db.get('users').value().length === 0) {
    const adminHash = bcrypt.hashSync('admin123', 10);
    db.get('users').push({
      id: uuidv4(),
      name: 'Admin',
      email: 'admin@picklepro.com',
      password: adminHash,
      phone: '+1 (555) 000-0000',
      role: 'admin',
      createdAt: new Date().toISOString()
    }).write();
    console.log('✅ Admin user created: admin@picklepro.com / admin123');
  }

  // Create courts if none exist
  if (db.get('courts').value().length === 0) {
    const courts = [
      { id: uuidv4(), name: 'Court A', description: 'Indoor court with professional lighting', type: 'indoor', status: 'active', pricePerHour: 25, image: 'court1' },
      { id: uuidv4(), name: 'Court B', description: 'Outdoor court with premium surface', type: 'outdoor', status: 'active', pricePerHour: 20, image: 'court2' },
      { id: uuidv4(), name: 'Court C', description: 'Premium indoor court with AC', type: 'indoor', status: 'active', pricePerHour: 30, image: 'court3' },
      { id: uuidv4(), name: 'Court D', description: 'Outdoor practice court', type: 'outdoor', status: 'active', pricePerHour: 15, image: 'court4' },
    ];
    db.get('courts').push(...courts).write();
    console.log('✅ Sample courts created');
  }
}

seedData();

module.exports = db;
