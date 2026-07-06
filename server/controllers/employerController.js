const EmployerProfile = require('../models/EmployerProfile');
const { sendResponse } = require('../utils/helpers');

// @desc    Create employer profile
// @route   POST /api/employers/profile
// @access  Private (employer)
const createEmployerProfile = async (req, res, next) => {
  try {
    const existing = await EmployerProfile.findOne({ userId: req.user._id });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Profile already exists. Use PUT to update.' });
    }

    console.log('🏢 CREATE EMPLOYER PROFILE by', req.user?.email);
    const { companyName, contactNumber, location, companyDescription } = req.body;

    const profile = await EmployerProfile.create({
      userId: req.user._id,
      companyName,
      contactNumber,
      location,
      companyDescription,
    });

    sendResponse(res, 201, profile, 'Employer profile created');
  } catch (error) {
    next(error);
  }
};

// @desc    Get employer profile by userId
// @route   GET /api/employers/profile/:userId
// @access  Private
const getEmployerProfile = async (req, res, next) => {
  try {
    const profile = await EmployerProfile.findOne({ userId: req.params.userId }).populate('userId', 'name email phone');
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Employer profile not found' });
    }
    sendResponse(res, 200, profile);
  } catch (error) {
    next(error);
  }
};

// @desc    Update employer profile
// @route   PUT /api/employers/profile/:userId
// @access  Private (employer)
const updateEmployerProfile = async (req, res, next) => {
  try {
    const { companyName, contactNumber, location, companyDescription } = req.body;

    const profile = await EmployerProfile.findOneAndUpdate(
      { userId: req.params.userId },
      { companyName, contactNumber, location, companyDescription },
      { new: true, upsert: true, runValidators: true }
    );

    sendResponse(res, 200, profile, 'Employer profile updated');
  } catch (error) {
    next(error);
  }
};

module.exports = { createEmployerProfile, getEmployerProfile, updateEmployerProfile };
