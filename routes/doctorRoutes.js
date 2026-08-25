const express = require("express");
const router = express.Router();
const {
  ApproveDoctor,
  revokeDoctor,
  getAllDoctors,
  addDoctorProfile,
  getDoctorProfile,
  getMyDoctorProfile,
  createSlots,
  updateDoctorProfile,
  getAllDoctorProfile,
  getAvailableSlots,
} = require("../controllers/doctorController");
const auth = require("../middleware/authMiddleware");
const isAdmin = require("../middleware/adminMiddleware");
router.get("/all-doctors", getAllDoctors);
router.patch("/approve-doctor/:id", auth, isAdmin, ApproveDoctor);
router.patch("/revoke-doctor/:id", auth, isAdmin, revokeDoctor);
router.post("/doctor-profile", auth, addDoctorProfile);
router.put("/update-doctor-profile", auth, updateDoctorProfile);
router.get("/my-doctor-profile", auth, getMyDoctorProfile);
router.get("/get-doctor-data/:id", getDoctorProfile);
router.get("/get-all-doctor-data", getAllDoctorProfile);
router.post("/create-slots", auth, createSlots);
router.get("/get-available-slots/:doctorId",getAvailableSlots);
module.exports = router;
