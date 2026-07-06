const express = require('express');
const { submitReview, getUserReviews } = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', protect, submitReview);
router.get('/:userId', protect, getUserReviews);

module.exports = router;
