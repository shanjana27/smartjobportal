const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  reviewerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  receiverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true,
  },
  rating: {
    type: Number,
    required: [true, 'Rating is required'],
    min: 1,
    max: 5,
  },
  categories: {
    punctuality: { type: Number, min: 1, max: 5, default: 5 },
    quality:     { type: Number, min: 1, max: 5, default: 5 },
    attitude:    { type: Number, min: 1, max: 5, default: 5 },
    reliability: { type: Number, min: 1, max: 5, default: 5 },
  },
  feedbackTags: [{ type: String }],
  wouldRehire: { type: Boolean, default: true },
  comment: { type: String, default: '' },
  type: {
    type: String,
    enum: ['employer-to-worker', 'worker-to-employer'],
    required: true,
  },
}, { timestamps: true });

// One review per reviewer per job
reviewSchema.index({ reviewerId: 1, jobId: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
