
const mongoose = require("mongoose");
const Message = require("../models/Message");
const User = require("../models/User");
const Doctor = require("../models/Doctor");

// ================= SEND MESSAGE =================
const sendMessage = async (req, res) => {
  try {
    const senderId = req.user.id;
    const { receiverId, message } = req.body;

    const imageUrls = [];

    if (req.files && req.files.length > 0) {
      const baseUrl = `${req.protocol}://${req.get("host")}`;

      req.files.forEach((file) => {
        imageUrls.push(
          `${baseUrl}/uploads/${file.filename}`
        );
      });
    }

    if (
      !receiverId ||
      (!message?.trim() && imageUrls.length === 0)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "receiverId and either message or images are required",
      });
    }

    const newMessage = await Message.create({
      senderId,
      receiverId,
      message: message?.trim() || "",
      images: imageUrls,
    });

    return res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: newMessage,
    });
  } catch (error) {
    console.error("sendMessage error:", error);

    return res.status(500).json({
      success: false,
      message: "Error sending message",
      error: error.message,
    });
  }
};

// ================= GET CONVERSATION =================
const getConversation = async (req, res) => {
  try {
    const senderId = req.user.id;
    const receiverId = req.params.receiverId;

    // Mark received messages as seen
    await Message.updateMany(
      {
        senderId: receiverId,
        receiverId: senderId,
        seen: false,
      },
      {
        $set: {
          seen: true,
        },
      });
    const messages = await Message.find({
      $or: [
        {
          senderId,
          receiverId,
        },
        {
          senderId: receiverId,
          receiverId: senderId,
        },
      ],
    })
      .populate(
        "senderId",
        "name profileImage role"
      )
      .populate(
        "receiverId",
        "name profileImage role"
      )
      .sort({
        createdAt: 1,
      });

    return res.status(200).json({
      success: true,
      count: messages.length,
      data: messages,
    });
  } catch (error) {
    console.error(
      "getConversation error:",
      error
    );
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }};

// ================= GET CHAT USERS =================
const getChatUsers = async (req, res) => {
  try {
    const userId = req.user.id;

    const messages = await Message.find({
      $or: [{
          senderId: userId,
        },
        {
          receiverId: userId,
        },
      ],
    })
      .populate(
        "senderId",
        "name profileImage role"
      )
      .populate(
        "receiverId",
        "name profileImage role"
      )
      .sort({
        createdAt: -1,
      });

    const chatPartnersMap = new Map();
    messages.forEach((msg) => {
      if (!msg.senderId || !msg.receiverId) {
        return;
      }
      const otherUser =
        msg.senderId._id.toString() ===
        userId.toString()
          ? msg.receiverId
          : msg.senderId;

      if (!otherUser) {
        return;
      }

      const otherUserId =
        otherUser._id.toString();

      if (!chatPartnersMap.has(otherUserId)) {
        chatPartnersMap.set(otherUserId, {
          user: otherUser,
          lastMessage: msg.message,
          lastMessageTime: msg.createdAt,
          unseenCount: 0,
        });
      }

      if (
        msg.receiverId._id.toString() ===
          userId.toString() &&
        !msg.seen
      ) {
        chatPartnersMap.get(
          otherUserId
        ).unseenCount++;
      }});

    return res.status(200).json({
      success: true,
      data: Array.from(
        chatPartnersMap.values()
      ),
    });
  } catch (error) {
    console.error(
      "getChatUsers error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ================= GET AVAILABLE USERS =================
const getAvailableUsers = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const currentUserRole = req.user.role;

    const search =
      req.query.search?.trim().toLowerCase() || "";

    if (currentUserRole === "user") {
      const doctors = await Doctor.find()
        .populate(
          "userId",
          "name email profileImage role"
        )
        .lean();

      let data = doctors
        .filter((doctor) => doctor.userId)
        .map((doctor) => ({
          _id: doctor.userId._id,
          name: doctor.userId.name,
          email: doctor.userId.email,
          profileImage:
            doctor.userId.profileImage,
          role: doctor.userId.role,
          specialty:
            doctor.specialty || "",
          experienceYears:
            doctor.experienceYears || 0,
        }));

      if (search) {
        data = data.filter((doctor) => {
          const name =
            doctor.name?.toLowerCase() || "";

          const email =
            doctor.email?.toLowerCase() || "";

          const specialty =
            doctor.specialty?.toLowerCase() || "";

          return (
            name.includes(search) ||
            email.includes(search) ||
            specialty.includes(search)
          );
        });
      }

      return res.status(200).json({
        success: true,
        count: data.length,
        data,
      });
    }

  
    const userQuery = {
      role: "user",
      _id: {
        $ne: currentUserId,
      },
    };

    // Search patients by name/email
    if (search) {
      userQuery.$or = [
        {
          name: {
            $regex: search,
            $options: "i",
          },
        },
        {
          email: {
            $regex: search,
            $options: "i",
          },
        },
      ];
    }

    const users = await User.find(
      userQuery
    ).select(
      "name email profileImage role"
    );

    return res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    console.error(
      "getAvailableUsers error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ================= EXPORTS =================
module.exports = {
  sendMessage,
  getConversation,
  getChatUsers,
  getAvailableUsers,
};
