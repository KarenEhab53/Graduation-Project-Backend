const MedicalFolder = require("../models/MedicalFolder");
const MedicalRecord = require("../models/MedicalRecord");
const MedicalQRAccess = require("../models/MedicalQRAccess");

const {
  createFolderValidation,
  updateFolderValidation,
} = require("./validation/medicalFolderValidation");

const crypto = require("crypto");

// =====================================================
// CREATE FOLDER - PATIENT
// =====================================================

const createFolder = async (req, res) => {
  try {
    const { error, value } = createFolderValidation.validate(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const { disease } = value;

    // Check duplicate disease folder for same patient
    const folderExists = await MedicalFolder.findOne({
      userId: req.user.id,
      disease,
    });

    if (folderExists) {
      return res.status(400).json({
        success: false,
        message: "You already have this disease folder",
      });
    }

    const folder = await MedicalFolder.create({
      userId: req.user.id,
      disease,
    });

    return res.status(201).json({
      success: true,
      message: "Medical folder created successfully",
      folder,
    });
  } catch (error) {
    console.error("Create folder error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE FOLDER - PATIENT
// =====================================================

const updateFolder = async (req, res) => {
  try {
    const { error } = updateFolderValidation.validate(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const folder = await MedicalFolder.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!folder) {
      return res.status(404).json({
        success: false,
        message: "Folder not found",
      });
    }

    if (req.body.disease) {
      const exists = await MedicalFolder.findOne({
        userId: req.user.id,
        disease: req.body.disease,
        _id: { $ne: folder._id },
      });

      if (exists) {
        return res.status(400).json({
          success: false,
          message: "You already have this disease folder",
        });
      }

      folder.disease = req.body.disease;
    }

    await folder.save();

    return res.status(200).json({
      success: true,
      message: "Folder updated successfully",
      folder,
    });
  } catch (error) {
    console.error("Update folder error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================================
// GET ALL FOLDERS - PATIENT
// =====================================================

const getAllFolders = async (req, res) => {
  try {
    const folders = await MedicalFolder.find({
      userId: req.user.id,
    }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: folders.length,
      folders,
    });
  } catch (error) {
    console.error("Get folders error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================================
// DELETE FOLDER - PATIENT
// =====================================================

const deleteFolder = async (req, res) => {
  try {
    const folder = await MedicalFolder.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!folder) {
      return res.status(404).json({
        success: false,
        message: "Folder not found",
      });
    }

    // Delete all medical records inside folder
    await MedicalRecord.deleteMany({
      folderId: folder._id,
    });

    // Delete all QR access records for this folder
    await MedicalQRAccess.deleteMany({
      folderId: folder._id,
    });

    // Delete folder
    await folder.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Folder and its medical records deleted successfully",
    });
  } catch (error) {
    console.error("Delete folder error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================================
// GENERATE QR - PATIENT
// =====================================================

const generateFolderQR = async (req, res) => {
  try {
    const { id } = req.params;

    // Make sure folder belongs to logged-in patient
    const folder = await MedicalFolder.findOne({
      _id: id,
      userId: req.user.id,
    });

    if (!folder) {
      return res.status(404).json({
        success: false,
        message: "Folder not found",
      });
    }

    // Revoke all previous QR tokens for this folder
    await MedicalQRAccess.updateMany(
      {
        folderId: folder._id,
        patientId: req.user.id,
        isRevoked: false,
      },
      {
        $set: {
          isRevoked: true,
        },
      },
    );

    // Generate secure random token
    const token = crypto.randomBytes(32).toString("hex");

    // QR expires after 1 hour
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    const qrAccess = await MedicalQRAccess.create({
      token,
      patientId: req.user.id,
      folderId: folder._id,
      expiresAt,

      permissions: {
        read: true,
        create: true,
        update: true,
        delete: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: "QR access generated successfully",
      qrToken: qrAccess.token,
      expiresAt: qrAccess.expiresAt,
      folderId: folder._id,
    });
  } catch (error) {
    console.error("Generate QR error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate QR access",
      error: error.message,
    });
  }
};

// =====================================================
// GET RECORDS - DOCTOR QR
// =====================================================

const getRecordsByDoctorQR = async (req, res) => {
  try {
    const records = await MedicalRecord.find({
      folderId: req.folder._id,
    }).sort({
      recordDate: -1,
    });

    return res.status(200).json({
      success: true,

      folder: {
        _id: req.folder._id,
        disease: req.folder.disease,
      },

      count: records.length,
      records,
    });
  } catch (error) {
    console.error("Get doctor QR records error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get medical records",
      error: error.message,
    });
  }
};

// =====================================================
// CREATE RECORD - DOCTOR QR
// =====================================================

const createRecordByDoctorQR = async (req, res) => {
  try {
    const { title, description, recordDate, documents } = req.body;

    if (!title || !recordDate) {
      return res.status(400).json({
        success: false,
        message: "Title and record date are required",
      });
    }

    const record = await MedicalRecord.create({
      folderId: req.folder._id,

      title,

      description: description || "",

      // Always use authenticated doctor
      doctorName: req.doctor.userId?.name || "",

      recordDate,

      documents: documents || [],
    });

    return res.status(201).json({
      success: true,
      message: "Medical record created successfully",
      record,
    });
  } catch (error) {
    console.error("Create doctor QR record error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create medical record",
      error: error.message,
    });
  }
};

// =====================================================
// UPDATE RECORD - DOCTOR QR
// =====================================================

const updateRecordByDoctorQR = async (req, res) => {
  try {
    const { recordId } = req.params;

    const record = await MedicalRecord.findOne({
      _id: recordId,
      folderId: req.folder._id,
    });

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Record not found in this folder",
      });
    }

    const { title, description, recordDate, documents } = req.body;

    if (title !== undefined) {
      record.title = title;
    }

    if (description !== undefined) {
      record.description = description;
    }

    if (recordDate !== undefined) {
      record.recordDate = recordDate;
    }

    if (documents !== undefined) {
      record.documents = documents;
    }

    await record.save();

    return res.status(200).json({
      success: true,
      message: "Medical record updated successfully",
      record,
    });
  } catch (error) {
    console.error("Update doctor QR record error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update medical record",
      error: error.message,
    });
  }
};

// =====================================================
// DELETE RECORD - DOCTOR QR
// =====================================================

const deleteRecordByDoctorQR = async (req, res) => {
  try {
    const { recordId } = req.params;

    const record = await MedicalRecord.findOne({
      _id: recordId,
      folderId: req.folder._id,
    });

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Record not found in this folder",
      });
    }

    await record.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Medical record deleted successfully",
    });
  } catch (error) {
    console.error("Delete doctor QR record error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete medical record",
      error: error.message,
    });
  }
};

module.exports = {
  createFolder,
  updateFolder,
  getAllFolders,
  deleteFolder,

  generateFolderQR,

  getRecordsByDoctorQR,
  createRecordByDoctorQR,
  updateRecordByDoctorQR,
  deleteRecordByDoctorQR,
};
