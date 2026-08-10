const express = require("express");
const router = express.Router();

const auth = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");

const {
  sendMessage,
  getConversation,
  getChatUsers,
  getAvailableUsers,
} = require("../controllers/messageController");

router.get("/users", auth, getAvailableUsers);

router.get("/conversations", auth, getChatUsers);

router.post("/messages", auth, upload.array("images", 5), sendMessage);

router.get("/messages/:receiverId", auth, getConversation);

module.exports = router;