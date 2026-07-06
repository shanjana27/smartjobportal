const mongoose = require('mongoose');

const favoriteWorkerSchema = new mongoose.Schema({
  employerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  workerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  note: { type: String, default: '' },
}, { timestamps: true });

favoriteWorkerSchema.index({ employerId: 1, workerId: 1 }, { unique: true });

module.exports = mongoose.model('FavoriteWorker', favoriteWorkerSchema);
