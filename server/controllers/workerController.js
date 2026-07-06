const WorkerProfile = require('../models/WorkerProfile');
const Application = require('../models/Application');
const Job = require('../models/Job');
const { sendResponse } = require('../utils/helpers');

// @desc    Create worker profile
// @route   POST /api/workers/profile
// @access  Private (worker)
const createWorkerProfile = async (req, res, next) => {
  try {
    const existing = await WorkerProfile.findOne({ userId: req.user._id });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Profile already exists. Use PUT to update.' });
    }

    console.log('👷 CREATE WORKER PROFILE by', req.user?.email);
    const { skills, location, availability, expectedWage, experience, bio, portfolioImages } = req.body;

    const profile = await WorkerProfile.create({
      userId: req.user._id,
      skills: Array.isArray(skills) ? skills : skills?.split(',').map(s => s.trim()).filter(Boolean),
      location,
      availability,
      expectedWage,
      experience,
      bio,
      portfolioImages: portfolioImages || [],
    });

    sendResponse(res, 201, profile, 'Worker profile created');
  } catch (error) {
    next(error);
  }
};

// @desc    Get worker profile by userId
// @route   GET /api/workers/profile/:userId
// @access  Private
const getWorkerProfile = async (req, res, next) => {
  try {
    const profile = await WorkerProfile.findOne({ userId: req.params.userId }).populate('userId', 'name email phone');
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Worker profile not found' });
    }
    sendResponse(res, 200, profile);
  } catch (error) {
    next(error);
  }
};

// @desc    Update worker profile
// @route   PUT /api/workers/profile/:userId
// @access  Private (worker)
const updateWorkerProfile = async (req, res, next) => {
  try {
    const { skills, location, availability, expectedWage, experience, bio, portfolioImages } = req.body;

    const updateData = {
      ...(skills !== undefined && {
        skills: Array.isArray(skills) ? skills : skills.split(',').map(s => s.trim()).filter(Boolean),
      }),
      ...(location !== undefined && { location }),
      ...(availability !== undefined && { availability }),
      ...(expectedWage !== undefined && { expectedWage }),
      ...(experience !== undefined && { experience }),
      ...(bio !== undefined && { bio }),
      ...(portfolioImages !== undefined && { portfolioImages }),
    };

    const profile = await WorkerProfile.findOneAndUpdate(
      { userId: req.params.userId },
      updateData,
      { new: true, upsert: true, runValidators: true }
    );

    sendResponse(res, 200, profile, 'Worker profile updated');
  } catch (error) {
    next(error);
  }
};

// @desc    Verify a worker (employer action)
// @route   PUT /api/workers/verify/:userId
// @access  Private (employer)
const verifyWorker = async (req, res, next) => {
  try {
    const profile = await WorkerProfile.findOneAndUpdate(
      { userId: req.params.userId },
      { verified: true },
      { new: true }
    );
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Worker profile not found' });
    }
    sendResponse(res, 200, profile, 'Worker verified successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Get worker earnings summary (private)
// @route   GET /api/workers/earnings/:userId
// @access  Private (worker - own only)
const getEarningsSummary = async (req, res, next) => {
  try {
    if (req.user._id.toString() !== req.params.userId) {
      return res.status(403).json({ success: false, message: 'Not authorized to view these earnings' });
    }

    const completedApps = await Application.find({ workerId: req.params.userId, status: 'completed' })
      .populate('jobId', 'jobTitle wage workDate');

    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    let totalEarnings = 0, weeklyEarnings = 0, monthlyEarnings = 0;
    const byMonth = {};

    completedApps.forEach(app => {
      const wage = app.proposedWage || app.jobId?.wage || 0;
      const date = new Date(app.updatedAt);
      totalEarnings += wage;
      if (date >= startOfWeek) weeklyEarnings += wage;
      if (date >= startOfMonth) monthlyEarnings += wage;

      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      byMonth[key] = (byMonth[key] || 0) + wage;
    });

    const monthlyBreakdown = Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, amount]) => ({ month, amount }));

    sendResponse(res, 200, {
      totalEarnings,
      weeklyEarnings,
      monthlyEarnings,
      completedJobs: completedApps.length,
      monthlyBreakdown,
      recentJobs: completedApps.slice(-5).reverse().map(a => ({
        jobTitle: a.jobId?.jobTitle,
        wage: a.proposedWage || a.jobId?.wage,
        date: a.updatedAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createWorkerProfile, getWorkerProfile, updateWorkerProfile, verifyWorker, getEarningsSummary };
