const express = require('express');
const { saveJob, getSavedJobs, removeSavedJob } = require('../controllers/savedJobController');
const { protect } = require('../middleware/authMiddleware');
const { roleMiddleware } = require('../middleware/roleMiddleware');

const router = express.Router();

router.post('/', protect, roleMiddleware('worker'), saveJob);
router.get('/:workerId', protect, getSavedJobs);
router.delete('/:id', protect, roleMiddleware('worker'), removeSavedJob);

module.exports = router;
