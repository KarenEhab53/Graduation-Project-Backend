const express = require("express");

const router = express.Router();

const {
  createFolder,
  updateFolder,
  getAllFolders,
  deleteFolder,

  generateFolderQR,

  getRecordsByDoctorQR,
  createRecordByDoctorQR,
  updateRecordByDoctorQR,
  deleteRecordByDoctorQR,
} = require("../controllers/medicalFolderController");

const auth = require("../middleware/authMiddleware");
const doctorQRAccess = require("../middleware/doctorQRAccessMiddleware");
const checkQRPermission = require("../middleware/checkQRPermissionMiddleware");

// =====================================================
// PATIENT FOLDER ROUTES
// =====================================================

router.post("/create-folder", auth, createFolder);

router.get("/get-folders", auth, getAllFolders);

router.put("/update-folder/:id", auth, updateFolder);

router.delete("/delete-folder/:id", auth, deleteFolder);

// =====================================================
// PATIENT GENERATES QR
// =====================================================

router.post("/folders/:id/generate-qr", auth, generateFolderQR);

// =====================================================
// DOCTOR QR ACCESS
// =====================================================

router.get(
  "/folders/qr/records",
  auth,
  doctorQRAccess,
  checkQRPermission("read"),
  getRecordsByDoctorQR,
);

router.post(
  "/folders/qr/records",
  auth,
  doctorQRAccess,
  checkQRPermission("create"),
  createRecordByDoctorQR,
);

router.put(
  "/folders/qr/records/:recordId",
  auth,
  doctorQRAccess,
  checkQRPermission("update"),
  updateRecordByDoctorQR,
);

router.delete(
  "/folders/qr/records/:recordId",
  auth,
  doctorQRAccess,
  checkQRPermission("delete"),
  deleteRecordByDoctorQR,
);

module.exports = router;
