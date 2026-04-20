const mongoose = require('mongoose');

const clickSchema = new mongoose.Schema({
  link:     { type: mongoose.Schema.Types.ObjectId, ref: 'Link', required: true },
  user:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  ip:       { type: String, default: '' },
  country:  { type: String, default: 'Unknown' },
  earnings: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('Click', clickSchema);
