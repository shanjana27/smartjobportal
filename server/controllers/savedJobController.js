const SavedJob = require('../models/SavedJob');
const Job = require('../models/Job');
const { sendResponse } = require('../utils/helpers');

// @desc    Save a job
// @route   POST /api/saved-jobs
// @access  Private (worker)
const saveJob = async (req, res, next) => {
  try {
    const { jobId } = req.body;

    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });

    const existing = await SavedJob.findOne({ workerId: req.user._id, jobId });
    if (existing) return res.status(400).json({ success: false, message: 'Job already saved' });

    const saved = await SavedJob.create({ workerId: req.user._id, jobId });
    sendResponse(res, 201, saved, 'Job saved');
  } catch (error) {
    next(error);
  }
};

// @desc    Get worker's saved jobs
// @route   GET /api/saved-jobs/:workerId
// @access  Private (worker)
const getSavedJobs = async (req, res, next) => {
  try {
    const savedJobs = await SavedJob.find({ workerId: req.params.workerId })
      .populate({
        path: 'jobId',
        populate: { path: 'employerId', select: 'name email' },
      })
      .sort({ createdAt: -1 });

    sendResponse(res, 200, savedJobs);
  } catch (error) {
    next(error);
  }
};

// @desc    Remove saved job
// @route   DELETE /api/saved-jobs/:id
// @access  Private (worker)
const removeSavedJob = async (req, res, next) => {
  try {
    const saved = await SavedJob.findById(req.params.id);
    if (!saved) return res.status(404).json({ success: false, message: 'Saved job not found' });

    if (saved.workerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await saved.deleteOne();
    sendResponse(res, 200, null, 'Job removed from saved');
  } catch (error) {
    next(error);
  }
};

module.exports = { saveJob, getSavedJobs, removeSavedJob };
