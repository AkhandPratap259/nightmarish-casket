const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['adopter', 'shelter', 'admin'], default: 'adopter' },
  shelter: { type: mongoose.Schema.Types.ObjectId, ref: 'Shelter', default: null },
  phone: { type: String, default: '' },
  city: { type: String, default: '' }
}, { timestamps: true });

const shelterSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  address: { type: String, default: '' },
  phone: { type: String, default: '' },
  email: { type: String, default: '' },
  capacity: { type: Number, default: 40, min: 0 },
  about: { type: String, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
}, { timestamps: true });

const petSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  species: { type: String, enum: ['dog', 'cat', 'rabbit', 'bird', 'other'], required: true },
  breed: { type: String, default: 'Mixed', trim: true },
  ageMonths: { type: Number, required: true, min: 0 },
  size: { type: String, enum: ['small', 'medium', 'large'], required: true },
  sex: { type: String, enum: ['male', 'female'], required: true },
  energy: { type: Number, min: 1, max: 5, default: 3 }, // 1 calm — 5 very active
  experienceNeeded: { type: String, enum: ['none', 'some', 'experienced'], default: 'none' },
  temperament: { type: [String], default: [] },
  goodWithKids: { type: Boolean, default: false },
  goodWithCats: { type: Boolean, default: false },
  goodWithDogs: { type: Boolean, default: false },
  needsGarden: { type: Boolean, default: false },
  description: { type: String, default: '' },
  medical: {
    vaccinated: { type: Boolean, default: false },
    spayedNeutered: { type: Boolean, default: false },
    microchipped: { type: Boolean, default: false },
    notes: { type: String, default: '' }
  },
  status: { type: String, enum: ['available', 'pending', 'adopted', 'fostered'], default: 'available' },
  shelter: { type: mongoose.Schema.Types.ObjectId, ref: 'Shelter', required: true },
  adoptedAt: { type: Date, default: null },
  listedAt: { type: Date, default: Date.now }
}, { timestamps: true });

const auditSchema = new mongoose.Schema({
  from: { type: String, default: '' },
  to: { type: String, required: true },
  by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  note: { type: String, default: '' },
  at: { type: Date, default: Date.now }
}, { _id: false });

const applicationSchema = new mongoose.Schema({
  adopter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  pet: { type: mongoose.Schema.Types.ObjectId, ref: 'Pet', required: true },
  shelter: { type: mongoose.Schema.Types.ObjectId, ref: 'Shelter', required: true },
  status: {
    type: String,
    enum: ['submitted', 'screening', 'meet_greet', 'home_check', 'approved', 'adopted', 'rejected', 'withdrawn'],
    default: 'submitted'
  },
  message: { type: String, default: '' },
  matchScore: { type: Number, default: null },
  audit: { type: [auditSchema], default: [] }
}, { timestamps: true });

// One active application per adopter + pet. Terminal states (rejected /
// withdrawn / adopted) do not block a fresh application.
applicationSchema.index(
  { adopter: 1, pet: 1 },
  { unique: true, partialFilterExpression: { status: { $nin: ['rejected', 'withdrawn', 'adopted'] } } }
);

const fosterSchema = new mongoose.Schema({
  adopter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  pet: { type: mongoose.Schema.Types.ObjectId, ref: 'Pet', required: true },
  shelter: { type: mongoose.Schema.Types.ObjectId, ref: 'Shelter', required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'completed'], default: 'pending' },
  message: { type: String, default: '' }
}, { timestamps: true });

const favouriteSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  pet: { type: mongoose.Schema.Types.ObjectId, ref: 'Pet', required: true }
}, { timestamps: true });
favouriteSchema.index({ user: 1, pet: 1 }, { unique: true });

const matchProfileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  homeType: { type: String, enum: ['apartment', 'house_small', 'house_large', 'farm'], required: true },
  activityLevel: { type: Number, min: 1, max: 5, required: true },
  experience: { type: String, enum: ['none', 'some', 'experienced'], required: true },
  hoursAway: { type: String, enum: ['0_4', '4_8', '8_plus'], required: true },
  otherPets: { type: String, enum: ['none', 'dogs', 'cats', 'both'], default: 'none' },
  children: { type: String, enum: ['none', 'young', 'older'], default: 'none' },
  sizePref: { type: String, enum: ['small', 'medium', 'large', 'any'], default: 'any' },
  agePref: { type: String, enum: ['puppy', 'young', 'adult', 'senior', 'any'], default: 'any' },
  speciesPref: { type: String, enum: ['dog', 'cat', 'rabbit', 'bird', 'any'], default: 'any' }
}, { timestamps: true });

module.exports = {
  User: mongoose.model('User', userSchema),
  Shelter: mongoose.model('Shelter', shelterSchema),
  Pet: mongoose.model('Pet', petSchema),
  Application: mongoose.model('Application', applicationSchema),
  FosterRequest: mongoose.model('FosterRequest', fosterSchema),
  Favourite: mongoose.model('Favourite', favouriteSchema),
  MatchProfile: mongoose.model('MatchProfile', matchProfileSchema)
};
