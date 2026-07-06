const express = require('express');
const { createEmployerProfile, getEmployerProfile, updateEmployerProfile } = require('../controllers/employerController');
const { protect } = require('../middleware/authMiddleware');
const { roleMiddleware } = require('../middleware/roleMiddleware');

const router = express.Router();

router.post('/profile', protect, roleMiddleware('employer'), createEmployerProfile);
router.get('/profile/:userId', protect, getEmployerProfile);
router.put('/profile/:userId', protect, roleMiddleware('employer'), updateEmployerProfile);

module.exports = router;
