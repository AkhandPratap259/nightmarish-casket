const express = require('express');
const Application = require('../models/Application');
const Gig = require('../models/Gig');
const Venue = require('../models/Venue');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

function serialise(a) {
  const o = a.toObject ? a.toObject() : a;
  o.id = o._id;
  o.setMinutes = (o.setlist || []).reduce((s, song) => s + (song.durationMin || 0), 0);
  return o;
}

// A musician applies to a gig. One application per musician per gig.
router.post('/gigs/:gigId/apply', auth, requireRole('musician'), async (req, res) => {
  const { message, setlist } = req.body || {};
  const gig = await Gig.findById(req.params.gigId);
  if (!gig) return res.status(404).json({ message: 'Gig not found' });
  if (gig.status !== 'open') {
    return res.status(409).json({ message: 'This gig is no longer open for applications' });
  }
  if (await Application.findOne({ gig: gig._id, musician: req.user.id })) {
    return res.status(409).json({ message: 'You have already applied to this gig' });
  }
  const cleanSetlist = Array.isArray(setlist)
    ? setlist
      .filter((s) => s && s.title)
      .map((s) => ({ title: String(s.title).trim(), durationMin: Math.max(1, Math.min(30, Number(s.durationMin) || 3)) }))
    : [];
  const app = await Application.create({
    gig: gig._id, musician: req.user.id, message: message || '', setlist: cleanSetlist
  });
  req.app.get('io').to('gigdeck').emit('application-updated', { gigId: gig._id, applicationId: app._id, status: 'pending' });
  res.status(201).json(serialise(app));
});

// Applications for one gig — venue owner or admin only.
router.get('/gigs/:gigId', auth, async (req, res) => {
  const gig = await Gig.findById(req.params.gigId);
  if (!gig) return res.status(404).json({ message: 'Gig not found' });
  const venue = await Venue.findById(gig.venue);
  if (req.user.role !== 'admin' && String(venue.owner) !== req.user.id) {
    return res.status(403).json({ message: 'Only the venue can see applications for this gig' });
  }
  const apps = await Application.find({ gig: gig._id })
    .populate('musician', 'name actName genres expectedFee typicalAudience ratingAvg ratingCount city')
    .sort({ createdAt: 1 });
  res.json(apps.map(serialise));
});

// The signed-in musician's applications, with gig + venue.
router.get('/mine', auth, requireRole('musician'), async (req, res) => {
  const apps = await Application.find({ musician: req.user.id })
    .populate({ path: 'gig', populate: { path: 'venue', select: 'name city stage' } })
    .sort({ createdAt: -1 });
  res.json(apps.map((a) => {
    const o = serialise(a);
    o.slotMinutes = a.gig ? a.gig.endMin - a.gig.startMin : 0;
    return o;
  }));
});

// Accept an application. ATOMIC: exactly one musician per gig.
// The findOneAndUpdate guard only books the gig while it is still open,
// so two venues (or two racing requests) can never both win.
router.post('/:id/accept', auth, requireRole('venue', 'admin'), async (req, res) => {
  const app = await Application.findById(req.params.id).populate('gig');
  if (!app) return res.status(404).json({ message: 'Application not found' });
  const venue = await Venue.findById(app.gig.venue);
  if (req.user.role !== 'admin' && String(venue.owner) !== req.user.id) {
    return res.status(403).json({ message: 'Only the venue can accept applications for this gig' });
  }
  if (app.status !== 'pending') {
    return res.status(409).json({ message: `This application is already ${app.status}` });
  }
  const booked = await Gig.findOneAndUpdate(
    { _id: app.gig._id, status: 'open' },
    { $set: { status: 'booked', bookedMusician: app.musician } },
    { new: true }
  );
  if (!booked) {
    return res.status(409).json({ message: 'This gig is already booked — only one musician can be accepted' });
  }
  app.status = 'accepted';
  await app.save();
  // Every other pending application for the gig is auto-rejected.
  await Application.updateMany(
    { gig: app.gig._id, _id: { $ne: app._id }, status: 'pending' },
    { $set: { status: 'rejected' } }
  );
  req.app.get('io').to('gigdeck').emit('application-updated', {
    gigId: app.gig._id, applicationId: app._id, status: 'accepted'
  });
  res.json(serialise(app));
});

router.post('/:id/reject', auth, requireRole('venue', 'admin'), async (req, res) => {
  const app = await Application.findById(req.params.id).populate('gig');
  if (!app) return res.status(404).json({ message: 'Application not found' });
  const venue = await Venue.findById(app.gig.venue);
  if (req.user.role !== 'admin' && String(venue.owner) !== req.user.id) {
    return res.status(403).json({ message: 'Only the venue can reject applications for this gig' });
  }
  if (app.status !== 'pending') {
    return res.status(409).json({ message: `This application is already ${app.status}` });
  }
  app.status = 'rejected';
  await app.save();
  req.app.get('io').to('gigdeck').emit('application-updated', {
    gigId: app.gig._id, applicationId: app._id, status: 'rejected'
  });
  res.json(serialise(app));
});

// Cancel an accepted booking. The gig reopens for other musicians.
router.post('/:id/cancel', auth, async (req, res) => {
  const app = await Application.findById(req.params.id).populate('gig');
  if (!app) return res.status(404).json({ message: 'Application not found' });
  const venue = await Venue.findById(app.gig.venue);
  const isMusician = String(app.musician) === req.user.id;
  const isVenue = req.user.role === 'venue' && String(venue.owner) === req.user.id;
  if (!isMusician && !isVenue && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only the musician or the venue can cancel this booking' });
  }
  if (app.status === 'accepted') {
    app.status = 'cancelled';
    await app.save();
    await Gig.findOneAndUpdate(
      { _id: app.gig._id, status: 'booked', bookedMusician: app.musician },
      { $set: { status: 'open', bookedMusician: null } }
    );
    req.app.get('io').to('gigdeck').emit('application-updated', {
      gigId: app.gig._id, applicationId: app._id, status: 'cancelled'
    });
    return res.json(serialise(app));
  }
  if (app.status === 'pending') {
    app.status = 'withdrawn';
    await app.save();
    return res.json(serialise(app));
  }
  return res.status(409).json({ message: `This application is already ${app.status}` });
});

// Update the setlist on the musician's own application (add / reorder /
// remove songs). The client shows a fit warning when the set runs longer
// than the gig slot; the server validates song lengths only.
router.patch('/:id/setlist', auth, requireRole('musician'), async (req, res) => {
  const { setlist } = req.body || {};
  const app = await Application.findById(req.params.id);
  if (!app) return res.status(404).json({ message: 'Application not found' });
  if (String(app.musician) !== req.user.id) {
    return res.status(403).json({ message: 'You can only edit your own setlist' });
  }
  if (!Array.isArray(setlist)) {
    return res.status(400).json({ message: 'setlist must be an array of songs' });
  }
  const clean = setlist
    .filter((s) => s && s.title)
    .map((s) => ({ title: String(s.title).trim(), durationMin: Math.max(1, Math.min(30, Number(s.durationMin) || 3)) }));
  app.setlist = clean;
  await app.save();
  const gig = await Gig.findById(app.gig);
  const slotMinutes = gig ? gig.endMin - gig.startMin : 0;
  const o = serialise(app);
  o.slotMinutes = slotMinutes;
  o.fitsSlot = o.setMinutes <= slotMinutes;
  res.json(o);
});

module.exports = router;
