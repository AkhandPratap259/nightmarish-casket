const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, enum: ['observer', 'admin'], default: 'observer' },
  latitude: { type: Number, default: 28.6 },
  experienceLevel: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' }
}, { timestamps: true });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});
userSchema.methods.comparePassword = function (pw) { return bcrypt.compare(pw, this.password); };
userSchema.methods.toPublic = function () {
  const o = this.toObject(); delete o.password; return o;
};
module.exports = mongoose.model('User', userSchema);
