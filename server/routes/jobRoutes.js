const express = require('express');
const {
  createJob, getJobs, getRecommendedJobs, getJobById,
  getJobsByEmployer, updateJob, deleteJob, completeJob,
} = require('../controllers/jobController');
const { protect } = require('../middleware/authMiddleware');
const { roleMiddleware } = require('../middleware/roleMiddleware');

const router = express.Router();

// Must be before /:id to avoid conflict
router.get('/recommended/:workerId', protect, roleMiddleware('worker'), getRecommendedJobs);
router.get('/employer/:employerId', protect, getJobsByEmployer);

router.route('/')
  .get(protect, getJobs)
  .post(protect, roleMiddleware('employer'), createJob);

router.route('/:id')
  .get(protect, getJobById)
  .put(protect, roleMiddleware('employer'), updateJob)
  .delete(protect, roleMiddleware('employer'), deleteJob);

router.put('/:id/complete', protect, roleMiddleware('employer'), completeJob);

module.exports = router;
