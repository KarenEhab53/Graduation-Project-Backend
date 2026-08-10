const express = require("express");
const router = express.Router();
const multer = require("multer");

const authMiddleware = require("../middleware/authMiddleware");
const {
  getUsers,
  getConversations,
  getMessages,
  sendMessage,
} = require("../controllers/chatController");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const upload = multer({ storage });

router.get("/users", authMiddleware, getUsers);
router.get("/conversations", authMiddleware, getConversations);
router.get("/messages/:receiverId", authMiddleware, getMessages);
router.post(
  "/messages",
  authMiddleware,
  upload.array("images", 5),
  sendMessage
);

module.exports = router;