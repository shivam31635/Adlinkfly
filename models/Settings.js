const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  siteName:       { type: String, default: 'AdLinkFly' },
  siteUrl:        { type: String, default: 'http://localhost:3000' },
  cpmRate:        { type: Number, default: 0.40 },
  minWithdrawal:  { type: Number, default: 5 },
  referralRate:   { type: Number, default: 20 },
  adScript:       { type: String, default: '' },
  announcement:   { type: String, default: '' },
  maintenanceMode:{ type: Boolean, default: false },
});

// Singleton pattern
settingsSchema.statics.getSettings = async function() {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({});
  }
  return settings;
};

module.exports = mongoose.model('Settings', settingsSchema);
