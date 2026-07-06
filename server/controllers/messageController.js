const Message = require('../models/Message');
const Job = require('../models/Job');
const Application = require('../models/Application');
const { sendResponse, createNotification } = require('../utils/helpers');

// @desc    Send a message
// @route   POST /api/messages
// @access  Private
const sendMessage = async (req, res, next) => {
  try {
    const { jobId, receiverId, message } = req.body;

    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ success: false, message: 'Job not found' });

    const msg = await Message.create({
      jobId,
      senderId: req.user._id,
      receiverId,
      message,
    });

    await createNotification(receiverId, 'message', `New message from ${req.user.name}`, jobId);

    const populated = await Message.findById(msg._id)
      .populate('senderId', 'name role')
      .populate('receiverId', 'name role');

    sendResponse(res, 201, populated, 'Message sent');
  } catch (error) {
    next(error);
  }
};

// @desc    Get messages for a job between two users
// @route   GET /api/messages/:jobId?receiverId=
// @access  Private
const getMessages = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const { receiverId } = req.query;

    const query = {
      jobId,
      $or: [
        { senderId: req.user._id, receiverId },
        { senderId: receiverId, receiverId: req.user._id },
      ],
    };

    const messages = await Message.find(query)
      .populate('senderId', 'name role')
      .populate('receiverId', 'name role')
      .sort({ createdAt: 1 });

    sendResponse(res, 200, messages);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all conversations for current user
// @route   GET /api/messages/conversations
// @access  Private
const getConversations = async (req, res, next) => {
  try {
    const messages = await Message.find({
      $or: [{ senderId: req.user._id }, { receiverId: req.user._id }],
    })
      .populate('senderId', 'name role')
      .populate('receiverId', 'name role')
      .populate('jobId', 'jobTitle')
      .sort({ createdAt: -1 });

    // Group by jobId + other user
    const convMap = {};
    messages.forEach(msg => {
      const otherId = msg.senderId._id.toString() === req.user._id.toString()
        ? msg.receiverId._id.toString()
        : msg.senderId._id.toString();
      const key = `${msg.jobId._id}_${otherId}`;
      if (!convMap[key]) {
        convMap[key] = {
          jobId: msg.jobId,
          otherUser: msg.senderId._id.toString() === req.user._id.toString() ? msg.receiverId : msg.senderId,
          lastMessage: msg,
        };
      }
    });

    sendResponse(res, 200, Object.values(convMap));
  } catch (error) {
    next(error);
  }
};

module.exports = { sendMessage, getMessages, getConversations };
