const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  employerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  jobTitle: {
    type: String,
    required: [true, 'Job title is required'],
    trim: true,
  },
  description: {
    type: String,
    required: [true, 'Job description is required'],
  },
  requiredSkills: [{ type: String, trim: true }],
  category: {
    type: String,
    enum: ['Construction', 'Plumbing', 'Electrical', 'Painting', 'Carpentry', 'Cleaning', 'Driving', 'Gardening', 'Other'],
    default: 'Other',
  },
  location: {
    type: String,
    required: [true, 'Location is required'],
    trim: true,
  },
  wage: {
    type: Number,
    required: [true, 'Wage is required'],
    min: [0, 'Wage cannot be negative'],
  },
  workDate: {
    type: Date,
    required: [true, 'Work date is required'],
  },
  workersNeeded: {
    type: Number,
    required: [true, 'Number of workers needed is required'],
    min: [1, 'At least 1 worker is needed'],
    default: 1,
  },
  status: {
    type: String,
    enum: ['open', 'closed', 'completed'],
    default: 'open',
  },
  urgent: {
    type: Boolean,
    default: false,
  },
}, { timestamps: true });

// Text index for search
jobSchema.index({ jobTitle: 'text', description: 'text', location: 'text' });

module.exports = mongoose.model('Job', jobSchema);
