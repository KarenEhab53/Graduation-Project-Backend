const express = require("express");
const router = express.Router();

const upload = require("../middlewares/upload");
const { protect } = require("../middlewares/authMiddleware");

const {
  bookAppointment,
  getMyAppointment,
  getDoctorAppointments,
  acceptAppointment,
  rejectAppointmentByDoctor,
  completeAppointment,
  cancelAppointmentByUser,
} = require("../controllers/AppointementController");

// Patient books appointment
router.post(
  "/appointments/book",
  protect,
  upload.single("document"),
  bookAppointment,
);

// Patient gets his appointments
router.get("/appointments/my", protect, getMyAppointment);

// Patient cancels appointment
router.patch(
  "/appointments/:appointmentId/cancel",
  protect,
  cancelAppointmentByUser,
);

// ================= DOCTOR =================

// Doctor views HIS appointments
router.get("/doctor/appointments", protect, getDoctorAppointments);

// Optional filter:
// /api/doctor/appointments?status=Pending

// Doctor accepts
router.patch(
  "/doctor/appointments/:appointmentId/accept",
  protect,
  acceptAppointment,
);

// Doctor rejects
router.patch(
  "/doctor/appointments/:appointmentId/reject",
  protect,
  rejectAppointmentByDoctor,
);

// Doctor completes appointment
router.patch(
  "/doctor/appointments/:appointmentId/complete",
  protect,
  completeAppointment,
);

module.exports = router;
