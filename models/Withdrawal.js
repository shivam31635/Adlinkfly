const mongoose = require('mongoose');

const withdrawalSchema = new mongoose.Schema({
  user:           { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount:         { type: Number, required: true },
  method:         { type: String, required: true },
  accountDetails: { type: String, required: true },
  status:         { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  note:           { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('Withdrawal', withdrawalSchema);
