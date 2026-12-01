const express = require('express');
const Show = require('../models/Show');
const Station = require('../models/Station');
const { onAirNow } = require('../lib/onair');

const router = express.Router();

// What is on air right now at this station, and what is next.
router.get('/station/:stationId', async (req, res) => {
  const station = await Station.findById(req.params.stationId);
  if (!station) return res.status(404).json({ message: 'Station not found' });
  const shows = await Show.find({ station: station._id });
  res.json({ station: { id: station._id, name: station.name, callSign: station.callSign, frequency: station.frequency }, ...onAirNow(shows) });
});

// Every station's current show in one call, for the landing page.
router.get('/all', async (req, res) => {
  const stations = await Station.find({ onAir: true });
  const out = [];
  for (const st of stations) {
    const shows = await Show.find({ station: st._id });
    out.push({ station: { id: st._id, name: st.name, callSign: st.callSign, frequency: st.frequency, colour: st.colour }, ...onAirNow(shows) });
  }
  res.json(out);
});

module.exports = router;
