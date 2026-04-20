const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const userSchema = new mongoose.Schema({
  username:         { type: String, required: true, unique: true, trim: true },
  email:            { type: String, required: true, unique: true, lowercase: true },
  password:         { type: String, required: true },
  apiToken:         { type: String, unique: true },
  balance:          { type: Number, default: 0 },
  totalEarnings:    { type: Number, default: 0 },
  referralCode:     { type: String, unique: true },
  referredBy:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  referralEarnings: { type: Number, default: 0 },
  isAdmin:          { type: Boolean, default: false },
  isActive:         { type: Boolean, default: true },
  withdrawalMethod: { type: String, default: '' },
  withdrawalAccount:{ type: String, default: '' },
}, { timestamps: true });

userSchema.pre('save', async function(next) {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  if (!this.apiToken) {
    this.apiToken = crypto.randomBytes(20).toString('hex');
  }
  if (!this.referralCode) {
    this.referralCode = crypto.randomBytes(5).toString('hex');
  }
  next();
});

userSchema.methods.comparePassword = function(password) {
  return bcrypt.compare(password, this.password);
};

module.exports = mongoose.model('User', userSchema);
