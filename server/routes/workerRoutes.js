const express = require('express');
const { createWorkerProfile, getWorkerProfile, updateWorkerProfile, verifyWorker, getEarningsSummary } = require('../controllers/workerController');
const { protect } = require('../middleware/authMiddleware');
const { roleMiddleware } = require('../middleware/roleMiddleware');

const router = express.Router();

router.post('/profile', protect, roleMiddleware('worker'), createWorkerProfile);
router.get('/profile/:userId', protect, getWorkerProfile);
router.put('/profile/:userId', protect, roleMiddleware('worker'), updateWorkerProfile);
router.put('/verify/:userId', protect, roleMiddleware('employer'), verifyWorker);
router.get('/earnings/:userId', protect, roleMiddleware('worker'), getEarningsSummary);

module.exports = router;
