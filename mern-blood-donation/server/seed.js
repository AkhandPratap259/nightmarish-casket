const bcrypt = require('bcryptjs');
const User = require('./models/User');
const BloodRequest = require('./models/BloodRequest');
const BloodUnit = require('./models/BloodUnit');
const { Appointment, Camp } = require('./models/Appointment');
const { expiryDateFor } = require('./utils/compatibility');

const DEMO_PASSWORD = 'LifeDrop123!';
const daysAgo = (n) => new Date(Date.now() - n * 86400000);
const daysFromNow = (n) => new Date(Date.now() + n * 86400000);

async function seed() {
  const existing = await User.countDocuments();
  if (existing > 0) return false;

  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const [donor, hospital, admin] = await User.create([
    { name: 'Aarav Donor', email: 'donor@lifedrop.example', passwordHash: hash, role: 'donor', bloodGroup: 'O+', city: 'Azamgarh', phone: '9000000001', dateOfBirth: new Date('1998-05-12'), weightKg: 72, haemoglobin: 14.2, lastDonationDate: daysAgo(90), isAvailable: true },
    { name: 'City General Hospital', email: 'hospital@lifedrop.example', passwordHash: hash, role: 'hospital', city: 'Azamgarh', phone: '9000000002' },
    { name: 'LifeDrop Admin', email: 'admin@lifedrop.example', passwordHash: hash, role: 'admin', city: 'Lucknow', phone: '9000000003' }
  ]);

  const sampleDonors = [
    ['Meera Yadav', 'O-', 'Azamgarh', 120, 58, 13.1],
    ['Rohan Singh', 'A+', 'Lucknow', 70, 68, 14.0],
    ['Sana Khan', 'B+', 'Varanasi', 200, 55, 12.8],
    ['Vikram Patel', 'AB+', 'Gorakhpur', 45, 80, 15.1],
    ['Anita Sharma', 'A-', 'Azamgarh', 150, 52, 12.6],
    ['Karan Verma', 'O+', 'Lucknow', 20, 75, 13.9],
    ['Priya Gupta', 'B-', 'Varanasi', 95, 60, 13.4],
    ['Arjun Mehta', 'AB-', 'Gorakhpur', 180, 66, 14.4]
  ];
  const donorUsers = [];
  for (const [name, group, city, lastDays, weight, hb] of sampleDonors) {
    donorUsers.push(await User.create({
      name, email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@sample.example`,
      passwordHash: hash, role: 'donor', bloodGroup: group, city,
      phone: '90000000' + (10 + donorUsers.length),
      dateOfBirth: new Date('1995-01-15'), weightKg: weight, haemoglobin: hb,
      lastDonationDate: daysAgo(lastDays), isAvailable: true
    }));
  }

  await BloodRequest.create([
    { hospital: hospital._id, hospitalName: 'City General Hospital', bloodGroup: 'O-', unitsNeeded: 4, unitsFulfilled: 1, urgency: 'critical', status: 'partially-fulfilled', city: 'Azamgarh', neededBy: daysFromNow(1), notes: 'Emergency surgery — O-negative needed urgently.' },
    { hospital: hospital._id, hospitalName: 'City General Hospital', bloodGroup: 'A+', unitsNeeded: 2, urgency: 'urgent', status: 'open', city: 'Lucknow', neededBy: daysFromNow(2), notes: 'Planned transfusion.' },
    { hospital: hospital._id, hospitalName: 'River View Hospital', bloodGroup: 'B+', unitsNeeded: 3, urgency: 'urgent', status: 'open', city: 'Varanasi', neededBy: daysFromNow(3), notes: 'Dialysis patient, recurring need.' },
    { hospital: hospital._id, hospitalName: 'River View Hospital', bloodGroup: 'AB-', unitsNeeded: 1, urgency: 'critical', status: 'open', city: 'Gorakhpur', neededBy: daysFromNow(1), notes: 'Rare group — please respond if eligible.' },
    { hospital: hospital._id, hospitalName: 'City General Hospital', bloodGroup: 'O+', unitsNeeded: 5, urgency: 'routine', status: 'open', city: 'Azamgarh', neededBy: daysFromNow(7), notes: 'Restocking for the week ahead.' },
    { hospital: hospital._id, hospitalName: 'Sunrise Blood Bank', bloodGroup: 'A-', unitsNeeded: 2, unitsFulfilled: 2, urgency: 'routine', status: 'fulfilled', city: 'Lucknow', neededBy: daysAgo(1), notes: 'Fulfilled — thank you, donors.' }
  ]);

  const unitSpecs = [
    ['O+', 5], ['O+', 12], ['O-', 3], ['O-', 40], ['A+', 8], ['A+', 20],
    ['B+', 15], ['B-', 6], ['AB+', 10], ['AB-', 30], ['A-', 2], ['O+', 50]
  ];
  for (const [group, collectedDaysAgo] of unitSpecs) {
    const collected = daysAgo(collectedDaysAgo);
    await BloodUnit.create({
      bloodGroup: group, donor: donorUsers[0]._id, collectedDate: collected,
      expiryDate: expiryDateFor(collected),
      status: collectedDaysAgo >= 42 ? 'expired' : 'available',
      bankName: 'Sunrise Blood Bank', city: 'Azamgarh'
    });
  }

  const camps = await Camp.create([
    { name: 'Azamgarh Community Blood Camp', city: 'Azamgarh', address: 'Town Hall, Azamgarh', date: daysFromNow(5), startTime: '09:00', endTime: '15:00', totalSlots: 40, bookedSlots: 12, organizer: 'City General Hospital', status: 'upcoming' },
    { name: 'Lucknow University Donation Drive', city: 'Lucknow', address: 'University Campus, Lucknow', date: daysFromNow(9), startTime: '10:00', endTime: '16:00', totalSlots: 60, bookedSlots: 8, organizer: 'Sunrise Blood Bank', status: 'upcoming' },
    { name: 'Varanasi Riverside Camp', city: 'Varanasi', address: 'Community Centre, Varanasi', date: daysFromNow(14), startTime: '09:30', endTime: '14:30', totalSlots: 30, bookedSlots: 0, organizer: 'River View Hospital', status: 'upcoming' }
  ]);

  await Appointment.create({
    donor: donor._id, camp: camps[0]._id, bankName: 'Sunrise Blood Bank',
    date: daysFromNow(5), slot: '09:00 – 09:30', status: 'booked', bloodGroup: 'O+'
  });

  return true;
}

module.exports = { seed, DEMO_PASSWORD };
