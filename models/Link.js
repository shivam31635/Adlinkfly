const mongoose = require('mongoose');

const linkSchema = new mongoose.Schema({
  user:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  originalUrl: { type: String, required: true },
  shortCode:   { type: String, required: true, unique: true },
  title:       { type: String, default: '' },
  totalViews:  { type: Number, default: 0 },
  earnings:    { type: Number, default: 0 },
  isActive:    { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Link', linkSchema);
