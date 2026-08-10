const express = require("express");
const router = express.Router();
const {
  createFolder,
  updateFolder,
  getAllFolders,
  deleteFolder,
} = require("../controllers/medicalFolderController");
const auth = require("../middleware/authMiddleware");
const isAdmin = require("../middleware/adminMiddleware");
router.post("/create-folder", auth, createFolder);
router.put("/update-folder/:id", auth, updateFolder);
router.delete("/delete-folder/:id", auth, deleteFolder);
router.get("/get-folders", auth, getAllFolders);

module.exports = router;
