const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  trustScore: { type: Number, default: 5.0 },
  verified: { type: Boolean, default: false },
  bio: { type: String, default: '' },
  location: { type: String, default: '' },
  profilePicture: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);