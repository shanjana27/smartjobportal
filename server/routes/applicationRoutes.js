const express = require('express');
const { applyForJob, getWorkerApplications, getJobApplications, updateApplicationStatus, markApplicationComplete } = require('../controllers/applicationController');
const { protect } = require('../middleware/authMiddleware');
const { roleMiddleware } = require('../middleware/roleMiddleware');

const router = express.Router();

router.post('/apply', protect, roleMiddleware('worker'), applyForJob);
router.get('/worker/:workerId', protect, getWorkerApplications);
router.get('/job/:jobId', protect, roleMiddleware('employer'), getJobApplications);
router.put('/:id/status', protect, roleMiddleware('employer'), updateApplicationStatus);
router.put('/:id/complete', protect, roleMiddleware('employer'), markApplicationComplete);

module.exports = router;
