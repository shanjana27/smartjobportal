const Notification = require('../models/Notification');

// Send success response
const sendResponse = (res, statusCode, data, message = 'Success') => {
  res.status(statusCode).json({ success: true, message, data });
};

// Create a notification
const createNotification = async (userId, type, message, relatedId = null) => {
  try {
    await Notification.create({ userId, type, message, relatedId });
  } catch (err) {
    console.error('Notification error:', err.message);
  }
};

module.exports = { sendResponse, createNotification };
