const mongoose = require("mongoose");
const Message = require("../models/Message");
const User = require("../models/User");

// ================= GET ALL USERS =================
const getUsers = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const users = await User.find({ _id: { $ne: currentUserId } }).select(
      "name email role profileImage");
    res.status(200).json({
      success: true,
      users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ================= GET CONVERSATIONS =================
const getConversations = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const currentUserObjectId = new mongoose.Types.ObjectId(currentUserId);

    const conversations = await Message.aggregate([
      {
        $match: {
          $or: [
            { senderId: currentUserObjectId },
            { receiverId: currentUserObjectId },
          ],
        },
      },
      {
        $sort: { createdAt: -1 },
      },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ["$senderId", currentUserObjectId] },
              "$receiverId",
              "$senderId",
            ],
          },
          lastMessage: { $first: "$message" },
          lastMessageAt: { $first: "$createdAt" },
          images: { $first: "$images" },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      {
        $unwind: "$user",
      },
      {
        $project: {
          user: {
            _id: "$user._id",
            name: "$user.name",
            role: "$user.role",
            profileImage: "$user.profileImage",
          },
          lastMessage: 1,
          lastMessageAt: 1,
          images: 1,
        },
      },
      {
        $sort: { lastMessageAt: -1 },
      },
    ]);

    res.status(200).json({
      success: true,
      conversations,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ================= GET MESSAGES WITH A USER =================
const getMessages = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { receiverId } = req.params;

    const messages = await Message.find({
      $or: [
        { senderId: currentUserId, receiverId },
        { senderId: receiverId, receiverId: currentUserId },
      ],
    }).sort({ createdAt: 1 });

    // Mark messages sent to me as seen
    await Message.updateMany(
      { senderId: receiverId, receiverId: currentUserId, seen: false },
      { $set: { seen: true } }
    );
    res.status(200).json({
      success: true,
      messages,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ================= SEND MESSAGE =================
const sendMessage = async (req, res) => {
  try {
    const senderId = req.user.id;
    const { receiverId, message } = req.body;

    if (!receiverId) {
      return res.status(400).json({
        success: false,
        message: "receiverId is required",
      });
    }
    if (!message?.trim() && (!req.files || req.files.length === 0)) {
      return res.status(400).json({
        success: false,
        message: "Message text or images are required",
      });
    }

    const baseUrl = `${req.protocol}://${req.get("host")}`;
    const images = req.files
      ? req.files.map((file) => `${baseUrl}/uploads/${file.filename}`)
      : [];

    const newMessage = await Message.create({
      senderId,
      receiverId,
      message: message?.trim() || "",
      images,
    });

    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: newMessage,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getUsers,
  getConversations,
  getMessages,
  sendMessage,
};