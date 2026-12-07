const mongoose = require('mongoose');
const teamSchema = new mongoose.Schema({
  game: { type: mongoose.Schema.Types.ObjectId, ref: 'Game', required: true },
  name: { type: String, required: true, trim: true },
  colour: { type: String, enum: ['red', 'blue'], required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  lineup: [{
    player: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    position: { type: String, required: true }
  }]
}, { timestamps: true });
module.exports = mongoose.model('Team', teamSchema);
