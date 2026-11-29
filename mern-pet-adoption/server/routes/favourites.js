const express = require('express');
const { Favourite, Pet } = require('../models/models');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  const favs = await Favourite.find({ user: req.user.id }).populate('pet');
  return res.json(favs.map((f) => f.pet).filter(Boolean));
});

router.post('/:petId', auth, async (req, res) => {
  const pet = await Pet.findById(req.params.petId);
  if (!pet) return res.status(404).json({ message: 'Pet not found' });
  await Favourite.updateOne({ user: req.user.id, pet: pet._id }, { $setOnInsert: { user: req.user.id, pet: pet._id } }, { upsert: true });
  return res.status(201).json({ favourited: true });
});

router.delete('/:petId', auth, async (req, res) => {
  await Favourite.deleteOne({ user: req.user.id, pet: req.params.petId });
  return res.json({ favourited: false });
});

module.exports = router;
