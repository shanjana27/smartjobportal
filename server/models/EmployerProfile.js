const mongoose = require('mongoose');

const employerProfileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },
  companyName: { type: String, trim: true, default: '' },
  contactNumber: { type: String, trim: true, default: '' },
  location: { type: String, trim: true, default: '' },
  companyDescription: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('EmployerProfile', employerProfileSchema);
