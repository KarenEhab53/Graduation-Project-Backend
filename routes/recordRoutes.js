const express = require("express");
const router = express.Router();
const {
  createMedicalRecord,
  getMedicalRecordsByFolder,
  updateMedicalRecord,
  deleteMedicalRecord,
} = require("../controllers/medicalRecordController");
const auth = require("../middleware/authMiddleware");
const isAdmin = require("../middleware/adminMiddleware");
const upload = require("../middleware/upload");
router.post(
  "/create-file/:folderId",
  auth,
  upload.fields([{ name: "documents", maxCount: 10 }]),
  createMedicalRecord,
);
router.put(
  "/update-file/:recordId",
  auth,
  upload.fields([{ name: "documents", maxCount: 10 }]),
  updateMedicalRecord,
);
router.get("/get-file/:folderId", auth, getMedicalRecordsByFolder);
router.delete("/delete-file/:recordId", auth, deleteMedicalRecord);
module.exports = router;
