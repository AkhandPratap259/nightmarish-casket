// Causes and volunteer skills for Kindred. Colours are the earth-tone
// palette of the Organic nature theme; each cause also drives one leaf
// of the community tree on the landing page.
const CAUSES = [
  { key: 'Environment', colour: '#4a7c3a', blurb: 'Parks, rivers, trees and clean streets.' },
  { key: 'Education', colour: '#c98a2e', blurb: 'Tutoring, reading rooms and exam help.' },
  { key: 'Health', colour: '#b4552d', blurb: 'Clinics, blood drives and wellbeing walks.' },
  { key: 'Food', colour: '#7a6a2f', blurb: 'Community kitchens and food rescue.' },
  { key: 'Animals', colour: '#5d6e4a', blurb: 'Shelters, rescues and wildlife care.' },
  { key: 'Community', colour: '#8a5a3b', blurb: 'Festivals, elders and neighbourhood care.' }
];

const SKILLS = [
  'Teaching', 'First aid', 'Cooking', 'Gardening', 'Driving', 'Organising',
  'Fundraising', 'Photography', 'Animal care', 'Mentoring', 'Cleaning',
  'Tech help', 'Translation', 'Event setup', 'Counselling', 'Sports coaching'
];

// Attendance reliability: attended / (attended + no-show). A volunteer
// with no completed shifts yet scores neutral (0.75) so newcomers are
// not punished for having no history.
function reliabilityScore(user) {
  const total = (user.shiftsAttended || 0) + (user.shiftsNoShow || 0);
  if (!total) return 0.75;
  return user.shiftsAttended / total;
}

module.exports = { CAUSES, SKILLS, reliabilityScore };
