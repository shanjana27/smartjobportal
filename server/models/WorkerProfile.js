const mongoose = require('mongoose');

const workerProfileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },
  skills: [{ type: String, trim: true }],
  location: { type: String, trim: true, default: '' },
  availability: {
    type: String,
    enum: ['Available Today', 'Available Tomorrow', 'Not Available'],
    default: 'Available Today',
  },
  expectedWage: { type: Number, default: 0 },
  experience: { type: String, default: '' },
  bio: { type: String, default: '' },
  portfolioImages: [{ url: String, name: String }],
  verified: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('WorkerProfile', workerProfileSchema);
