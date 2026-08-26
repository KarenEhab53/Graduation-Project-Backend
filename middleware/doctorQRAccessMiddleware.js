const MedicalQRAccess = require("../models/MedicalQRAccess");
const MedicalFolder = require("../models/MedicalFolder");
const Doctor = require("../models/Doctor");

const doctorQRAccess = async (req, res, next) => {
  try {
    // ==========================================
    // 1. Check logged-in doctor
    // ==========================================

    const doctor = await Doctor.findOne({
      userId: req.user.id,
    }).populate("userId", "name email");

    if (!doctor) {
      return res.status(403).json({
        success: false,
        message: "Only doctors can access medical records",
      });
    }

    // ==========================================
    // 2. Get QR token from header
    // ==========================================

    const token = req.headers["x-medical-qr-token"];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Medical QR access token is required",
      });
    }

    // ==========================================
    // 3. Validate QR token
    // ==========================================

    const access = await MedicalQRAccess.findOne({
      token,
      isRevoked: false,
      expiresAt: {
        $gt: new Date(),
      },
    });

    if (!access) {
      return res.status(403).json({
        success: false,
        message: "QR access is invalid, expired, or revoked",
      });
    }

    // ==========================================
    // 4. Get only authorized folder
    // ==========================================

    const folder = await MedicalFolder.findOne({
      _id: access.folderId,
      userId: access.patientId,
    });

    if (!folder) {
      return res.status(404).json({
        success: false,
        message: "Medical folder not found",
      });
    }

    // ==========================================
    // 5. Attach verified information
    // ==========================================

    req.doctor = doctor;
    req.qrAccess = access;
    req.folder = folder;
    req.patientId = access.patientId;

    next();
  } catch (error) {
    console.error("Doctor QR middleware error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to validate QR access",
      error: error.message,
    });
  }
};

module.exports = doctorQRAccess;
