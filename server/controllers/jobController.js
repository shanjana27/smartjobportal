const Job = require('../models/Job');
const Application = require('../models/Application');
const WorkerProfile = require('../models/WorkerProfile');
const { sendResponse, createNotification } = require('../utils/helpers');

// @desc    Post a job
// @route   POST /api/jobs
// @access  Private (employer)
const createJob = async (req, res, next) => {
  try {
    const { jobTitle, description, requiredSkills, category, location, wage, workDate, workersNeeded, urgent } = req.body;
    console.log('💼 CREATE JOB attempt by', req.user?.email, 'data:', { jobTitle, location, wage, workDate: workDate?.toString(), workersNeeded });

    const job = await Job.create({
      employerId: req.user._id,
      jobTitle,
      description,
      requiredSkills: Array.isArray(requiredSkills)
        ? requiredSkills
        : requiredSkills?.split(',').map(s => s.trim()).filter(Boolean),
      category,
      location,
      wage,
      workDate,
      workersNeeded,
      urgent: urgent || false,
    });

    sendResponse(res, 201, job, 'Job posted successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Get all jobs with filters
// @route   GET /api/jobs?location=&skill=&category=&minWage=&maxWage=&search=
// @access  Private
const getJobs = async (req, res, next) => {
  try {
    const { location, skill, category, minWage, maxWage, search, page = 1, limit = 20 } = req.query;

    const query = { status: 'open' };

    if (location) query.location = { $regex: location, $options: 'i' };
    if (category) query.category = category;
    if (skill) query.requiredSkills = { $elemMatch: { $regex: skill, $options: 'i' } };
    if (minWage || maxWage) {
      query.wage = {};
      if (minWage) query.wage.$gte = Number(minWage);
      if (maxWage) query.wage.$lte = Number(maxWage);
    }
    if (search) {
      query.$or = [
        { jobTitle: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Job.countDocuments(query);
    const jobs = await Job.find(query)
      .populate('employerId', 'name email')
      .sort({ urgent: -1, createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    sendResponse(res, 200, { jobs, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

// @desc    Get recommended jobs for a worker
// @route   GET /api/jobs/recommended/:workerId
// @access  Private (worker)
const getRecommendedJobs = async (req, res, next) => {
  try {
    const profile = await WorkerProfile.findOne({ userId: req.params.workerId });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Worker profile not found' });
    }

    const jobs = await Job.find({ status: 'open' }).populate('employerId', 'name email');

    const scored = jobs.map(job => {
      let score = 0;
      const workerSkills = profile.skills.map(s => s.toLowerCase());
      const jobSkills = job.requiredSkills.map(s => s.toLowerCase());

      const skillMatches = workerSkills.filter(ws =>
        jobSkills.some(js => js.includes(ws) || ws.includes(js))
      ).length;
      score += skillMatches * 3;

      if (profile.location && job.location.toLowerCase().includes(profile.location.toLowerCase())) {
        score += 2;
      }

      if (profile.expectedWage > 0 && job.wage >= profile.expectedWage * 0.8) {
        score += 1;
      }

      return { ...job.toObject(), matchScore: score };
    });

    const recommended = scored
      .filter(j => j.matchScore > 0)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 10);

    sendResponse(res, 200, recommended);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single job
// @route   GET /api/jobs/:id
// @access  Private
const getJobById = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id).populate('employerId', 'name email phone');
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }
    sendResponse(res, 200, job);
  } catch (error) {
    next(error);
  }
};

// @desc    Get jobs by employer
// @route   GET /api/jobs/employer/:employerId
// @access  Private
const getJobsByEmployer = async (req, res, next) => {
  try {
    const jobs = await Job.find({ employerId: req.params.employerId }).sort({ createdAt: -1 });
    sendResponse(res, 200, jobs);
  } catch (error) {
    next(error);
  }
};

// @desc    Update job
// @route   PUT /api/jobs/:id
// @access  Private (employer)
const updateJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });

    if (job.employerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this job' });
    }

    if (req.body.requiredSkills && !Array.isArray(req.body.requiredSkills)) {
      req.body.requiredSkills = req.body.requiredSkills.split(',').map(s => s.trim()).filter(Boolean);
    }

    const updated = await Job.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    sendResponse(res, 200, updated, 'Job updated');
  } catch (error) {
    next(error);
  }
};

// @desc    Delete job
// @route   DELETE /api/jobs/:id
// @access  Private (employer)
const deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });

    if (job.employerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this job' });
    }

    await job.deleteOne();
    sendResponse(res, 200, null, 'Job deleted');
  } catch (error) {
    next(error);
  }
};

// @desc    Mark job as completed
// @route   PUT /api/jobs/:id/complete
// @access  Private (employer)
const completeJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });

    if (job.employerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    job.status = 'completed';
    await job.save();

    // Update accepted applications to completed and notify workers
    const acceptedApps = await Application.find({ jobId: job._id, status: 'accepted' });
    for (const app of acceptedApps) {
      app.status = 'completed';
      await app.save();
      await createNotification(app.workerId, 'job_complete', `Job "${job.jobTitle}" has been marked as completed!`, job._id);
    }

    sendResponse(res, 200, job, 'Job marked as completed');
  } catch (error) {
    next(error);
  }
};

module.exports = { createJob, getJobs, getRecommendedJobs, getJobById, getJobsByEmployer, updateJob, deleteJob, completeJob };
