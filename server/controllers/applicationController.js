const Application = require('../models/Application');
const Job = require('../models/Job');
const { sendResponse, createNotification } = require('../utils/helpers');

// @desc    Worker applies for a job
// @route   POST /api/applications/apply
// @access  Private (worker)
const applyForJob = async (req, res, next) => {
  try {
    const { jobId, proposedWage, coverNote } = req.body;
    console.log('📄 APPLY JOB attempt by', req.user?.email, 'jobId:', jobId);

    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
    if (job.status !== 'open') return res.status(400).json({ success: false, message: 'This job is no longer accepting applications' });

    const existing = await Application.findOne({ jobId, workerId: req.user._id });
    if (existing) return res.status(400).json({ success: false, message: 'You have already applied for this job' });

    const application = await Application.create({
      jobId,
      workerId: req.user._id,
      proposedWage: proposedWage || job.wage,
      coverNote: coverNote || '',
    });

    await createNotification(
      job.employerId,
      'application',
      `${req.user.name} applied for "${job.jobTitle}"`,
      job._id
    );

    const populated = await Application.findById(application._id)
      .populate('jobId', 'jobTitle location wage workDate')
      .populate('workerId', 'name email phone');

    sendResponse(res, 201, populated, 'Application submitted successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Get worker's applications
// @route   GET /api/applications/worker/:workerId
// @access  Private (worker)
const getWorkerApplications = async (req, res, next) => {
  try {
    const applications = await Application.find({ workerId: req.params.workerId })
      .populate('jobId', 'jobTitle location wage workDate status employerId')
      .sort({ createdAt: -1 });

    sendResponse(res, 200, applications);
  } catch (error) {
    next(error);
  }
};

// @desc    Get applications for a job (employer)
// @route   GET /api/applications/job/:jobId
// @access  Private (employer)
const getJobApplications = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });

    if (job.employerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const applications = await Application.find({ jobId: req.params.jobId })
      .populate('workerId', 'name email phone')
      .sort({ createdAt: -1 });

    sendResponse(res, 200, applications);
  } catch (error) {
    next(error);
  }
};

// @desc    Accept or reject application
// @route   PUT /api/applications/:id/status
// @access  Private (employer)
const updateApplicationStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be accepted or rejected' });
    }

    const application = await Application.findById(req.params.id).populate('jobId');
    if (!application) return res.status(404).json({ success: false, message: 'Application not found' });

    if (application.jobId.employerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    application.status = status;
    await application.save();

    await createNotification(
      application.workerId,
      'status_update',
      `Your application for "${application.jobId.jobTitle}" was ${status}.`,
      application.jobId._id
    );

    sendResponse(res, 200, application, `Application ${status}`);
  } catch (error) {
    next(error);
  }
};

// @desc    Mark application as completed
// @route   PUT /api/applications/:id/complete
// @access  Private (employer)
const markApplicationComplete = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id).populate('jobId');
    if (!application) return res.status(404).json({ success: false, message: 'Application not found' });

    if (application.jobId.employerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (application.status !== 'accepted') {
      return res.status(400).json({ success: false, message: 'Only accepted applications can be marked complete' });
    }

    application.status = 'completed';
    await application.save();

    await createNotification(
      application.workerId,
      'status_update',
      `Your work on "${application.jobId.jobTitle}" has been marked as completed!`,
      application.jobId._id
    );

    sendResponse(res, 200, application, 'Application marked as completed');
  } catch (error) {
    next(error);
  }
};

module.exports = { applyForJob, getWorkerApplications, getJobApplications, updateApplicationStatus, markApplicationComplete };
