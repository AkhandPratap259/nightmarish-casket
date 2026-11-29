const bcrypt = require('bcryptjs');
const { User, Shelter, Pet } = require('./models/models');

// Demo / seed data only. The shelters, pets and accounts below are
// illustrative sample data for local development, not real organisations
// or real animals.
async function seed() {
  const existing = await User.countDocuments();
  if (existing > 0) return false;

  const hash = await bcrypt.hash('PawHaven123!', 10);

  const shelterA = await Shelter.create({
    name: 'Golden Paws Shelter', city: 'Azamgarh', address: '12 Rose Lane, Azamgarh',
    phone: '98765 43210', email: 'hello@goldenpaws.example',
    capacity: 40, about: 'A small community shelter caring for rescued dogs and cats.'
  });
  const shelterB = await Shelter.create({
    name: 'Whisker Haven Rescue', city: 'Lucknow', address: '7 Mango Grove, Lucknow',
    phone: '98765 12345', email: 'hello@whiskerhaven.example',
    capacity: 30, about: 'A foster-first rescue for cats, rabbits and small birds.'
  });

  await User.create({ name: 'Demo Adopter', email: 'demo-adopter@pawhaven.example', passwordHash: hash, role: 'adopter', city: 'Azamgarh' });
  await User.create({ name: 'Demo Shelter', email: 'demo-shelter@pawhaven.example', passwordHash: hash, role: 'shelter', shelter: shelterA._id, city: 'Azamgarh' });
  await User.create({ name: 'Demo Admin', email: 'demo-admin@pawhaven.example', passwordHash: hash, role: 'admin', city: 'Azamgarh' });

  const pets = [
    { name: 'Bruno', species: 'dog', breed: 'Indie', ageMonths: 18, size: 'medium', sex: 'male', energy: 4, experienceNeeded: 'some', temperament: ['playful', 'loyal', 'gentle'], goodWithKids: true, goodWithCats: false, goodWithDogs: true, needsGarden: false, description: 'A cheerful Indie who loves morning walks and belly rubs.', medical: { vaccinated: true, spayedNeutered: true, microchipped: true, notes: 'Fully vaccinated, healthy.' }, shelter: shelterA._id },
    { name: 'Milo', species: 'cat', breed: 'Domestic Shorthair', ageMonths: 8, size: 'small', sex: 'male', energy: 3, experienceNeeded: 'none', temperament: ['curious', 'calm'], goodWithKids: true, goodWithCats: true, goodWithDogs: false, needsGarden: false, description: 'A curious kitten who follows sunbeams around the house.', medical: { vaccinated: true, spayedNeutered: false, microchipped: false, notes: 'First vaccinations done.' }, shelter: shelterB._id },
    { name: 'Ruby', species: 'dog', breed: 'Labrador Mix', ageMonths: 60, size: 'large', sex: 'female', energy: 3, experienceNeeded: 'none', temperament: ['gentle', 'loyal'], goodWithKids: true, goodWithCats: true, goodWithDogs: true, needsGarden: true, description: 'A calm senior lady who is happiest with a garden and a soft bed.', medical: { vaccinated: true, spayedNeutered: true, microchipped: true, notes: 'Mild arthritis — needs a joint supplement.' }, shelter: shelterA._id },
    { name: 'Coco', species: 'rabbit', breed: 'Holland Lop', ageMonths: 10, size: 'small', sex: 'female', energy: 2, experienceNeeded: 'some', temperament: ['calm', 'shy'], goodWithKids: false, goodWithCats: false, goodWithDogs: false, needsGarden: false, description: 'A soft, shy lop who loves fresh greens and quiet corners.', medical: { vaccinated: false, spayedNeutered: true, microchipped: false, notes: 'Indoor rabbit, litter trained.' }, shelter: shelterB._id },
    { name: 'Simba', species: 'cat', breed: 'Persian Mix', ageMonths: 30, size: 'medium', sex: 'male', energy: 2, experienceNeeded: 'some', temperament: ['calm', 'independent'], goodWithKids: false, goodWithCats: true, goodWithDogs: false, needsGarden: false, description: 'A dignified, independent cat who likes laps on his own terms.', medical: { vaccinated: true, spayedNeutered: true, microchipped: true, notes: 'Needs regular grooming.' }, shelter: shelterB._id },
    { name: 'Rocky', species: 'dog', breed: 'German Shepherd Mix', ageMonths: 24, size: 'large', sex: 'male', energy: 5, experienceNeeded: 'experienced', temperament: ['playful', 'protective'], goodWithKids: false, goodWithCats: false, goodWithDogs: true, needsGarden: true, description: 'A high-energy, protective boy who needs an experienced handler and space to run.', medical: { vaccinated: true, spayedNeutered: true, microchipped: true, notes: 'Healthy, high energy.' }, shelter: shelterA._id },
    { name: 'Luna', species: 'cat', breed: 'Domestic Shorthair', ageMonths: 4, size: 'small', sex: 'female', energy: 4, experienceNeeded: 'none', temperament: ['playful', 'curious'], goodWithKids: true, goodWithCats: true, goodWithDogs: true, needsGarden: false, description: 'A tiny whirlwind of a kitten who plays hard and naps harder.', medical: { vaccinated: true, spayedNeutered: false, microchipped: false, notes: 'Too young to spay yet.' }, shelter: shelterB._id },
    { name: 'Daisy', species: 'dog', breed: 'Beagle Mix', ageMonths: 42, size: 'medium', sex: 'female', energy: 3, experienceNeeded: 'none', temperament: ['gentle', 'playful'], goodWithKids: true, goodWithCats: true, goodWithDogs: true, needsGarden: false, description: 'A gentle, food-motivated beagle who follows her nose everywhere.', medical: { vaccinated: true, spayedNeutered: true, microchipped: true, notes: 'Healthy.' }, shelter: shelterA._id },
    { name: 'Kiwi', species: 'bird', breed: 'Budgerigar', ageMonths: 14, size: 'small', sex: 'female', energy: 3, experienceNeeded: 'none', temperament: ['curious', 'playful'], goodWithKids: true, goodWithCats: false, goodWithDogs: false, needsGarden: false, description: 'A chatty budgie who is learning to whistle tunes.', medical: { vaccinated: false, spayedNeutered: false, microchipped: false, notes: 'Healthy, wings clipped for safety.' }, shelter: shelterB._id },
    { name: 'Max', species: 'dog', breed: 'Indie', ageMonths: 120, size: 'medium', sex: 'male', energy: 1, experienceNeeded: 'none', temperament: ['calm', 'loyal', 'gentle'], goodWithKids: true, goodWithCats: true, goodWithDogs: true, needsGarden: false, description: 'A slow, sweet senior who asks for nothing but a warm spot and company.', medical: { vaccinated: true, spayedNeutered: true, microchipped: true, notes: 'Senior care — soft food, short walks.' }, shelter: shelterA._id }
  ];
  await Pet.insertMany(pets);
  return true;
}

module.exports = { seed };
