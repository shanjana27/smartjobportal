const express = require('express');
const { toggleFavorite, getFavorites, updateFavoriteNote } = require('../controllers/favoriteWorkerController');
const { protect } = require('../middleware/authMiddleware');
const { roleMiddleware } = require('../middleware/roleMiddleware');

const router = express.Router();

router.route('/')
  .get(protect, roleMiddleware('employer'), getFavorites)
  .post(protect, roleMiddleware('employer'), toggleFavorite);

router.put('/:id', protect, roleMiddleware('employer'), updateFavoriteNote);

module.exports = router;
