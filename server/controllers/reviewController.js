const Review = require('../models/Review');
const Application = require('../models/Application');
const { sendResponse, createNotification } = require('../utils/helpers');

// @desc    Submit a review
// @route   POST /api/reviews
// @access  Private
const submitReview = async (req, res, next) => {
  try {
    const { receiverId, jobId, rating, categories, feedbackTags, wouldRehire, comment, type } = req.body;

    // Verify the reviewer has a completed application for this job
    const application = await Application.findOne({
      jobId,
      status: 'completed',
      $or: [{ workerId: req.user._id }, { workerId: receiverId }],
    });

    if (!application) {
      return res.status(400).json({ success: false, message: 'You can only review after a job is completed' });
    }

    const existing = await Review.findOne({ reviewerId: req.user._id, jobId });
    if (existing) return res.status(400).json({ success: false, message: 'You have already reviewed this job' });

    const review = await Review.create({
      reviewerId: req.user._id,
      receiverId,
      jobId,
      rating,
      categories: categories || { punctuality: 5, quality: 5, attitude: 5, reliability: 5 },
      feedbackTags: feedbackTags || [],
      wouldRehire: wouldRehire !== undefined ? wouldRehire : true,
      comment: comment || '',
      type,
    });

    const notifMsg = type === 'employer-to-worker'
      ? `You received a ${rating}⭐ feedback! ${wouldRehire ? 'The employer would hire you again!' : ''}`
      : `You received a ${rating}⭐ review from a worker!`;

    await createNotification(receiverId, 'review', notifMsg, jobId);

    const populated = await Review.findById(review._id)
      .populate('reviewerId', 'name')
      .populate('receiverId', 'name')
      .populate('jobId', 'jobTitle');

    sendResponse(res, 201, populated, 'Review submitted');
  } catch (error) {
    next(error);
  }
};

// @desc    Get reviews for a user
// @route   GET /api/reviews/:userId
// @access  Private
const getUserReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ receiverId: req.params.userId })
      .populate('reviewerId', 'name')
      .populate('jobId', 'jobTitle')
      .sort({ createdAt: -1 });

    const avgRating = reviews.length
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : 0;

    sendResponse(res, 200, { reviews, avgRating, total: reviews.length });
  } catch (error) {
    next(error);
  }
};

module.exports = { submitReview, getUserReviews };
