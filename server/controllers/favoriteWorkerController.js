const FavoriteWorker = require('../models/FavoriteWorker');
const WorkerProfile = require('../models/WorkerProfile');
const { sendResponse } = require('../utils/helpers');

// @desc    Toggle favorite worker
// @route   POST /api/favorites
// @access  Private (employer)
const toggleFavorite = async (req, res, next) => {
  try {
    const { workerId, note } = req.body;
    const existing = await FavoriteWorker.findOne({ employerId: req.user._id, workerId });

    if (existing) {
      await existing.deleteOne();
      return sendResponse(res, 200, { favorited: false }, 'Removed from favorites');
    }

    const fav = await FavoriteWorker.create({ employerId: req.user._id, workerId, note: note || '' });
    sendResponse(res, 201, { favorited: true, fav }, 'Added to favorites');
  } catch (error) {
    next(error);
  }
};

// @desc    Get employer's favorite workers
// @route   GET /api/favorites
// @access  Private (employer)
const getFavorites = async (req, res, next) => {
  try {
    const favorites = await FavoriteWorker.find({ employerId: req.user._id })
      .populate('workerId', 'name email phone')
      .sort({ createdAt: -1 });

    // attach worker profiles
    const enriched = await Promise.all(favorites.map(async (fav) => {
      const profile = await WorkerProfile.findOne({ userId: fav.workerId._id });
      return {
        _id: fav._id,
        note: fav.note,
        createdAt: fav.createdAt,
        worker: {
          ...fav.workerId.toObject(),
          skills: profile?.skills || [],
          location: profile?.location || '',
          availability: profile?.availability || '',
          expectedWage: profile?.expectedWage || 0,
          verified: profile?.verified || false,
          portfolioImages: profile?.portfolioImages || [],
        },
      };
    }));

    sendResponse(res, 200, enriched);
  } catch (error) {
    next(error);
  }
};

// @desc    Update note on a favorite
// @route   PUT /api/favorites/:id
// @access  Private (employer)
const updateFavoriteNote = async (req, res, next) => {
  try {
    const fav = await FavoriteWorker.findOneAndUpdate(
      { _id: req.params.id, employerId: req.user._id },
      { note: req.body.note },
      { new: true }
    );
    if (!fav) return res.status(404).json({ success: false, message: 'Favorite not found' });
    sendResponse(res, 200, fav, 'Note updated');
  } catch (error) {
    next(error);
  }
};

module.exports = { toggleFavorite, getFavorites, updateFavoriteNote };
