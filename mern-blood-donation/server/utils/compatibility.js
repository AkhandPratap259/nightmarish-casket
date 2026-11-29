// LifeDrop compatibility + eligibility engine (server-side, single source of truth).
// ABO/Rh rules: O- is the universal donor, AB+ the universal recipient.
// Rh-negative recipients can only receive Rh-negative blood.

const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

// donor group -> recipient groups it can give to
const DONOR_TO_RECIPIENTS = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+']
};

function compatibleDonorGroups(recipientGroup) {
  if (!BLOOD_GROUPS.includes(recipientGroup)) return [];
  return BLOOD_GROUPS.filter((g) => DONOR_TO_RECIPIENTS[g].includes(recipientGroup));
}

function compatibleRecipientGroups(donorGroup) {
  return DONOR_TO_RECIPIENTS[donorGroup] || [];
}

function canDonateTo(donorGroup, recipientGroup) {
  return (DONOR_TO_RECIPIENTS[donorGroup] || []).includes(recipientGroup);
}

const MIN_DONATION_INTERVAL_DAYS = 56;
const MIN_AGE = 18;
const MIN_WEIGHT_KG = 50;
const MIN_HAEMOGLOBIN = 12.5;
const UNIT_SHELF_LIFE_DAYS = 42;

function ageOn(dateOfBirth, on = new Date()) {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  let age = on.getFullYear() - dob.getFullYear();
  const m = on.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && on.getDate() < dob.getDate())) age -= 1;
  return age;
}

function daysSince(date) {
  if (!date) return null;
  return Math.floor((Date.now() - new Date(date).getTime()) / 86400000);
}

/**
 * Eligibility check for a donor user object.
 * Returns { eligible, reasons[], nextEligibleDate, daysRemaining, age }.
 * A donor is eligible only when every recorded rule passes.
 */
function checkEligibility(donor, on = new Date()) {
  const reasons = [];
  const age = ageOn(donor.dateOfBirth, on);
  if (age === null) reasons.push('Date of birth not recorded');
  else if (age < MIN_AGE) reasons.push(`Must be at least ${MIN_AGE} years old (currently ${age})`);
  if (donor.weightKg != null && donor.weightKg < MIN_WEIGHT_KG) {
    reasons.push(`Weight must be at least ${MIN_WEIGHT_KG} kg (currently ${donor.weightKg} kg)`);
  }
  if (donor.haemoglobin != null && donor.haemoglobin < MIN_HAEMOGLOBIN) {
    reasons.push(`Haemoglobin must be at least ${MIN_HAEMOGLOBIN} g/dL (currently ${donor.haemoglobin})`);
  }
  let nextEligibleDate = null;
  let daysRemaining = 0;
  if (donor.lastDonationDate) {
    const last = new Date(donor.lastDonationDate);
    nextEligibleDate = new Date(last.getTime() + MIN_DONATION_INTERVAL_DAYS * 86400000);
    daysRemaining = Math.max(0, Math.ceil((nextEligibleDate - on) / 86400000));
    if (daysRemaining > 0) {
      reasons.push(`Last donation was ${daysSince(donor.lastDonationDate)} days ago — wait ${daysRemaining} more day(s) (56-day rule)`);
    }
  }
  if (donor.isAvailable === false) reasons.push('Donor is marked unavailable');
  return { eligible: reasons.length === 0, reasons, nextEligibleDate, daysRemaining, age };
}

function expiryDateFor(collectedDate) {
  return new Date(new Date(collectedDate).getTime() + UNIT_SHELF_LIFE_DAYS * 86400000);
}

module.exports = {
  BLOOD_GROUPS,
  DONOR_TO_RECIPIENTS,
  compatibleDonorGroups,
  compatibleRecipientGroups,
  canDonateTo,
  checkEligibility,
  ageOn,
  daysSince,
  expiryDateFor,
  MIN_DONATION_INTERVAL_DAYS,
  MIN_AGE,
  MIN_WEIGHT_KG,
  MIN_HAEMOGLOBIN,
  UNIT_SHELF_LIFE_DAYS
};
