// All landing copy lives here; components only render this data.
// No invented statistics, testimonials, users or prices anywhere.

export const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

export const GROUP_COLOURS = {
  'O-': '#e5484d', 'O+': '#f76b15', 'A-': '#d6409f', 'A+': '#e5484d',
  'B-': '#0090ff', 'B+': '#12a594', 'AB-': '#8e4ec6', 'AB+': '#f5a524'
};

export const hero = {
  eyebrow: 'Volunteer donors · Hospitals · Blood banks',
  titleA: 'One drop.',
  titleB: 'One life.',
  lead: 'LifeDrop matches urgent blood requests with eligible donors in the same city, checks compatibility before anyone travels, and keeps every unit’s expiry in sight.',
  primaryCta: 'See urgent requests',
  secondaryCta: 'Check my eligibility'
};

export const howItWorks = [
  { step: '1', title: 'A hospital posts a request', text: 'Blood group, units needed, urgency and the date it is needed by.' },
  { step: '2', title: 'LifeDrop finds compatible donors', text: 'The ABO/Rh engine lists only donor groups that can give — then filters by city and eligibility.' },
  { step: '3', title: 'Eligibility is checked', text: 'Age, weight, haemoglobin and the 56-day gap since the last donation are verified before booking.' },
  { step: '4', title: 'Donation becomes a tracked unit', text: 'A completed donation enters inventory with a 42-day shelf life and an expiry alert.' }
];

export const features = [
  { title: 'Compatibility engine', text: 'Full ABO/Rh matrix on the server. A request for AB− only ever shows donors who can actually give to AB−.' },
  { title: 'Eligibility, honestly checked', text: '56-day rule, age 18+, weight 50 kg+, haemoglobin 12.5+. Your next eligible date is shown, not guessed.' },
  { title: 'Expiry-aware inventory', text: 'Every unit carries a 42-day shelf life. Units auto-expire and low-stock groups raise an alert.' },
  { title: 'Live urgency board', text: 'Critical requests age in the open and escalate visibly, so the oldest urgent need is never buried.' },
  { title: 'Camps & appointments', text: 'Find a donation camp near you, book a slot, and confirm it with a deliberate hold — no accidental taps.' },
  { title: 'Real analytics', text: 'Units by blood group, donations per month and fulfilment rate — all computed from live data.' }
];

export const faq = [
  { q: 'How often can I donate blood?', a: 'Whole-blood donors wait at least 56 days between donations. LifeDrop enforces this and shows your next eligible date.' },
  { q: 'Who can receive my blood?', a: 'It depends on your ABO/Rh group. O− can give to everyone; AB+ can receive from everyone. Use the compatibility map on this page to explore.' },
  { q: 'How long does donated blood last?', a: 'A unit has a 42-day shelf life from collection. LifeDrop tracks expiry per unit and flags stock that is running low or close to expiry.' }
];

export const SAMPLE_NOTE = 'Sample data — seeded demo donors, requests, units and camps for trying the app.';
