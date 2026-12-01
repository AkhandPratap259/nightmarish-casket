const express = require('express');
const Show = require('../models/Show');
const Request = require('../models/Request');
const Episode = require('../models/Episode');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Manager analytics for one station, all computed from live data:
// hours on air per presenter, requests by hour (the busy-hours strip),
// genre mix of requests, and recent episodes.
router.get('/station/:stationId', auth, requireRole('manager', 'presenter'), async (req, res) => {
  const { stationId } = req.params;
  const shows = await Show.find({ station: stationId });
  const requests = await Request.find({ station: stationId });
  const episodes = await Episode.find({ station: stationId }).sort({ airedAt: -1 }).limit(20);

  // Weekly hours per presenter (overnight shows counted with wrap).
  const hoursByPresenter = {};
  for (const s of shows) {
    const len = s.endMin > s.startMin ? s.endMin - s.startMin : (1440 - s.startMin) + s.endMin;
    hoursByPresenter[s.presenterName] = (hoursByPresenter[s.presenterName] || 0) + len / 60;
  }

  // Requests by hour of day, 0–23.
  const byHour = Array(24).fill(0);
  for (const r of requests) byHour[r.createdAt.getHours()] += 1;

  // Genre mix of queued + played requests.
  const genreMix = {};
  for (const r of requests) genreMix[r.genre] = (genreMix[r.genre] || 0) + 1;

  const played = requests.filter((r) => r.status === 'played').length;
  res.json({
    weeklyShows: shows.length,
    liveShows: shows.filter((s) => s.live).length,
    totalRequests: requests.length,
    queuedRequests: requests.filter((r) => r.status === 'queued').length,
    playedRequests: played,
    totalVotes: requests.reduce((n, r) => n + r.votes.length, 0),
    episodesLogged: episodes.length,
    hoursByPresenter: Object.entries(hoursByPresenter)
      .map(([name, hours]) => ({ name, hours: Math.round(hours * 10) / 10 }))
      .sort((a, b) => b.hours - a.hours),
    requestsByHour: byHour,
    genreMix: Object.entries(genreMix)
      .map(([genre, count]) => ({ genre, count }))
      .sort((a, b) => b.count - a.count),
    recentEpisodes: episodes
  });
});

module.exports = router;
