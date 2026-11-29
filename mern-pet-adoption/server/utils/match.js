// Compatibility match-score engine.
// Weighted, explained score (0–100) between a lifestyle quiz profile and a
// pet. Every factor is scored independently and returned as a breakdown so
// the adopter can see exactly why a pet matches (or does not).
// Weights sum to 100: size 20, age 15, activity/energy 20, experience 15,
// home type 10, other pets 10, children 10.

function ageBand(ageMonths) {
  if (ageMonths < 12) return 'puppy';
  if (ageMonths < 36) return 'young';
  if (ageMonths < 96) return 'adult';
  return 'senior';
}

function scorePet(profile, pet) {
  const factors = [];
  let total = 0;

  // Size preference — 20
  let size = 0;
  if (profile.sizePref === 'any') size = 20;
  else if (profile.sizePref === pet.size) size = 20;
  else if (
    (profile.sizePref === 'medium' && pet.size === 'small') ||
    (profile.sizePref === 'large' && pet.size === 'medium')
  ) size = 10;
  factors.push({ key: 'size', label: 'Size preference', score: size, max: 20, note: profile.sizePref === 'any' ? 'Any size suits you' : `You prefer ${profile.sizePref}; this pet is ${pet.size}` });
  total += size;

  // Age preference — 15
  const band = ageBand(pet.ageMonths);
  let age = 0;
  if (profile.agePref === 'any') age = 15;
  else if (profile.agePref === band) age = 15;
  else if ((profile.agePref === 'young' && band === 'puppy') || (profile.agePref === 'adult' && band === 'young')) age = 8;
  factors.push({ key: 'age', label: 'Age preference', score: age, max: 15, note: `This pet is ${band} (${Math.floor(pet.ageMonths / 12)}y ${pet.ageMonths % 12}m)` });
  total += age;

  // Activity vs energy — 20 (closer energy levels score higher)
  const diff = Math.abs(profile.activityLevel - pet.energy);
  const activity = [20, 16, 10, 4, 0][diff];
  factors.push({ key: 'activity', label: 'Activity match', score: activity, max: 20, note: `Your activity ${profile.activityLevel}/5 vs this pet's energy ${pet.energy}/5` });
  total += activity;

  // Experience vs needs — 15
  const rank = { none: 0, some: 1, experienced: 2 };
  let exp = 0;
  if (rank[profile.experience] >= rank[pet.experienceNeeded]) exp = 15;
  else if (rank[profile.experience] + 1 === rank[pet.experienceNeeded]) exp = 7;
  factors.push({ key: 'experience', label: 'Experience fit', score: exp, max: 15, note: `This pet needs ${pet.experienceNeeded} experience; you have ${profile.experience}` });
  total += exp;

  // Home type — 10 (large pets and garden-needing pets score lower in flats)
  let home = 10;
  let homeNote = 'Your home suits this pet';
  if (profile.homeType === 'apartment' && pet.size === 'large') { home = 3; homeNote = 'A large pet in an apartment needs extra exercise'; }
  else if (profile.homeType === 'apartment' && pet.needsGarden) { home = 4; homeNote = 'This pet really needs a garden'; }
  else if (profile.homeType === 'apartment' && pet.size === 'medium') { home = 7; homeNote = 'A medium pet can work in an apartment with regular walks'; }
  else if (profile.hoursAway === '8_plus' && pet.energy >= 4) { home = 6; homeNote = 'Long hours away are hard for a high-energy pet'; }
  factors.push({ key: 'home', label: 'Home & routine', score: home, max: 10, note: homeNote });
  total += home;

  // Other pets — 10
  let pets = 10;
  let petsNote = 'No other-pet concerns';
  if (profile.otherPets === 'dogs' && !pet.goodWithDogs) { pets = 2; petsNote = 'This pet is not good with dogs'; }
  else if (profile.otherPets === 'cats' && !pet.goodWithCats) { pets = 2; petsNote = 'This pet is not good with cats'; }
  else if (profile.otherPets === 'both' && (!pet.goodWithDogs || !pet.goodWithCats)) { pets = 3; petsNote = 'This pet is not comfortable with all your pets'; }
  else if (profile.otherPets !== 'none') { petsNote = 'Gets along with your other pets'; }
  factors.push({ key: 'otherPets', label: 'Other pets', score: pets, max: 10, note: petsNote });
  total += pets;

  // Children — 10
  let kids = 10;
  let kidsNote = 'No child-safety concerns';
  if (profile.children === 'young' && !pet.goodWithKids) { kids = 2; kidsNote = 'Not recommended around young children'; }
  else if (profile.children === 'older' && !pet.goodWithKids) { kids = 6; kidsNote = 'Supervised introductions advised with older children'; }
  else if (profile.children !== 'none') { kidsNote = 'Good with children'; }
  factors.push({ key: 'children', label: 'Children', score: kids, max: 10, note: kidsNote });
  total += kids;

  return { score: total, factors };
}

module.exports = { scorePet, ageBand };
